import type { RolUsuario } from "../types";

export interface UsuarioSeed {
  username: string;
  display_name: string;
  rol: RolUsuario;
}

/** [descripción que se ve en la app, usernames implicados (no pueden votarla)] */
export type NominacionSeed = [descripcion: string, usernames: string[]];

export interface CategoriaSeed {
  nombre: string;
  es_videos?: boolean;
  nominaciones: NominacionSeed[];
}

export interface EdicionSeed {
  anio: number;
  categorias: CategoriaSeed[];
}
