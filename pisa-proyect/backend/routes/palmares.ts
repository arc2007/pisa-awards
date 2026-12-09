import { Router } from "express";
import { all } from "../db";
import { asyncHandler } from "../middleware/auth";
import type { EdicionPalmares, Usuario } from "../types";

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

export default router;
