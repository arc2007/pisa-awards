/**
 * Carga usuarios, categorías y nominaciones. Se puede ejecutar varias veces:
 * lo que ya existe no se toca.
 *
 * A los usuarios NUEVOS se les genera una contraseña aleatoria y se imprime
 * por consola (no se guarda en el código). Para cambiar las de los existentes
 * usa `npm run reset-passwords`.
 */
import { all, get, initDb, run } from "./db";
import { generarPassword, hashPassword } from "./passwords";
import type { RolUsuario } from "./types";

const usuarios: { username: string; display_name: string; rol: RolUsuario }[] = [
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
  // Externos (pisarranas de reparto)
  { username: "redon",    display_name: "Redon",            rol: "externo" },
  { username: "igna",     display_name: "Igna",             rol: "externo" },
  { username: "torres",   display_name: "Torres",           rol: "externo" },
  { username: "santi",    display_name: "Santi",            rol: "externo" },
];

/** El índice + 1 es el id de la categoría. */
const categorias: { nombre: string; es_videos?: boolean }[] = [
  { nombre: "Mejor creador de memes" },
  { nombre: "Gymbro del año" },
  { nombre: "Most valuable obrero" },
  { nombre: "Mayor liado" },
  { nombre: "Más putero" },
  { nombre: "Mayor hustler" },
  { nombre: "Mayor masonada" },
  { nombre: "Most improved player" },
  { nombre: "Most funny player" },
  { nombre: "Mayor druida" },
  { nombre: "Mejor pisarranas de reparto" },
  { nombre: "Mayor performance del año" },
  { nombre: "Mejor clip del año", es_videos: true },
  { nombre: "Mayor blackout" },
  { nombre: "Mejor borracho" },
];

/** [categoría, descripción, usernames implicados] */
const nominaciones: [number, string, string[]][] = [
  [1, "Daniel García", ["nigy"]],
  [1, "Andrés Fernández", ["andres"]],
  [1, "Mario Elvira", ["rubita"]],
  [1, "Joaquín González", ["juaco"]],

  [2, "Santiago Botas", ["botas"]],
  [2, "Andrés Fernández", ["andres"]],
  [2, "Pablo Cabezas", ["cabezas"]],
  [2, "Gonzalo Vargas", ["vargas"]],

  [3, "Álvaro Olivares", ["olivares"]],
  [3, "Joaquín González", ["juaco"]],
  [3, "Jorge Cojo", ["cojo"]],
  [3, "Miguel Ángel", ["migu"]],

  [4, "Andrés Fernández", ["andres"]],
  [4, "Joaquín González", ["juaco"]],
  [4, "Daniel García", ["nigy"]],
  [4, "Santiago Botas", ["botas"]],

  [5, "Daniel García", ["nigy"]],
  [5, "Pablo Cabezas", ["cabezas"]],
  [5, "Santiago Botas", ["botas"]],
  [5, "Alberto Rey", ["rey"]],

  [6, "Rodrigo Navarro", ["rorro"]],
  [6, "Pablo Cabezas", ["cabezas"]],
  [6, "Andrés Fernández", ["andres"]],
  [6, "Santiago Botas", ["botas"]],

  [7, "Botas perdiendo los 3 trofeos nada más ganarlos", ["botas"]],
  [7, "Botas pilla 2 taxis para buscar a Juaco por el barrio y al dar con él se mete hostión en su cara y J pasa de él", ["botas", "juaco"]],
  [7, "Migu quedándose sobao en la puerta del MSG y siendo despertado por unos munipas", ["migu"]],
  [7, "Mario rompiéndose dedo del pie por ir en bici mamao e intentar cambiar de canción", ["rubita"]],

  [8, "Santiago Botas", ["botas"]],
  [8, "Gonzalo Vega", ["vega"]],
  [8, "Andrés Fernández", ["andres"]],
  [8, "Jorge Cojo", ["cojo"]],

  [9, "Joaquín González", ["juaco"]],
  [9, "Mario Elvira", ["rubita"]],
  [9, "Andrés Fernández", ["andres"]],
  [9, "Santiago Botas", ["botas"]],

  [10, "Gramo de farla y cri un martes laborable en piwi cubo laburando al día siguiente", ["cubo"]],
  [10, "El Cuerdo truca batido de protes a El Loco", []],
  [10, "Migu Andy dando popperazos con pipazos con una manzana en una esquina del chapan", ["migu", "andres"]],

  [11, "Redon", ["redon"]],
  [11, "Igna", ["igna"]],
  [11, "Torres", ["torres"]],
  [11, "Santi", ["santi"]],

  [12, "J y Botas un jueves de montesa + tuk se cuelan en la fiesta del periódico El Español", ["juaco", "botas"]],
  [12, "Botas después de la ruta de la cirrosis le quita un neceser a un pibe que rompe una ventana para robarlo y lo devuelve", ["botas"]],
  [12, "Juaco llamando a Daria a las 4am post tuk", ["juaco"]],

  [13, "Help me en Sitges", ["andres"]],
  [13, "Juaco bailando con niñas", ["juaco"]],
  [13, "Juaco yappin", ["juaco"]],

  [14, "Ex de Botas y novia de Peki pintando coche de Dieguin y bañera en el pekifest", ["botas", "cabezas"]],
  [14, "Andy post cuidar de fentanyl entra en blackout coge moto y se rompe gemelo sin saber como", ["andres"]],
  [14, "Migu un jueves casi tira mesa de DJ, es echado y luego se intenta ligar a la de los tickets", ["migu"]],

  [15, "Álvaro Olivares", ["olivares"]],
  [15, "Santiago Botas", ["botas"]],
  [15, "Jorge Cojo", ["cojo"]],
  [15, "Joaquín González", ["juaco"]],
];

async function seed() {
  await initDb();

  const nuevas: { username: string; password: string }[] = [];
  for (const u of usuarios) {
    const password = generarPassword();
    const { changes } = await run(
      `INSERT OR IGNORE INTO usuarios (username, display_name, rol, password) VALUES (?, ?, ?, ?)`,
      [u.username, u.display_name, u.rol, await hashPassword(password)]
    );
    if (changes) nuevas.push({ username: u.username, password });
  }

  for (const [i, c] of categorias.entries()) {
    await run(`INSERT OR IGNORE INTO categorias (id, nombre, es_videos) VALUES (?, ?, ?)`, [
      i + 1,
      c.nombre,
      c.es_videos ? 1 : 0,
    ]);
  }

  const idPorUsername = new Map(
    (await all<{ id: number; username: string }>(`SELECT id, username FROM usuarios`)).map((u) => [u.username, u.id])
  );

  for (const [categoriaId, descripcion, usernames] of nominaciones) {
    const existente = await get<{ id: number }>(
      `SELECT id FROM nominaciones WHERE categoria_id = ? AND descripcion = ?`,
      [categoriaId, descripcion]
    );
    const nominacionId =
      existente?.id ??
      (await run(`INSERT INTO nominaciones (categoria_id, descripcion) VALUES (?, ?)`, [categoriaId, descripcion])).lastID;

    for (const username of usernames) {
      const usuarioId = idPorUsername.get(username);
      if (!usuarioId) throw new Error(`Usuario desconocido en nominación: ${username}`);
      await run(`INSERT OR IGNORE INTO nominacion_usuarios (nominacion_id, usuario_id) VALUES (?, ?)`, [
        nominacionId,
        usuarioId,
      ]);
    }
  }

  console.log(`✅ Seed completado: ${usuarios.length} usuarios, ${categorias.length} categorías, ${nominaciones.length} nominaciones`);
  if (nuevas.length) {
    console.log("\n🔑 Contraseñas de los usuarios nuevos (apúntalas, no se vuelven a mostrar):");
    console.table(nuevas);
  }
}

seed().then(
  () => process.exit(0),
  (err) => {
    console.error("❌ Error en seed:", err);
    process.exit(1);
  }
);
