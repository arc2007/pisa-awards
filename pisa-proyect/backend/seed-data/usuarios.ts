import type { UsuarioSeed } from "./tipos";

export const usuarios: UsuarioSeed[] = [
  { username: "rey",      display_name: "Alberto Rey",      rol: "admin" },
  { username: "olivares", display_name: "Álvaro Olivares",  rol: "interno" },
  { username: "andres",   display_name: "Andrés Fernández", rol: "interno" },
  { username: "botas",    display_name: "Santiago Botas",   rol: "interno" },
  { username: "cabezas",  display_name: "Pablo Cabezas",    rol: "interno" },
  { username: "cojo",     display_name: "Jorge Cojo",       rol: "interno" },
  { username: "cubo",     display_name: "Cubo",             rol: "interno" },
  { username: "nigy",     display_name: "Daniel García",    rol: "interno" },
  { username: "juaco",    display_name: "Joaquín González", rol: "interno" },
  { username: "lacasta",  display_name: "Lacasta",          rol: "interno" },
  { username: "rubita",   display_name: "Mario Elvira",     rol: "interno" },
  { username: "migu",     display_name: "Miguel Ángel",     rol: "interno" },
  { username: "monereo",  display_name: "Monereo",          rol: "interno" },
  { username: "vargas",   display_name: "Gonzalo Vargas",   rol: "interno" },
  { username: "vega",     display_name: "Gonzalo Vega",     rol: "interno" },
  { username: "mariano",  display_name: "Mariano",          rol: "interno" },
  { username: "rorro",    display_name: "Rodrigo Navarro",  rol: "interno" },
  { username: "redon",    display_name: "Redon",            rol: "interno" }, // Juanillo, interno desde 2026

  // Externos (pisarranas de reparto)
  { username: "igna",     display_name: "Igna",             rol: "externo" },
  { username: "torres",   display_name: "Torres",           rol: "externo" },
  { username: "santi",    display_name: "Santi",            rol: "externo" },
  { username: "alex",     display_name: "Alex",             rol: "externo" }, // desde 2026
  { username: "edu",      display_name: "Edu",              rol: "externo" }, // desde 2026
];
