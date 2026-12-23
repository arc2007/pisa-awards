import sqlite3 from "sqlite3";
import path from "path";
import fs from "fs";

const dataDir = process.env.SQLITE_DIR || path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

/** Vídeos de las nominaciones (no van en git): <SQLITE_DIR>/videos/<año>/<archivo>.mp4 */
export const videosDir = path.join(dataDir, "videos");

/** Sonidos extra para la app (mp3/ogg/wav que se dejan en <SQLITE_DIR>/sonidos). */
export const sonidosDir = path.join(dataDir, "sonidos");

const db = new sqlite3.Database(path.join(dataDir, "premios.db"));

export function run(sql: string, params: unknown[] = []): Promise<{ lastID: number; changes: number }> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row as T | undefined)));
  });
}

export function all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows as T[])));
  });
}

/** La edición en curso es la más reciente que haya en la BD. */
export async function anioActual(): Promise<number | null> {
  return (await get<{ anio: number | null }>(`SELECT MAX(anio) AS anio FROM categorias`))?.anio ?? null;
}

/** Una edición está finalizada cuando ya se ha publicado su palmarés: se ve todo, pero no se vota. */
export async function edicionFinalizada(anio: number | null): Promise<boolean> {
  return !!(await get(`SELECT 1 FROM palmares WHERE anio = ? LIMIT 1`, [anio]));
}

function exec(sql: string): Promise<void> {
  return new Promise((resolve, reject) => db.exec(sql, (err) => (err ? reject(err) : resolve())));
}

export async function initDb(): Promise<void> {
  await crearTablas();
  await migrar();
}

/** Cambios de esquema sobre BDs ya existentes (idempotente). */
async function migrar(): Promise<void> {
  const columnas = await all<{ name: string }>(`PRAGMA table_info(categorias)`);
  if (!columnas.some((c) => c.name === "anio")) {
    // Todo lo que había antes de existir esta columna era la edición 2025.
    await run(`ALTER TABLE categorias ADD COLUMN anio INTEGER NOT NULL DEFAULT 2025`);
  }
  if (!columnas.some((c) => c.name === "votacion_abierta")) {
    await run(`ALTER TABLE categorias ADD COLUMN votacion_abierta INTEGER NOT NULL DEFAULT 1`);
  }
  if (!columnas.some((c) => c.name === "ganador_nominacion_id")) {
    await run(`ALTER TABLE categorias ADD COLUMN ganador_nominacion_id INTEGER REFERENCES nominaciones(id)`);
  }
  if (!columnas.some((c) => c.name === "orden")) {
    // Orden oficial de entrega/votación; lo fija el seed según la posición en seed-data/<año>.ts.
    await run(`ALTER TABLE categorias ADD COLUMN orden INTEGER`);
  }
  if (!columnas.some((c) => c.name === "solo_admin")) {
    await run(`ALTER TABLE categorias ADD COLUMN solo_admin INTEGER NOT NULL DEFAULT 0`);
  }
  await run(`CREATE INDEX IF NOT EXISTS ix_categorias_anio ON categorias(anio)`);
}

function crearTablas(): Promise<void> {
  return exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS usuarios (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      username     TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      rol          TEXT NOT NULL DEFAULT 'interno',
      password     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categorias (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre      TEXT NOT NULL,
      descripcion TEXT,
      es_videos   INTEGER DEFAULT 0,
      anio        INTEGER NOT NULL DEFAULT 2025,
      -- 0 = categoría de historias que se vota en la velada (el admin la abre)
      votacion_abierta INTEGER NOT NULL DEFAULT 1,
      -- Ganador decidido en la gala (desempate a mano o el más votado al desvelar)
      ganador_nominacion_id INTEGER REFERENCES nominaciones(id),
      -- Orden oficial de entrega/votación (posición en seed-data/<año>.ts)
      orden INTEGER,
      -- 1 = solo vota el admin (los demás la ven bloqueada)
      solo_admin INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS nominaciones (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      categoria_id INTEGER NOT NULL REFERENCES categorias(id),
      descripcion  TEXT NOT NULL,
      video_url    TEXT
    );

    CREATE TABLE IF NOT EXISTS nominacion_usuarios (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      nominacion_id INTEGER NOT NULL REFERENCES nominaciones(id),
      usuario_id    INTEGER NOT NULL REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS votos (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      votante_id    INTEGER NOT NULL REFERENCES usuarios(id),
      categoria_id  INTEGER NOT NULL REFERENCES categorias(id),
      nominacion_id INTEGER NOT NULL REFERENCES nominaciones(id)
    );

    CREATE TABLE IF NOT EXISTS sesiones (
      token      TEXT PRIMARY KEY,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      creada_en  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Votos a uno mismo (cuentan, pero se enseñan en la gala)
    CREATE TABLE IF NOT EXISTS autovotos (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id    INTEGER NOT NULL REFERENCES usuarios(id),
      nominacion_id INTEGER NOT NULL REFERENCES nominaciones(id),
      creado_en     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Ganadores históricos (ediciones anteriores a la app o cuyos votos no se conservan)
    CREATE TABLE IF NOT EXISTS palmares (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      anio      INTEGER NOT NULL,
      orden     INTEGER NOT NULL,
      categoria TEXT NOT NULL,
      ganador   TEXT NOT NULL,
      UNIQUE (anio, categoria)
    );

    CREATE TABLE IF NOT EXISTS palmares_usuarios (
      palmares_id INTEGER NOT NULL REFERENCES palmares(id) ON DELETE CASCADE,
      usuario_id  INTEGER NOT NULL REFERENCES usuarios(id),
      PRIMARY KEY (palmares_id, usuario_id)
    );

    -- Chat de cada premio: texto y/o GIF (de Klipy)
    CREATE TABLE IF NOT EXISTS comentarios (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      categoria_id INTEGER NOT NULL REFERENCES categorias(id),
      usuario_id   INTEGER NOT NULL REFERENCES usuarios(id),
      texto        TEXT,
      gif_url      TEXT,
      gif_ancho    INTEGER,
      gif_alto     INTEGER,
      creado_en    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS ix_comentarios_categoria ON comentarios(categoria_id, id);

    CREATE UNIQUE INDEX IF NOT EXISTS ux_nominacion_usuarios ON nominacion_usuarios(nominacion_id, usuario_id);
    CREATE UNIQUE INDEX IF NOT EXISTS ux_votos_votante_categoria ON votos(votante_id, categoria_id);
    CREATE INDEX IF NOT EXISTS ix_nominaciones_categoria ON nominaciones(categoria_id);
    CREATE INDEX IF NOT EXISTS ix_votos_categoria ON votos(categoria_id);
    CREATE INDEX IF NOT EXISTS ix_votos_nominacion ON votos(nominacion_id);
  `);
}
