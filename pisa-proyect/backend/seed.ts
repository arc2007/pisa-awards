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
import { edicion2024 } from "./seed-data/2024";
import { edicion2025 } from "./seed-data/2025";
import { edicion2026 } from "./seed-data/2026";
import { DESCRIPCIONES } from "./seed-data/descripciones";
import { palmares } from "./seed-data/palmares";
import type { EdicionSeed } from "./seed-data/tipos";
import { TRAMPA } from "./seed-data/trampa";
import { usuarios } from "./seed-data/usuarios";

const ediciones: EdicionSeed[] = [edicion2024, edicion2025, edicion2026];

async function seedUsuarios(): Promise<{ username: string; password: string }[]> {
  const nuevas: { username: string; password: string }[] = [];
  for (const u of usuarios) {
    const password = generarPassword();
    const { changes } = await run(
      `INSERT OR IGNORE INTO usuarios (username, display_name, rol, password) VALUES (?, ?, ?, ?)`,
      [u.username, u.display_name, u.rol, await hashPassword(password)]
    );
    if (changes) nuevas.push({ username: u.username, password });
    // Si ya existía, se sincronizan nombre y rol (la contraseña no se toca).
    else await run(`UPDATE usuarios SET display_name = ?, rol = ? WHERE username = ?`, [u.display_name, u.rol, u.username]);
  }
  return nuevas;
}

/** Devuelve el id de la fila que cumple `where`, o la inserta si no existe. */
async function obtenerOCrear(select: string, selectParams: unknown[], insert: string, insertParams: unknown[]) {
  const existente = await get<{ id: number }>(select, selectParams);
  return existente?.id ?? (await run(insert, insertParams)).lastID;
}

async function seedEdicion(edicion: EdicionSeed, idPorUsername: Map<string, number>): Promise<void> {
  for (const [orden, cat] of edicion.categorias.entries()) {
    const categoriaId = await obtenerOCrear(
      `SELECT id FROM categorias WHERE anio = ? AND nombre = ?`,
      [edicion.anio, cat.nombre],
      `INSERT INTO categorias (anio, nombre, es_videos, votacion_abierta) VALUES (?, ?, ?, ?)`,
      [edicion.anio, cat.nombre, cat.es_videos ? 1 : 0, cat.en_velada ? 0 : 1]
    );
    // El orden (entrega y votación) sí se sobrescribe: manda la posición en seed-data/<año>.ts.
    await run(`UPDATE categorias SET orden = ?, solo_admin = ? WHERE id = ?`, [
      orden,
      cat.solo_admin ? 1 : 0,
      categoriaId,
    ]);
    // La descripción (guía de premios) sí se sobrescribe, para poder corregirla y volver a ejecutar.
    const descripcion = DESCRIPCIONES[cat.nombre];
    if (descripcion) await run(`UPDATE categorias SET descripcion = ? WHERE id = ?`, [descripcion, categoriaId]);

    for (const [descripcion, usernames, video] of cat.nominaciones) {
      const nominacionId = await obtenerOCrear(
        `SELECT id FROM nominaciones WHERE categoria_id = ? AND descripcion = ?`,
        [categoriaId, descripcion],
        `INSERT INTO nominaciones (categoria_id, descripcion) VALUES (?, ?)`,
        [categoriaId, descripcion]
      );
      // El vídeo se puede añadir más tarde (p. ej. cuando alguien lo pase).
      if (video) await run(`UPDATE nominaciones SET video_url = ? WHERE id = ?`, [video, nominacionId]);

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

/** Palmarés: aquí sí se sobrescribe, para poder corregir un ganador y volver a ejecutar. */
/** Premio trampa: todo el mundo empieza con su voto puesto en un Alberto (si no ha votado ya). */
async function seedVotosTrampa(): Promise<void> {
  const categoria = await get<{ id: number }>(`SELECT id FROM categorias WHERE anio = ? AND nombre = ?`, [
    TRAMPA.anio,
    TRAMPA.categoria,
  ]);
  if (!categoria) return;
  const albertos = await all<{ id: number }>(`SELECT id FROM nominaciones WHERE categoria_id = ? AND descripcion <> ?`, [
    categoria.id,
    TRAMPA.nominacion,
  ]);
  if (!albertos.length) return;

  let puestos = 0;
  for (const u of await all<{ id: number }>(`SELECT id FROM usuarios`)) {
    const alberto = albertos[Math.floor(Math.random() * albertos.length)];
    const { changes } = await run(
      `INSERT OR IGNORE INTO votos (votante_id, categoria_id, nominacion_id) VALUES (?, ?, ?)`,
      [u.id, categoria.id, alberto.id]
    );
    puestos += changes;
  }
  console.log(`✅ ${TRAMPA.categoria}: ${puestos} votos a Alberto puestos de serie`);
}

async function seedPalmares(idPorUsername: Map<string, number>): Promise<void> {
  for (const [anio, ganadores] of Object.entries(palmares)) {
    for (const [orden, [categoria, ganador, usernames]] of ganadores.entries()) {
      await run(
        `INSERT INTO palmares (anio, orden, categoria, ganador) VALUES (?, ?, ?, ?)
         ON CONFLICT(anio, categoria) DO UPDATE SET orden = excluded.orden, ganador = excluded.ganador`,
        [Number(anio), orden, categoria, ganador]
      );
      const { id } = (await get<{ id: number }>(`SELECT id FROM palmares WHERE anio = ? AND categoria = ?`, [
        Number(anio),
        categoria,
      ]))!;

      await run(`DELETE FROM palmares_usuarios WHERE palmares_id = ?`, [id]);
      for (const username of usernames) {
        const usuarioId = idPorUsername.get(username);
        if (!usuarioId) throw new Error(`Usuario desconocido en palmarés ${anio} "${categoria}": ${username}`);
        await run(`INSERT INTO palmares_usuarios (palmares_id, usuario_id) VALUES (?, ?)`, [id, usuarioId]);
      }
    }
    console.log(`✅ Palmarés ${anio}: ${ganadores.length} ganadores`);
  }
}

async function seed() {
  await initDb();
  const nuevas = await seedUsuarios();

  const idPorUsername = new Map(
    (await all<{ id: number; username: string }>(`SELECT id, username FROM usuarios`)).map((u) => [u.username, u.id])
  );
  for (const edicion of ediciones) await seedEdicion(edicion, idPorUsername);
  await seedVotosTrampa();
  await seedPalmares(idPorUsername);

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
