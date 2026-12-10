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
