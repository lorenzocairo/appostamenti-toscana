import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { SupabaseService, UserProfile } from '../services/supabase.service';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';

export interface AddControlloDialogData {
  appostamentoId: number;
  onSaved: () => void;
}

@Component({
  selector: 'app-add-controllo-dialog',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatAutocompleteModule,
    MatChipsModule
  ],
  templateUrl: './add-controllo-dialog.html',
  styleUrl: './add-controllo-dialog.css',
})
export class AddControlloDialog implements OnInit, OnDestroy {
  public dialogRef = inject(MatDialogRef<AddControlloDialog>);
  public data: AddControlloDialogData = inject(MAT_DIALOG_DATA);
  private supabaseService = inject(SupabaseService);
  private cdr = inject(ChangeDetectorRef);

  isSaving = false;
  newControlloData = new Date();
  newControlloNote = '';
  selectedFiles: File[] = [];
  selectedFilePreviews: string[] = [];

  allUsers: UserProfile[] = [];
  selectedAgenti: UserProfile[] = [];
  agentControl = new FormControl('');
  filteredUsers!: Observable<UserProfile[]>;

  async ngOnInit(): Promise<void> {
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
    if (typeof value === 'object') {
      return [];
    }

    const filterValue = value.toLowerCase();
    return this.allUsers.filter(user => {
      const fullName = user.nome && user.cognome ? `${user.nome} ${user.cognome}`.toLowerCase() : '';
      return !this.selectedAgenti.find(s => s.id === user.id) &&
        (fullName.includes(filterValue) || user.email.toLowerCase().includes(filterValue));
    });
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

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      for (const file of Array.from(input.files)) {
        this.selectedFiles.push(file);
        this.selectedFilePreviews.push(URL.createObjectURL(file));
      }
    }
    input.value = '';
  }

  removeFile(index: number): void {
    URL.revokeObjectURL(this.selectedFilePreviews[index]);
    this.selectedFiles.splice(index, 1);
    this.selectedFilePreviews.splice(index, 1);
  }

  ngOnDestroy(): void {
    for (const preview of this.selectedFilePreviews) {
      URL.revokeObjectURL(preview);
    }
  }

  async saveControllo(): Promise<void> {
    if (this.selectedAgenti.length === 0) {
      alert('Seleziona almeno un agente per il controllo');
      return;
    }

    this.isSaving = true;
    try {
      const agentiIds = this.selectedAgenti.map(a => a.id);
      const controllo = await this.supabaseService.createControllo(
        this.data.appostamentoId,
        this.newControlloData.toISOString(),
        agentiIds,
        this.newControlloNote || undefined
      );

      for (const file of this.selectedFiles) {
        await this.supabaseService.uploadControlloImage(controllo.id, file);
      }

      this.data.onSaved();
      this.dialogRef.close();
    } catch (error) {
      console.error('Error saving controllo:', error);
      alert('Errore durante il salvataggio del controllo');
    } finally {
      this.isSaving = false;
      this.cdr.detectChanges();
    }
  }

  cancel(): void {
    this.dialogRef.close();
  }
}
