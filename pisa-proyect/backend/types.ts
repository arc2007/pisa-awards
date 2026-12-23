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
  /** false = categoría de historias que aún no se puede votar (se abre en la velada). */
  votacion_abierta: boolean;
  /** Solo puede votarla el admin (p. ej. Ganador de las pisalimpiadas). */
  solo_admin: boolean;
  /** Edición con el palmarés ya publicado: se ven los nominados, pero no se vota. */
  finalizada: boolean;
  nominados: Nominacion[];
  haVotado: boolean;
  miVotoNominacionId: number | null;
  /** Solo para admin. */
  resultados?: Resultado[];
  /** Solo para admin: ganador guardado en la gala (null si aún no se ha decidido). */
  ganador_nominacion_id?: number | null;
}

export interface Premio {
  id: number;
  categoria: string;
  ganador: string;
  /** Usuarios ganadores (vacío si el ganador no tiene cuenta en la app). */
  usuarios: Usuario[];
}

export interface EdicionPalmares {
  anio: number;
  premios: Premio[];
}

/** Fila del ranking histórico de nominaciones. */
export interface RankingNominaciones extends Usuario {
  total: number;
  porAnio: { anio: number; n: number }[];
}

export interface Autovoto {
  username: string;
  display_name: string;
  categoria: string;
  nominacion: string;
  veces: number;
  ultimo: string;
}

/** Mensaje del chat de un premio (texto, GIF o los dos). */
export interface Comentario {
  id: number;
  categoria_id: number;
  texto: string | null;
  gif_url: string | null;
  gif_ancho: number | null;
  gif_alto: number | null;
  creado_en: string;
  usuario: Pick<Usuario, "id" | "username" | "display_name">;
}

/** GIF de la búsqueda (Klipy), ya reducido a lo que usa la app. */
export interface Gif {
  id: string;
  titulo: string;
  /** Miniatura para el selector. */
  preview: string;
  /** Versión que se guarda en el comentario. */
  url: string;
  ancho: number;
  alto: number;
}

declare global {
  namespace Express {
    interface Request {
      /** Usuario autenticado, lo rellena el middleware `requireAuth`. */
      usuario?: Usuario;
    }
  }
}
