import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SupabaseService, Controllo, ControlloImage } from '../services/supabase.service';
import { ImageViewerDialog } from '../image-viewer-dialog/image-viewer-dialog';

export interface ControlloDetailDialogData {
  controllo: Controllo;
  onDeleted: () => void;
}

@Component({
  selector: 'app-controllo-detail-dialog',
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './controllo-detail-dialog.html',
  styleUrl: './controllo-detail-dialog.css',
})
export class ControlloDetailDialog {
  public dialogRef = inject(MatDialogRef<ControlloDetailDialog>);
  public data: ControlloDetailDialogData = inject(MAT_DIALOG_DATA);
  private supabaseService = inject(SupabaseService);
  private cdr = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);

  get controllo(): Controllo {
    return this.data.controllo;
  }

  openImage(image: ControlloImage): void {
    this.dialog.open(ImageViewerDialog, {
      data: { imageUrl: image.url, alt: 'Immagine controllo ' + this.formatDate(this.controllo.data) },
      panelClass: 'image-viewer-panel',
      backdropClass: 'image-viewer-backdrop',
      maxWidth: '100vw',
      maxHeight: '100vh',
    });
  }

  canDeleteControllo(): boolean {
    const currentUser = this.supabaseService.currentUser;
    return currentUser?.id === this.controllo.agente_id;
  }

  async deleteImage(image: ControlloImage): Promise<void> {
    if (!confirm('Vuoi eliminare questa immagine?')) {
      return;
    }

    try {
      await this.supabaseService.deleteControlloImage(image.id, image.storage_path);

      // Remove image from local array
      const index = this.controllo.images?.findIndex(img => img.id === image.id);
      if (index !== undefined && index >= 0 && this.controllo.images) {
        this.controllo.images.splice(index, 1);
      }
      this.cdr.detectChanges();
    } catch (error) {
      console.error('Error deleting image:', error);
      alert('Errore durante l\'eliminazione dell\'immagine');
    }
  }

  async deleteControllo(): Promise<void> {
    if (!confirm('Vuoi eliminare questo controllo? Verranno eliminate anche tutte le immagini associate.')) {
      return;
    }

    try {
      await this.supabaseService.deleteControllo(this.controllo.id);
      this.data.onDeleted();
      this.dialogRef.close();
    } catch (error) {
      console.error('Error deleting controllo:', error);
      const errorMessage = error instanceof Error ? error.message : 'Errore durante l\'eliminazione del controllo';
      alert(errorMessage);
    }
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
