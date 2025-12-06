import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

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

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabase.url,
      environment.supabase.anonKey
    );
  }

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
