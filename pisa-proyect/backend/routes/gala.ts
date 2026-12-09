import { Router } from "express";
import { all, anioActual } from "../db";
import { asyncHandler, requireAdmin } from "../middleware/auth";
import type { Autovoto } from "../types";

const router = Router();

/**
 * GET /api/gala/autovotos  (solo admin)
 * Quién se ha votado a sí mismo este año, y cuántas veces.
 */
router.get(
  "/autovotos",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.json(
      await all<Autovoto>(
        `SELECT u.username, u.display_name, c.nombre AS categoria, n.descripcion AS nominacion,
                COUNT(*) AS veces, MAX(a.creado_en) AS ultimo
         FROM autovotos a
         JOIN usuarios u     ON u.id = a.usuario_id
         JOIN nominaciones n ON n.id = a.nominacion_id
         JOIN categorias c   ON c.id = n.categoria_id
         WHERE c.anio = ?
         GROUP BY a.usuario_id, a.nominacion_id
         ORDER BY veces DESC, ultimo`,
        [await anioActual()]
      )
    );
  })
);

export default router;
