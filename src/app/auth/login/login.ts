import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-login',
  imports: [
    FormsModule,
    RouterLink,
    CommonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private supabaseService = inject(SupabaseService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  async onLogin(): Promise<void> {
    if (!this.email || !this.password) {
      this.errorMessage = 'Email e password sono obbligatorie';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const { error } = await this.supabaseService.signIn(this.email, this.password);

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          this.errorMessage = 'Email o password non corrette';
        } else {
          this.errorMessage = error.message;
        }
        return;
      }

      // Wait for profile to load
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Check if user is approved
      if (!this.supabaseService.isUserApproved()) {
        this.router.navigate(['/pending-approval']);
      } else {
        this.router.navigate(['/map']);
      }
    } catch (err: any) {
      this.errorMessage = err.message || 'Errore durante il login';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
