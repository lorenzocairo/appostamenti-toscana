import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { SupabaseService, Controllo } from '../services/supabase.service';
import { ControlloDetailDialog } from '../controllo-detail-dialog/controllo-detail-dialog';
import { AddControlloDialog } from '../add-controllo-dialog/add-controllo-dialog';

export interface ControlliDialogData {
  appostamentoId: number;
  appostamentoNome: string;
}

@Component({
  selector: 'app-controlli-dialog',
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCardModule
  ],
  templateUrl: './controlli-dialog.html',
  styleUrl: './controlli-dialog.css',
})
export class ControlliDialog implements OnInit {
  public dialogRef = inject(MatDialogRef<ControlliDialog>);
  public data: ControlliDialogData = inject(MAT_DIALOG_DATA);
  private supabaseService = inject(SupabaseService);
  private cdr = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);

  controlli: Controllo[] = [];
  isLoading = true;

  async ngOnInit(): Promise<void> {
    await this.loadControlli();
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

  openControlloDetail(controllo: Controllo): void {
    this.dialog.open(ControlloDetailDialog, {
      data: {
        controllo,
        onDeleted: () => this.loadControlli()
      },
      width: '600px',
      maxWidth: '90vw'
    });
  }

  openAddControllo(): void {
    this.dialog.open(AddControlloDialog, {
      data: {
        appostamentoId: this.data.appostamentoId,
        onSaved: () => this.loadControlli()
      },
      width: '600px',
      maxWidth: '90vw'
    });
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('it-IT', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}
