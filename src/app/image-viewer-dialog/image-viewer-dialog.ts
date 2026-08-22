import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

export interface ImageViewerDialogData {
  imageUrl: string;
  alt?: string;
}

@Component({
  selector: 'app-image-viewer-dialog',
  imports: [MatDialogModule, MatIconModule, MatButtonModule],
  templateUrl: './image-viewer-dialog.html',
  styleUrl: './image-viewer-dialog.css',
})
export class ImageViewerDialog {
  public dialogRef = inject(MatDialogRef<ImageViewerDialog>);
  public data: ImageViewerDialogData = inject(MAT_DIALOG_DATA);

  close(): void {
    this.dialogRef.close();
  }
}
