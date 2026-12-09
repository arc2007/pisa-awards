import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { Categoria, Nominacion } from '../../models';
import { AuthService } from '../../services/auth.service';
import { CategoriasService } from '../../services/categorias.service';
import { VotosService } from '../../services/votos.service';
import { VotarModalComponent, VotarModalData } from '../components/votar-modal/votar-modal.component';

@Component({
  selector: 'app-categorias-list',
  templateUrl: './categorias-list.component.html',
  styleUrls: ['./categorias-list.component.scss'],
})
export class CategoriasListComponent implements OnInit {
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private categoriasService = inject(CategoriasService);
  private votosService = inject(VotosService);
  private auth = inject(AuthService);

  readonly isAdmin = this.auth.isAdmin;
  readonly categorias = signal<Categoria[]>([]);
  readonly loading = signal(true);
  readonly categoriaAbierta = signal<number | null>(null);
  readonly anio = computed(() => this.categorias()[0]?.anio ?? new Date().getFullYear());

  ngOnInit(): void {
    this.cargarCategorias();
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  toggleCategoria(cat: Categoria): void {
    this.categoriaAbierta.update((abierta) => (abierta === cat.id ? null : cat.id));
  }

  miVotoDescripcion(cat: Categoria): string | null {
    return cat.nominados.find((n) => n.id === cat.miVotoNominacionId)?.descripcion ?? null;
  }

  esMiNominacion(nom: Nominacion): boolean {
    const yo = this.auth.usuario()?.id;
    return nom.usuarios.some((u) => u.id === yo);
  }

  abrirModal(cat: Categoria, nom: Nominacion): void {
    if (cat.miVotoNominacionId === nom.id || this.esMiNominacion(nom)) return;

    const data: VotarModalData = {
      modo: cat.haVotado ? 'editar' : 'votar',
      categoriaNombre: cat.nombre,
      nominacionDescripcion: nom.descripcion,
      usuarioIds: nom.usuarios.map((u) => u.id),
    };

    this.dialog
      .open(VotarModalComponent, { data, width: '420px', maxWidth: '95vw', panelClass: 'votar-dialog' })
      .afterClosed()
      .subscribe((confirmado) => {
        if (confirmado) this.votar(cat, nom);
      });
  }

  private cargarCategorias(): void {
    this.categoriasService.listar().subscribe({
      next: (cats) => {
        this.categorias.set(cats);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        alert('Error cargando categorías');
      },
    });
  }

  private votar(cat: Categoria, nom: Nominacion): void {
    this.votosService.votar(nom.id).subscribe({
      next: () => {
        if (this.isAdmin()) {
          // El admin necesita los resultados recalculados.
          this.cargarCategorias();
          return;
        }
        this.categorias.update((cats) =>
          cats.map((c) => (c.id === cat.id ? { ...c, haVotado: true, miVotoNominacionId: nom.id } : c)),
        );
      },
      error: (err) => alert(err.error?.error || 'Error al votar'),
    });
  }
}
