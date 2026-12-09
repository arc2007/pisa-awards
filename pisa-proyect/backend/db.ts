import sqlite3 from "sqlite3";
import path from "path";
import fs from "fs";

const dataDir = process.env.SQLITE_DIR || path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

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
      anio        INTEGER NOT NULL DEFAULT 2025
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

    CREATE UNIQUE INDEX IF NOT EXISTS ux_nominacion_usuarios ON nominacion_usuarios(nominacion_id, usuario_id);
    CREATE UNIQUE INDEX IF NOT EXISTS ux_votos_votante_categoria ON votos(votante_id, categoria_id);
    CREATE INDEX IF NOT EXISTS ix_nominaciones_categoria ON nominaciones(categoria_id);
    CREATE INDEX IF NOT EXISTS ix_votos_categoria ON votos(categoria_id);
    CREATE INDEX IF NOT EXISTS ix_votos_nominacion ON votos(nominacion_id);
  `);
}
