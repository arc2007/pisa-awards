export type RolUsuario = 'admin' | 'interno' | 'externo';

export interface Usuario {
  id: number;
  username: string;
  display_name: string;
  rol: RolUsuario;
}

export interface Nominacion {
  id: number;
  descripcion: string;
  video_url: string | null;
  usuarios: Usuario[];
}

export interface Resultado {
  id: number;
  descripcion: string;
  votos: number;
}

/** Lo que devuelve GET /api/categorias para el usuario logueado. */
export interface Categoria {
  id: number;
  anio: number;
  nombre: string;
  descripcion: string | null;
  es_videos: boolean;
  nominados: Nominacion[];
  haVotado: boolean;
  miVotoNominacionId: number | null;
  /** Solo viene si el usuario es admin. */
  resultados?: Resultado[];
}
