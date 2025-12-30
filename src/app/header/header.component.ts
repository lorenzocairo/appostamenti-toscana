import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';

@Component({
  selector: 'app-header',
  imports: [RouterLink, CommonModule, MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule, MatDividerModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  private supabaseService = inject(SupabaseService);
  private router = inject(Router);

  get isAdmin(): boolean {
    return this.supabaseService.isUserAdmin();
  }

  get userInitials(): string {
    const profile = this.supabaseService.currentProfile;

    if (profile?.nome && profile?.cognome) {
      return (profile.nome[0] + profile.cognome[0]).toUpperCase();
    }

    if (profile?.nome) {
      return profile.nome.substring(0, 2).toUpperCase();
    }

    if (profile?.email) {
      return profile.email.substring(0, 2).toUpperCase();
    }

    return 'U';
  }

  get userName(): string {
    const profile = this.supabaseService.currentProfile;
    if (profile?.nome && profile?.cognome) {
      return `${profile.nome} ${profile.cognome}`;
    }
    return profile?.email || '';
  }

  get userEmail(): string {
    return this.supabaseService.currentProfile?.email || '';
  }

  async signOut(): Promise<void> {
    await this.supabaseService.signOut();
    this.router.navigate(['/login']);
  }
}
