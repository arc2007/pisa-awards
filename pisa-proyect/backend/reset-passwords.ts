/**
 * Genera contraseñas nuevas, las guarda hasheadas y cierra las sesiones abiertas.
 *
 *   npm run reset-passwords              -> todos los usuarios
 *   npm run reset-passwords -- rey botas -> solo esos
 *
 * Las contraseñas nuevas solo se muestran por consola: apúntalas y repártelas.
 */
import { all, initDb, run } from "./db";
import { generarPassword, hashPassword } from "./passwords";

async function main() {
  await initDb();
  const soloEstos = process.argv.slice(2);

  const usuarios = await all<{ id: number; username: string }>(`SELECT id, username FROM usuarios ORDER BY id`);
  const objetivo = soloEstos.length ? usuarios.filter((u) => soloEstos.includes(u.username)) : usuarios;

  const desconocidos = soloEstos.filter((name) => !usuarios.some((u) => u.username === name));
  if (desconocidos.length) throw new Error(`Usuarios que no existen: ${desconocidos.join(", ")}`);

  const nuevas: { username: string; password: string }[] = [];
  for (const u of objetivo) {
    const password = generarPassword();
    await run(`UPDATE usuarios SET password = ? WHERE id = ?`, [await hashPassword(password), u.id]);
    await run(`DELETE FROM sesiones WHERE usuario_id = ?`, [u.id]);
    nuevas.push({ username: u.username, password });
  }

  console.table(nuevas);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error("❌", err.message ?? err);
    process.exit(1);
  }
);
