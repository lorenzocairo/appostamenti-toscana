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

    if (profile?.full_name) {
      const names = profile.full_name.trim().split(' ');
      if (names.length >= 2) {
        return (names[0][0] + names[names.length - 1][0]).toUpperCase();
      }
      return profile.full_name.substring(0, 2).toUpperCase();
    }

    if (profile?.email) {
      return profile.email.substring(0, 2).toUpperCase();
    }

    return 'U';
  }

  get userEmail(): string {
    return this.supabaseService.currentProfile?.email || '';
  }

  async signOut(): Promise<void> {
    await this.supabaseService.signOut();
    this.router.navigate(['/login']);
  }
}
