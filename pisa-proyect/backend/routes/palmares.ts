import { Router } from "express";
import { all } from "../db";
import { asyncHandler } from "../middleware/auth";
import type { EdicionPalmares, RankingNominaciones, Usuario } from "../types";

const router = Router();

/**
 * GET /api/palmares
 * Ganadores de todas las ediciones, de la más reciente a la más antigua.
 */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const filas = await all<{
      id: number;
      anio: number;
      categoria: string;
      ganador: string;
      usuario_id: number | null;
      username: string;
      display_name: string;
      rol: Usuario["rol"];
    }>(
      `SELECT p.id, p.anio, p.categoria, p.ganador,
              u.id AS usuario_id, u.username, u.display_name, u.rol
       FROM palmares p
       LEFT JOIN palmares_usuarios pu ON pu.palmares_id = p.id
       LEFT JOIN usuarios u           ON u.id = pu.usuario_id
       ORDER BY p.anio DESC, p.orden, u.display_name`
    );

    const ediciones: EdicionPalmares[] = [];
    for (const f of filas) {
      let edicion = ediciones.at(-1);
      if (edicion?.anio !== f.anio) {
        edicion = { anio: f.anio, premios: [] };
        ediciones.push(edicion);
      }
      let premio = edicion.premios.at(-1);
      if (premio?.id !== f.id) {
        premio = { id: f.id, categoria: f.categoria, ganador: f.ganador, usuarios: [] };
        edicion.premios.push(premio);
      }
      if (f.usuario_id) {
        premio.usuarios.push({ id: f.usuario_id, username: f.username, display_name: f.display_name, rol: f.rol });
      }
    }

    res.json(ediciones);
  })
);

/**
 * GET /api/palmares/nominaciones
 * Ranking histórico de nominaciones: cada premio cuenta una vez por persona y año, aunque tenga
 * varias historias nominadas. Fuera quedan pisarranas de reparto (va aparte, como en los trofeos)
 * y los premios que solo vota el admin (ahí está nominado todo el mundo).
 * Solo ediciones con palmarés publicado, para no destripar las historias de la velada.
 */
router.get(
  "/nominaciones",
  asyncHandler(async (_req, res) => {
    const filas = await all<Usuario & { anio: number; n: number }>(
      `SELECT u.id, u.username, u.display_name, u.rol, c.anio, COUNT(DISTINCT c.id) AS n
       FROM nominacion_usuarios nu
       JOIN nominaciones n ON n.id = nu.nominacion_id
       JOIN categorias c   ON c.id = n.categoria_id
       JOIN usuarios u     ON u.id = nu.usuario_id
       WHERE c.solo_admin = 0 AND c.nombre <> 'Mejor pisarranas de reparto'
         AND c.anio IN (SELECT anio FROM palmares)
       GROUP BY u.id, c.anio
       ORDER BY c.anio`
    );

    const porUsuario = new Map<number, RankingNominaciones>();
    for (const { anio, n, ...usuario } of filas) {
      const fila = porUsuario.get(usuario.id) ?? { ...usuario, total: 0, porAnio: [] };
      fila.total += n;
      fila.porAnio.push({ anio, n });
      porUsuario.set(usuario.id, fila);
    }
    res.json([...porUsuario.values()].sort((a, b) => b.total - a.total || a.display_name.localeCompare(b.display_name)));
  })
);

export default router;
