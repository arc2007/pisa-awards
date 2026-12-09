import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Usuario } from '../../../models';
import { FRASES_VOTO } from '../../../frases';
import { AvatarComponent } from '../../../shared/avatar.component';

export interface VotarModalData {
  modo: 'votar' | 'editar';
  categoriaNombre: string;
  nominacionDescripcion: string;
  usuarios: Usuario[];
}

/** Confirmación de voto. Se cierra con `true` si el usuario confirma. */
@Component({
  selector: 'app-votar-modal',
  templateUrl: './votar-modal.component.html',
  styleUrls: ['./votar-modal.component.scss'],
  imports: [MatDialogModule, AvatarComponent],
})
export class VotarModalComponent {
  readonly data = inject<VotarModalData>(MAT_DIALOG_DATA);
  /** Frases personalizadas de los nominados (ver src/app/frases.ts). */
  readonly frases = this.data.usuarios.map((u) => FRASES_VOTO[u.username]).filter(Boolean);
}
