import type { EdicionSeed, NominacionSeed } from "./tipos";

/** Nominados que son personas: [nombre, username] sin historia. */
const p = (nombre: string, username: string): NominacionSeed => [nombre, [username]];

const andres = p("Andrés Fernández", "andres");
const botas = p("Santiago Botas", "botas");
const cabezas = p("Pablo Cabezas", "cabezas");
const cubo = p("Cubo", "cubo");
const dani = p("Daniel García", "nigy");
const juaco = p("Joaquín González", "juaco");
const mario = p("Mario Elvira", "rubita");
const migu = p("Miguel Ángel", "migu");
const olivares = p("Álvaro Olivares", "olivares");
const rorro = p("Rodrigo Navarro", "rorro");

/**
 * Edición anterior a la app (sacada de la papeleta "PISAWARDS 2024.pdf"): solo cuenta para el
 * ranking de nominaciones. Las historias de grupo sin nombres van sin usuarios.
 */
export const edicion2024: EdicionSeed = {
  anio: 2024,
  categorias: [
    { nombre: "Mejor creador de memes", nominaciones: [dani, andres, mario, juaco] },
    { nombre: "Gymbro del año", nominaciones: [botas, andres, cabezas, rorro] },
    { nombre: "Most valuable obrero", nominaciones: [olivares, juaco, p("Jorge Cojo", "cojo"), migu] },
    { nombre: "Mayor liado", nominaciones: [olivares, juaco, migu, botas] },
    { nombre: "Más putero", nominaciones: [dani, cabezas, cubo, rorro] },
    { nombre: "Mayor hustler", nominaciones: [olivares, p("Gonzalo Vargas", "vargas"), andres, juaco] },
    {
      nombre: "Mayor masonada",
      nominaciones: [
        ["Peki gastando en carural el triple que el resto por reventar el coche", ["cabezas"]],
        ["Botas casi quedándose ciego por poner la cara en un aspersor", ["botas"]],
        ["Migu soba en el curro por no tener las llaves de su casa", ["migu"]],
        ["Botas llevándose buco en tuk por hacer descarte a un móvil", ["botas"]],
      ],
    },
    { nombre: "Most improved player", nominaciones: [p("Alberto Rey", "rey"), migu, andres, cabezas] },
    { nombre: "Most funny player", nominaciones: [juaco, mario, migu, cubo] },
    {
      nombre: "Mayor druida",
      nominaciones: [
        ["Rey metiéndose cri para cantar con la guitarra", ["rey"]],
        ["Andrés metiéndose pipazos para ver un partido del Madrid", ["andres"]],
        ["Juaco metiéndose para luego ir a comer hamburguesa al Hundred", ["juaco"]],
        ["Farleo en Sitges para cualquier tipo de acción psicomotriz", []],
      ],
    },
    {
      nombre: "Mejor pisarranas de reparto",
      nominaciones: [p("Redon", "redon"), p("Igna", "igna"), ["Cris", []], p("Mariano", "mariano")],
    },
    {
      nombre: "Mayor performance del año",
      nominaciones: [
        ["Botas liándola en Camoi y luego robándole piti y huyendo", ["botas"]],
        ["Conjura milenaria + toros (puerta grande)", []],
        ["Maba estudiando máster para trabajar en Fabrik", ["monereo"]], // Maba = Monereo
      ],
    },
    {
      nombre: "Mejor clip del año",
      nominaciones: [
        ["Tirándonos a por la comida en carural", []],
        ["Un beso y una flor", []],
        ["Oli cantando «Camino a la Tuk»", ["olivares"]],
        ["Documental sobre Migu", ["migu"]],
      ],
    },
    {
      nombre: "Mayor blackout",
      nominaciones: [
        ["Migu en banco al lado del Fritan", ["migu"]],
        ["Cabezas en caYeico", ["cabezas"]],
        ["Juaco en carural", ["juaco"]],
        ["Juaco incrustándose en sofá reservado cumple maba", ["juaco"]],
      ],
    },
    { nombre: "Mejor borracho", nominaciones: [olivares, migu, cubo, juaco] },
  ],
};
