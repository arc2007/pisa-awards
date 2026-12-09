export type RolUsuario = "admin" | "interno" | "externo";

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

export interface CategoriaEstado {
  id: number;
  anio: number;
  nombre: string;
  descripcion: string | null;
  es_videos: boolean;
  nominados: Nominacion[];
  haVotado: boolean;
  miVotoNominacionId: number | null;
  /** Solo para admin. */
  resultados?: Resultado[];
}

declare global {
  namespace Express {
    interface Request {
      /** Usuario autenticado, lo rellena el middleware `requireAuth`. */
      usuario?: Usuario;
    }
  }
}
