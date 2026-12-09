/**
 * Carga usuarios y las ediciones de `seed-data/`. Se puede ejecutar varias veces:
 * lo que ya existe no se toca (las categorías se identifican por año + nombre).
 *
 * A los usuarios NUEVOS se les genera una contraseña aleatoria y se imprime
 * por consola (no se guarda en el código). Para cambiar las de los existentes
 * usa `npm run reset-passwords`.
 */
import { all, get, initDb, run } from "./db";
import { generarPassword, hashPassword } from "./passwords";
import { edicion2025 } from "./seed-data/2025";
import { edicion2026 } from "./seed-data/2026";
import type { EdicionSeed } from "./seed-data/tipos";
import { usuarios } from "./seed-data/usuarios";

const ediciones: EdicionSeed[] = [edicion2025, edicion2026];

async function seedUsuarios(): Promise<{ username: string; password: string }[]> {
  const nuevas: { username: string; password: string }[] = [];
  for (const u of usuarios) {
    const password = generarPassword();
    const { changes } = await run(
      `INSERT OR IGNORE INTO usuarios (username, display_name, rol, password) VALUES (?, ?, ?, ?)`,
      [u.username, u.display_name, u.rol, await hashPassword(password)]
    );
    if (changes) nuevas.push({ username: u.username, password });
  }
  return nuevas;
}

/** Devuelve el id de la fila que cumple `where`, o la inserta si no existe. */
async function obtenerOCrear(select: string, selectParams: unknown[], insert: string, insertParams: unknown[]) {
  const existente = await get<{ id: number }>(select, selectParams);
  return existente?.id ?? (await run(insert, insertParams)).lastID;
}

async function seedEdicion(edicion: EdicionSeed, idPorUsername: Map<string, number>): Promise<void> {
  for (const cat of edicion.categorias) {
    const categoriaId = await obtenerOCrear(
      `SELECT id FROM categorias WHERE anio = ? AND nombre = ?`,
      [edicion.anio, cat.nombre],
      `INSERT INTO categorias (anio, nombre, es_videos) VALUES (?, ?, ?)`,
      [edicion.anio, cat.nombre, cat.es_videos ? 1 : 0]
    );

    for (const [descripcion, usernames] of cat.nominaciones) {
      const nominacionId = await obtenerOCrear(
        `SELECT id FROM nominaciones WHERE categoria_id = ? AND descripcion = ?`,
        [categoriaId, descripcion],
        `INSERT INTO nominaciones (categoria_id, descripcion) VALUES (?, ?)`,
        [categoriaId, descripcion]
      );

      for (const username of usernames) {
        const usuarioId = idPorUsername.get(username);
        if (!usuarioId) throw new Error(`Usuario desconocido en "${descripcion}" (${edicion.anio}): ${username}`);
        await run(`INSERT OR IGNORE INTO nominacion_usuarios (nominacion_id, usuario_id) VALUES (?, ?)`, [
          nominacionId,
          usuarioId,
        ]);
      }
    }
  }

  const n = edicion.categorias.reduce((acc, c) => acc + c.nominaciones.length, 0);
  console.log(`✅ ${edicion.anio}: ${edicion.categorias.length} categorías, ${n} nominaciones`);
}

async function seed() {
  await initDb();
  const nuevas = await seedUsuarios();

  const idPorUsername = new Map(
    (await all<{ id: number; username: string }>(`SELECT id, username FROM usuarios`)).map((u) => [u.username, u.id])
  );
  for (const edicion of ediciones) await seedEdicion(edicion, idPorUsername);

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
