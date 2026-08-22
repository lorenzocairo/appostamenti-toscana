import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Appostamento {
  id: number;
  provincia: string;
  pk_uid: number;
  tabella_rt: string;
  tipologia: string;
  idrt: string;
  lon: number;
  lat: number;
  created_at: string;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface UserProfile {
  id: string;
  email: string;
  nome?: string;
  cognome?: string;
  role: 'admin' | 'user' | 'pending';
  approved: boolean;
  approved_by?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User | null;
  session: Session | null;
  error?: any;
}

export interface ControlloAgente {
  id: string;
  controllo_id: string;
  agente_id: string;
  agente_email: string;
  agente_nome?: string;
  agente_cognome?: string;
  created_at: string;
}

export interface Controllo {
  id: string;
  appostamento_id: number;
  data: string;
  agente_id: string;
  agente_email: string;
  agente_nome?: string;
  agente_cognome?: string;
  note?: string;
  created_at: string;
  updated_at: string;
  images?: ControlloImage[];
  agenti?: ControlloAgente[];
}

export interface ControlloImage {
  id: string;
  controllo_id: string;
  storage_path: string;
  url: string;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;
  private currentUser$ = new BehaviorSubject<User | null>(null);
  private currentProfile$ = new BehaviorSubject<UserProfile | null>(null);

  constructor() {
    this.supabase = createClient(
      environment.supabase.url,
      environment.supabase.anonKey
    );

    // Check for existing session on init
    this.supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        this.currentUser$.next(data.session.user);
        this.loadUserProfile(data.session.user.id);
      }
    });

    // Listen for auth state changes
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.currentUser$.next(session?.user || null);
      if (session?.user) {
        this.loadUserProfile(session.user.id);
      } else {
        this.currentProfile$.next(null);
      }
    });
  }

  // Observable to get current user
  get user$(): Observable<User | null> {
    return this.currentUser$.asObservable();
  }

  // Observable to get current user profile
  get profile$(): Observable<UserProfile | null> {
    return this.currentProfile$.asObservable();
  }

  // Get current user synchronously
  get currentUser(): User | null {
    return this.currentUser$.value;
  }

  // Get current profile synchronously
  get currentProfile(): UserProfile | null {
    return this.currentProfile$.value;
  }

  /**
   * Load user profile from database
   */
  private async loadUserProfile(userId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error loading user profile:', error);
      this.currentProfile$.next(null);
      return;
    }

    this.currentProfile$.next(data);
  }

  // ============= AUTHENTICATION METHODS =============

  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, nome?: string, cognome?: string): Promise<AuthResponse> {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nome,
          cognome
        }
      }
    });

    return {
      user: data.user,
      session: data.session,
      error
    };
  }

  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string): Promise<AuthResponse> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password
    });

    return {
      user: data.user,
      session: data.session,
      error
    };
  }

  /**
   * Sign out current user
   */
  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  }

  /**
   * Send password reset email
   */
  async resetPassword(email: string): Promise<{ error?: any }> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });

    return { error };
  }

  /**
   * Update user password
   */
  async updatePassword(newPassword: string): Promise<{ error?: any }> {
    const { error } = await this.supabase.auth.updateUser({
      password: newPassword
    });

    return { error };
  }

  /**
   * Check if current user is approved
   */
  isUserApproved(): boolean {
    const profile = this.currentProfile$.value;
    return profile?.approved === true;
  }

  /**
   * Check if current user is admin
   */
  isUserAdmin(): boolean {
    const profile = this.currentProfile$.value;
    return profile?.role === 'admin' && profile?.approved === true;
  }

  // ============= ADMIN METHODS =============

  /**
   * Get all pending users (admin only)
   */
  async getPendingUsers(): Promise<UserProfile[]> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('*')
      .eq('approved', false)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching pending users:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(): Promise<UserProfile[]> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Approve a user (admin only)
   */
  async approveUser(userId: string): Promise<void> {
    const adminId = this.currentUser?.id;

    if (!adminId) {
      throw new Error('No admin user logged in');
    }

    const { error } = await this.supabase
      .from('user_profiles')
      .update({
        approved: true,
        role: 'user',
        approved_by: adminId,
        approved_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) {
      console.error('Error approving user:', error);
      throw error;
    }
  }

  /**
   * Reject/delete a user (admin only)
   */
  async rejectUser(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('user_profiles')
      .delete()
      .eq('id', userId);

    if (error) {
      console.error('Error rejecting user:', error);
      throw error;
    }
  }

  // ============= CONTROLLI METHODS =============

  /**
   * Get approved users (for agent selection)
   */
  async getApprovedUsers(): Promise<UserProfile[]> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('*')
      .eq('approved', true)
      .order('cognome', { ascending: true });

    if (error) {
      console.error('Error fetching users:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get all controlli for an appostamento
   */
  async getControlliByAppostamento(appostamentoId: number): Promise<Controllo[]> {
    const { data, error } = await this.supabase
      .from('controlli')
      .select(`
        *,
        images:controlli_images(*),
        agenti:controlli_agenti(*)
      `)
      .eq('appostamento_id', appostamentoId)
      .order('data', { ascending: false });

    if (error) {
      console.error('Error fetching controlli:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Create a new controllo with multiple agents
   */
  async createControllo(
    appostamentoId: number,
    data: string,
    agentiIds: string[],
    note?: string
  ): Promise<Controllo> {
    const user = this.currentUser;
    const profile = this.currentProfile;

    if (!user || !profile) {
      throw new Error('User not logged in');
    }

    // Create the controllo (keep agente_id as creator for backward compatibility)
    const { data: controllo, error } = await this.supabase
      .from('controlli')
      .insert({
        appostamento_id: appostamentoId,
        data,
        agente_id: user.id,
        agente_email: profile.email,
        agente_nome: profile.nome,
        agente_cognome: profile.cognome,
        note
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating controllo:', error);
      throw error;
    }

    // Add all agents to controlli_agenti
    if (agentiIds.length > 0) {
      // Get user profiles for selected agents
      const { data: profiles, error: profilesError } = await this.supabase
        .from('user_profiles')
        .select('*')
        .in('id', agentiIds);

      if (profilesError) {
        console.error('Error fetching agent profiles:', profilesError);
        throw profilesError;
      }

      const agentiData = profiles?.map(p => ({
        controllo_id: controllo.id,
        agente_id: p.id,
        agente_email: p.email,
        agente_nome: p.nome,
        agente_cognome: p.cognome
      })) || [];

      const { error: agentiError } = await this.supabase
        .from('controlli_agenti')
        .insert(agentiData);

      if (agentiError) {
        console.error('Error adding agents to controllo:', agentiError);
        throw agentiError;
      }
    }

    return controllo;
  }

  /**
   * Upload image for controllo
   */
  async uploadControlloImage(controlloId: string, file: File): Promise<ControlloImage> {
    const user = this.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }

    // Create unique file path
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${user.id}/${controlloId}/${fileName}`;

    // Upload to storage
    const { error: uploadError } = await this.supabase.storage
      .from('controlli-images')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error uploading image:', uploadError);
      throw uploadError;
    }

    // Get public URL
    const { data: urlData } = this.supabase.storage
      .from('controlli-images')
      .getPublicUrl(filePath);

    // Save reference in database
    const { data, error } = await this.supabase
      .from('controlli_images')
      .insert({
        controllo_id: controlloId,
        storage_path: filePath,
        url: urlData.publicUrl
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving image reference:', error);
      throw error;
    }

    return data;
  }

  /**
   * Delete controllo image
   */
  async deleteControlloImage(imageId: string, storagePath: string): Promise<void> {
    // Delete from storage
    const { error: storageError } = await this.supabase.storage
      .from('controlli-images')
      .remove([storagePath]);

    if (storageError) {
      console.error('Error deleting image from storage:', storageError);
      throw storageError;
    }

    // Delete from database
    const { error } = await this.supabase
      .from('controlli_images')
      .delete()
      .eq('id', imageId);

    if (error) {
      console.error('Error deleting image reference:', error);
      throw error;
    }
  }

  /**
   * Delete controllo (only if current user is the creator)
   */
  async deleteControllo(controlloId: string): Promise<void> {
    const user = this.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }

    // First get the controllo to check ownership and get images
    const { data: controllo, error: fetchError } = await this.supabase
      .from('controlli')
      .select('*, images:controlli_images(*)')
      .eq('id', controlloId)
      .single();

    if (fetchError) {
      console.error('Error fetching controllo:', fetchError);
      throw fetchError;
    }

    // Check if current user is the creator
    if (controllo.agente_id !== user.id) {
      throw new Error('Non hai il permesso di eliminare questo controllo');
    }

    // Delete all images from storage and database
    if (controllo.images && controllo.images.length > 0) {
      for (const image of controllo.images) {
        await this.deleteControlloImage(image.id, image.storage_path);
      }
    }

    // Delete the controllo
    const { error } = await this.supabase
      .from('controlli')
      .delete()
      .eq('id', controlloId);

    if (error) {
      console.error('Error deleting controllo:', error);
      throw error;
    }
  }

  /**
   * Update user role (admin only)
   */
  async updateUserRole(userId: string, role: 'admin' | 'user' | 'pending'): Promise<void> {
    const { error } = await this.supabase
      .from('user_profiles')
      .update({ role })
      .eq('id', userId);

    if (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  }

  // ============= APPOSTAMENTI METHODS =============

  /**
   * Fetch appostamenti within the visible map bounds
   * @param bounds Map bounds (north, south, east, west)
   * @returns Promise with array of appostamenti
   */
  async getAppostamentiInBounds(bounds: MapBounds): Promise<Appostamento[]> {
    const { data, error } = await this.supabase
      .from('appostamenti_fissi')
      .select('*')
      .gte('lat', bounds.south)
      .lte('lat', bounds.north)
      .gte('lon', bounds.west)
      .lte('lon', bounds.east);

    if (error) {
      console.error('Error fetching appostamenti:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get the set of appostamento ids (among the given ones) that have at least one controllo
   */
  async getAppostamentiIdsConControlli(appostamentoIds: number[]): Promise<Set<number>> {
    if (appostamentoIds.length === 0) {
      return new Set();
    }

    const { data, error } = await this.supabase
      .from('controlli')
      .select('appostamento_id')
      .in('appostamento_id', appostamentoIds);

    if (error) {
      console.error('Error fetching controlli status:', error);
      throw error;
    }

    return new Set((data || []).map((row: { appostamento_id: number }) => row.appostamento_id));
  }

  /**
   * Get total count of appostamenti
   */
  async getTotalCount(): Promise<number> {
    const { count, error } = await this.supabase
      .from('appostamenti_fissi')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error('Error counting appostamenti:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Get appostamenti by tipologia
   */
  async getAppostamentiByTipologia(tipologia: string): Promise<Appostamento[]> {
    const { data, error } = await this.supabase
      .from('appostamenti_fissi')
      .select('*')
      .eq('tipologia', tipologia);

    if (error) {
      console.error('Error fetching appostamenti by tipologia:', error);
      throw error;
    }

    return data || [];
  }
}
