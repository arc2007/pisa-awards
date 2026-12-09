import type { EdicionSeed } from "./tipos";

export const edicion2026: EdicionSeed = {
  anio: 2026,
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
      nombre: "Mayor liado",
      nominaciones: [
        ["Mario Elvira", ["rubita"]],
        ["Pablo Cabezas", ["cabezas"]],
        ["Joaquín González", ["juaco"]],
        ["Andrés Fernández", ["andres"]],
      ],
    },
    {
      nombre: "Más putero",
      nominaciones: [
        ["Santiago Botas", ["botas"]],
        ["Pablo Cabezas", ["cabezas"]],
        ["Daniel García", ["nigy"]],
        ["Joaquín González", ["juaco"]],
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
      nombre: "Most improved player",
      nominaciones: [
        ["Santiago Botas", ["botas"]],
        ["Daniel García", ["nigy"]],
        ["Andrés Fernández", ["andres"]],
        ["Rodrigo Navarro", ["rorro"]],
      ],
    },
    {
      nombre: "Most funny player",
      nominaciones: [
        ["Joaquín González", ["juaco"]],
        ["Mario Elvira", ["rubita"]],
        ["Cubo", ["cubo"]],
        ["Andrés Fernández", ["andres"]],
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
      nombre: "Mayor blackout",
      en_velada: true,
      nominaciones: [
        ["Juanillo la noche de los premios", ["redon"]],
        ["Redonyahu la noche de alerón", ["redon"]],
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
      nombre: "Mejor clip del año",
      es_videos: true,
      nominaciones: [
        ["Rescatador o rescatado?", ["cubo"], "2026/rescatador-o-rescatado.mp4"],
        ["Un mañaneo más", ["olivares"]], // falta el vídeo: lo tiene Oli
        ["Me corro me corro", ["rorro"], "2026/me-corro-me-corro.mp4"],
        ["Epstein con vietnamitas", ["juaco"], "2026/epstein-con-vietnamitas.mp4"],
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
