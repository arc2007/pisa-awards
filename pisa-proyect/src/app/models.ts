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
  /** false = historias que se votan en la velada; el admin la abre en ese momento. */
  votacion_abierta: boolean;
  /** Solo la vota el admin (p. ej. Ganador de las pisalimpiadas); los demás la ven bloqueada. */
  solo_admin: boolean;
  /** Edición con el palmarés ya publicado: se ven los nominados, pero no se vota. */
  finalizada: boolean;
  /** Vacío para los no admin mientras la votación esté cerrada. */
  nominados: Nominacion[];
  haVotado: boolean;
  miVotoNominacionId: number | null;
  /** Solo viene si el usuario es admin. */
  resultados?: Resultado[];
  /** Solo admin: ganador guardado en la gala (desempate o más votado). */
  ganador_nominacion_id?: number | null;
}

export interface Premio {
  id: number;
  categoria: string;
  ganador: string;
  /** Vacío si el ganador no tiene cuenta en la app. */
  usuarios: Usuario[];
}

/** Fila del ranking histórico de nominaciones. */
export interface RankingNominaciones extends Usuario {
  total: number;
  porAnio: { anio: number; n: number }[];
}

export interface EdicionPalmares {
  anio: number;
  premios: Premio[];
}

/** Alguien que se ha votado a sí mismo (solo lo ve el admin, para la gala). */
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
  /** UTC, formato SQLite: "2026-12-10 09:30:00". */
  creado_en: string;
  usuario: Pick<Usuario, 'id' | 'username' | 'display_name'>;
}

/** GIF de la búsqueda (Klipy, a través del backend). */
export interface Gif {
  id: string;
  titulo: string;
  preview: string;
  url: string;
  ancho: number;
  alto: number;
}
