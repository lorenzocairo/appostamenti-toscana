import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService, UserProfile } from '../../services/supabase.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {
  private supabaseService = inject(SupabaseService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  pendingUsers: UserProfile[] = [];
  allUsers: UserProfile[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';
  activeTab: 'pending' | 'all' = 'pending';

  async ngOnInit(): Promise<void> {
    await this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      [this.pendingUsers, this.allUsers] = await Promise.all([
        this.supabaseService.getPendingUsers(),
        this.supabaseService.getAllUsers()
      ]);
    } catch (error: any) {
      this.errorMessage = error.message || 'Errore durante il caricamento degli utenti';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async approveUser(userId: string, email: string): Promise<void> {
    if (!confirm(`Vuoi approvare l'utente ${email}?`)) {
      return;
    }

    try {
      await this.supabaseService.approveUser(userId);
      this.successMessage = `Utente ${email} approvato con successo!`;
      await this.loadUsers();

      setTimeout(() => {
        this.successMessage = '';
      }, 3000);
    } catch (error: any) {
      this.errorMessage = error.message || 'Errore durante l\'approvazione';
    }
  }

  async rejectUser(userId: string, email: string): Promise<void> {
    if (!confirm(`Vuoi rifiutare l'utente ${email}? Questa azione è irreversibile.`)) {
      return;
    }

    try {
      await this.supabaseService.rejectUser(userId);
      this.successMessage = `Utente ${email} rifiutato`;
      await this.loadUsers();

      setTimeout(() => {
        this.successMessage = '';
      }, 3000);
    } catch (error: any) {
      this.errorMessage = error.message || 'Errore durante il rifiuto';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('it-IT', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getRoleBadgeClass(role: string): string {
    switch (role) {
      case 'admin': return 'badge-admin';
      case 'user': return 'badge-user';
      case 'pending': return 'badge-pending';
      default: return '';
    }
  }
}
