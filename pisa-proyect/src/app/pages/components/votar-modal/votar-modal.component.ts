import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface VotarModalData {
  modo: 'votar' | 'editar';
  categoriaNombre: string;
  nominacionDescripcion: string;
  usuarioIds: number[];
}

/** Confirmación de voto. Se cierra con `true` si el usuario confirma. */
@Component({
  selector: 'app-votar-modal',
  templateUrl: './votar-modal.component.html',
  styleUrls: ['./votar-modal.component.scss'],
  imports: [MatDialogModule, MatButtonModule],
})
export class VotarModalComponent {
  readonly data = inject<VotarModalData>(MAT_DIALOG_DATA);
}
