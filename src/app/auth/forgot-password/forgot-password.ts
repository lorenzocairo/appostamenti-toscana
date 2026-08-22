import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-forgot-password',
  imports: [FormsModule, RouterLink, CommonModule],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  private supabaseService = inject(SupabaseService);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  errorMessage = '';
  isLoading = false;
  emailSent = false;

  async onSubmit(): Promise<void> {
    if (!this.email) {
      this.errorMessage = 'Inserisci la tua email';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const { error } = await this.supabaseService.resetPassword(this.email);

      if (error) {
        this.errorMessage = error.message;
        return;
      }

      this.emailSent = true;
    } catch (err: any) {
      this.errorMessage = err.message || 'Errore durante l\'invio dell\'email';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
