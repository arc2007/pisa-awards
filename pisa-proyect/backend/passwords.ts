import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { all, run } from "./db";

const PREFIX = "scrypt$";
const KEY_LEN = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LEN, (err, key) => (err ? reject(err) : resolve(key)))
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${PREFIX}${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith(PREFIX)) return false;
  const [saltHex, keyHex] = stored.slice(PREFIX.length).split("$");
  const expected = Buffer.from(keyHex, "hex");
  const actual = await derive(password, Buffer.from(saltHex, "hex"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Contraseña aleatoria fácil de dictar (sin caracteres ambiguos). */
export function generarPassword(longitud = 10): string {
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(longitud), (b) => alfabeto[b % alfabeto.length]).join("");
}

/**
 * Hashea las contraseñas que aún estén en texto plano (BDs antiguas).
 * Así los usuarios pueden seguir entrando con la misma contraseña.
 */
export async function migrarPasswordsPlanas(): Promise<void> {
  const planas = await all<{ id: number; password: string }>(
    `SELECT id, password FROM usuarios WHERE password NOT LIKE '${PREFIX}%'`
  );
  for (const u of planas) {
    await run(`UPDATE usuarios SET password = ? WHERE id = ?`, [await hashPassword(u.password), u.id]);
  }
  if (planas.length) console.log(`🔐 ${planas.length} contraseñas migradas a hash`);
}
