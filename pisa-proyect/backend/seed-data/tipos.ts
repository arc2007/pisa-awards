import type { RolUsuario } from "../types";

export interface UsuarioSeed {
  username: string;
  display_name: string;
  rol: RolUsuario;
}

/**
 * [descripción que se ve en la app, usernames implicados (no pueden votarla), vídeo]
 * El vídeo es una ruta dentro de `<SQLITE_DIR>/videos/`, p. ej. "2026/clip.mp4".
 */
export type NominacionSeed = [descripcion: string, usernames: string[], video?: string];

export interface CategoriaSeed {
  nombre: string;
  es_videos?: boolean;
  /** Categoría de historias: la votación empieza cerrada y el admin la abre en la velada. */
  en_velada?: boolean;
  /** Solo la vota el admin; los demás la ven bloqueada y no les cuenta en el progreso. */
  solo_admin?: boolean;
  nominaciones: NominacionSeed[];
}

export interface EdicionSeed {
  anio: number;
  categorias: CategoriaSeed[];
}
