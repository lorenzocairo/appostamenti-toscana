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
  selector: 'app-register',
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
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private supabaseService = inject(SupabaseService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  confirmPassword = '';
  nome = '';
  cognome = '';
  errorMessage = '';
  isLoading = false;
  registrationSuccess = false;

  async onRegister(): Promise<void> {
    // Validazione
    if (!this.email || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Tutti i campi sono obbligatori';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Le password non corrispondono';
      return;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'La password deve essere di almeno 6 caratteri';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const { user, error } = await this.supabaseService.signUp(
        this.email,
        this.password,
        this.nome,
        this.cognome
      );

      console.log('SignUp result:', { user, error, identities: (user as any)?.identities });

      if (error) {
        if (error.message.includes('already registered')) {
          this.errorMessage = 'Questa email è già registrata';
        } else {
          this.errorMessage = error.message;
        }
        return;
      }

      // Check if user was actually created
      // For existing emails, Supabase returns user but with empty identities array
      const identities = (user as any)?.identities || [];
      console.log('Identities check:', identities, 'length:', identities.length);

      if (!user || identities.length === 0) {
        this.errorMessage = 'Questa email è già registrata nel sistema';
        return;
      }

      this.registrationSuccess = true;

      // Redirect to pending approval page after 2 seconds
      setTimeout(() => {
        this.router.navigate(['/pending-approval']);
      }, 2000);
    } catch (err: any) {
      console.error('Registration error:', err);
      this.errorMessage = err.message || 'Errore durante la registrazione';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
