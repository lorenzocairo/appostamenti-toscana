import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { SupabaseService, Controllo, ControlloImage, UserProfile } from '../services/supabase.service';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';

export interface ControlliDialogData {
  appostamentoId: number;
  appostamentoNome: string;
}

@Component({
  selector: 'app-controlli-dialog',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatDividerModule,
    MatAutocompleteModule,
    MatChipsModule
  ],
  templateUrl: './controlli-dialog.html',
  styleUrl: './controlli-dialog.css',
})
export class ControlliDialog implements OnInit {
  public dialogRef = inject(MatDialogRef<ControlliDialog>);
  public data: ControlliDialogData = inject(MAT_DIALOG_DATA);
  private supabaseService = inject(SupabaseService);
  private cdr = inject(ChangeDetectorRef);

  controlli: Controllo[] = [];
  isLoading = true;
  isSaving = false;
  showForm = false;

  // Form fields
  newControlloData = new Date();
  newControlloNote = '';
  selectedFiles: File[] = [];

  // Agent selection
  allUsers: UserProfile[] = [];
  selectedAgenti: UserProfile[] = [];
  agentControl = new FormControl('');
  filteredUsers!: Observable<UserProfile[]>;

  async ngOnInit(): Promise<void> {
    await this.loadControlli();
    await this.loadUsers();
    this.addCurrentUserAsDefaultAgent();
    this.setupAutocomplete();
  }

  async loadUsers(): Promise<void> {
    try {
      this.allUsers = await this.supabaseService.getApprovedUsers();
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }

  addCurrentUserAsDefaultAgent(): void {
    const currentProfile = this.supabaseService.currentProfile;
    if (currentProfile && !this.selectedAgenti.find(a => a.id === currentProfile.id)) {
      this.selectedAgenti.push(currentProfile);
    }
  }

  isCurrentUser(userId: string): boolean {
    return this.supabaseService.currentProfile?.id === userId;
  }

  setupAutocomplete(): void {
    this.filteredUsers = this.agentControl.valueChanges.pipe(
      startWith(''),
      map(value => this._filterUsers(value || ''))
    );
  }

  private _filterUsers(value: string | UserProfile): UserProfile[] {
    // If value is an object (UserProfile), return empty array
    if (typeof value === 'object') {
      return [];
    }

    const filterValue = value.toLowerCase();
    return this.allUsers.filter(user =>
      !this.selectedAgenti.find(s => s.id === user.id) &&
      ((user.full_name?.toLowerCase().includes(filterValue) || false) ||
       user.email.toLowerCase().includes(filterValue))
    );
  }

  addAgente(user: UserProfile): void {
    if (!this.selectedAgenti.find(a => a.id === user.id)) {
      this.selectedAgenti.push(user);
      this.agentControl.setValue('');
    }
  }

  removeAgente(user: UserProfile): void {
    const index = this.selectedAgenti.findIndex(a => a.id === user.id);
    if (index >= 0) {
      this.selectedAgenti.splice(index, 1);
    }
  }

  async loadControlli(): Promise<void> {
    this.isLoading = true;
    try {
      this.controlli = await this.supabaseService.getControlliByAppostamento(this.data.appostamentoId);
    } catch (error) {
      console.error('Error loading controlli:', error);
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.selectedFiles = Array.from(input.files);
    }
  }

  async saveControllo(): Promise<void> {
    if (this.selectedAgenti.length === 0) {
      alert('Seleziona almeno un agente per il controllo');
      return;
    }

    this.isSaving = true;
    try {
      // Create controllo with agents
      const agentiIds = this.selectedAgenti.map(a => a.id);
      const controllo = await this.supabaseService.createControllo(
        this.data.appostamentoId,
        this.newControlloData.toISOString(),
        agentiIds,
        this.newControlloNote || undefined
      );

      // Upload images if any
      for (const file of this.selectedFiles) {
        await this.supabaseService.uploadControlloImage(controllo.id, file);
      }

      // Reset form
      this.resetForm();

      // Reload controlli
      await this.loadControlli();
    } catch (error) {
      console.error('Error saving controllo:', error);
      alert('Errore durante il salvataggio del controllo');
    } finally {
      this.isSaving = false;
    }
  }

  resetForm(): void {
    this.newControlloData = new Date();
    this.newControlloNote = '';
    this.selectedFiles = [];
    this.selectedAgenti = [];
    this.agentControl.setValue('');
    this.addCurrentUserAsDefaultAgent();
    this.showForm = false;
  }

  cancelForm(): void {
    this.resetForm();
  }

  async deleteImage(controllo: Controllo, image: ControlloImage): Promise<void> {
    if (!confirm('Vuoi eliminare questa immagine?')) {
      return;
    }

    try {
      await this.supabaseService.deleteControlloImage(image.id, image.storage_path);
      await this.loadControlli();
    } catch (error) {
      console.error('Error deleting image:', error);
      alert('Errore durante l\'eliminazione dell\'immagine');
    }
  }

  async deleteControllo(controllo: Controllo): Promise<void> {
    if (!confirm('Vuoi eliminare questo controllo? Verranno eliminate anche tutte le immagini associate.')) {
      return;
    }

    try {
      await this.supabaseService.deleteControllo(controllo.id);
      await this.loadControlli();
    } catch (error) {
      console.error('Error deleting controllo:', error);
      const errorMessage = error instanceof Error ? error.message : 'Errore durante l\'eliminazione del controllo';
      alert(errorMessage);
    }
  }

  canDeleteControllo(controllo: Controllo): boolean {
    const currentUser = this.supabaseService.currentUser;
    return currentUser?.id === controllo.agente_id;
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

  close(): void {
    this.dialogRef.close();
  }
}
