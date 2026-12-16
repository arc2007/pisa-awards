import type { EdicionSeed, NominacionSeed } from "./tipos";
import { usuarios } from "./usuarios";

export const edicion2026: EdicionSeed = {
  anio: 2026,
  // Orden OFICIAL de entrega y de votación (Andrés, 12/12/2026), en packs de 2.
  categorias: [
    {
      nombre: "Mejor creador de memes",
      nominaciones: [
        ["Daniel García", ["nigy"]],
        ["Joaquín González", ["juaco"]],
        ["Mario Elvira", ["rubita"]],
        ["Andrés Fernández", ["andres"]],
      ],
    },
    {
      nombre: "Gymbro del año",
      nominaciones: [
        ["Santiago Botas", ["botas"]],
        ["Rodrigo Navarro", ["rorro"]],
        ["Andrés Fernández", ["andres"]],
        ["Pablo Cabezas", ["cabezas"]],
      ],
    },
    {
      nombre: "Most valuable obrero",
      nominaciones: [
        ["Pablo Cabezas", ["cabezas"]],
        ["Daniel García", ["nigy"]],
        ["Jorge Cojo", ["cojo"]],
        ["Joaquín González", ["juaco"]],
      ],
    },
    {
      nombre: "Ghandi",
      nominaciones: [
        ["Joaquín González", ["juaco"]],
        ["Mario Elvira", ["rubita"]],
        ["Andrés Fernández", ["andres"]],
        ["Álvaro Olivares", ["olivares"]],
      ],
    },
    {
      nombre: "Más putero",
      nominaciones: [
        ["Santiago Botas", ["botas"]],
        ["Pablo Cabezas", ["cabezas"]],
        ["Daniel García", ["nigy"]],
        ["Cubo", ["cubo"]],
      ],
    },
    {
      nombre: "Mayor hustler",
      nominaciones: [
        ["Gonzalo Vega", ["vega"]],
        ["Lacasta", ["lacasta"]],
        ["Jorge Cojo", ["cojo"]],
        ["Álvaro Olivares", ["olivares"]],
      ],
    },
    {
      nombre: "Mayor liado",
      nominaciones: [
        ["Mario Elvira", ["rubita"]],
        ["Pablo Cabezas", ["cabezas"]],
        ["Joaquín González", ["juaco"]],
        ["Andrés Fernández", ["andres"]],
      ],
    },
    {
      nombre: "Mayor blackout",
      en_velada: true,
      nominaciones: [
        ["Juanillo la noche de los premios", ["redon"]],
        ["Redonyahu la noche de alerón", ["redon"]],
      ],
    },
    {
      nombre: "Most improved player",
      nominaciones: [
        ["Santiago Botas", ["botas"]],
        ["Daniel García", ["nigy"]],
        ["Andrés Fernández", ["andres"]],
        ["Rodrigo Navarro", ["rorro"]],
      ],
    },
    {
      nombre: "Mayor performance del año",
      en_velada: true,
      nominaciones: [
        ["Botas vuelve de la feria", ["botas"]],
        ["Andrés noche gratis octogon", ["andres"]],
        ["Polla y huevos en Mallorca", ["cabezas", "botas", "andres", "nigy"]],
        ["Año laboral Joaquín", ["juaco"]],
      ],
    },
    {
      nombre: "Most funny player",
      nominaciones: [
        ["Joaquín González", ["juaco"]],
        ["Mario Elvira", ["rubita"]],
        ["Álvaro Olivares", ["olivares"]],
        ["Andrés Fernández", ["andres"]],
      ],
    },
    {
      nombre: "Mayor druida",
      en_velada: true,
      nominaciones: [
        ["Popper y crucigrama", ["olivares", "andres"]],
        ["Sótano mesa redonda keli cubo", ["botas", "cubo", "andres"]],
        ["Alex dedo", ["alex", "nigy"]],
        ["Andrés duerme en el suelo de sobredosis", ["andres"]],
      ],
    },
    {
      nombre: "Mejor pisarranas de reparto",
      nominaciones: [
        ["Alex", ["alex"]],
        ["Torres", ["torres"]],
        ["Igna", ["igna"]],
        ["Edu", ["edu"]],
      ],
    },
    {
      nombre: "Mayor masonada",
      en_velada: true,
      nominaciones: [
        ["Black Friday", ["botas"]],
        ["Dani se encara con Moi", ["nigy"]],
        ["Botas y Andrés se dejan únicas llaves en baño caseta feria", ["botas", "andres"]],
        ["Mario en Toros", ["rubita"]],
      ],
    },
    {
      nombre: "Mejor borracho",
      nominaciones: [
        ["Álvaro Olivares", ["olivares"]],
        ["Cubo", ["cubo"]],
        ["Joaquín González", ["juaco"]],
        ["Andrés Fernández", ["andres"]],
      ],
    },
    {
      nombre: "Mejor clip del año",
      es_videos: true,
      nominaciones: [
        ["Rescatador o rescatado?", ["cubo"], "2026/rescatador-o-rescatado.mp4"],
        ["Un mañaneo más", ["olivares"], "2026/un-mananeo-mas.mp4"],
        ["Me corro me corro", ["rorro"], "2026/me-corro-me-corro.mp4"],
        ["Epstein con vietnamitas", ["juaco"], "2026/epstein-con-vietnamitas.mp4"],
      ],
    },
    {
      // Lo decide el admin según el resultado de las pisalimpiadas; puede ganar cualquiera.
      nombre: "Ganador de las pisalimpiadas",
      solo_admin: true,
      nominaciones: usuarios.map((u): NominacionSeed => [u.display_name, [u.username]]),
    },
    {
      // Premio trampa (va el último, también en la gala): votar a Mario cuenta como
      // voto a uno de los Albertos (ver routes/votos.ts).
      nombre: "Mejor creador de aplicaciones",
      nominaciones: [
        ["Alberto Rey", ["rey"]],
        ["Mario Elvira", ["rubita"]],
        ["Alberto Rey (el de verdad)", ["rey"]],
        ["Alberto Rey (el que hizo esta app)", ["rey"]],
      ],
    },
  ],
};
