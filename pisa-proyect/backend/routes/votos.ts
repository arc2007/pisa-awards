import { Router } from "express";
import { anioActual, get, run } from "../db";
import { asyncHandler } from "../middleware/auth";

const router = Router();

/**
 * POST /api/votos  { nominacion_id }
 * Vota (o cambia el voto) en la categoría de esa nominación.
 * El votante es siempre el usuario logueado y no puede votarse a sí mismo.
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const votanteId = req.usuario!.id;
    const nominacionId = Number(req.body?.nominacion_id);
    if (!Number.isInteger(nominacionId)) {
      return res.status(400).json({ error: "nominacion_id es obligatorio" });
    }

    const nominacion = await get<{ categoria_id: number; anio: number; es_mia: number }>(
      `SELECT n.categoria_id, c.anio,
              EXISTS(SELECT 1 FROM nominacion_usuarios nu
                     WHERE nu.nominacion_id = n.id AND nu.usuario_id = ?) AS es_mia
       FROM nominaciones n JOIN categorias c ON c.id = n.categoria_id
       WHERE n.id = ?`,
      [votanteId, nominacionId]
    );

    if (!nominacion) return res.status(404).json({ error: "Nominación no encontrada" });
    if (nominacion.anio !== (await anioActual())) {
      return res.status(403).json({ error: "Las votaciones de esa edición están cerradas" });
    }
    if (nominacion.es_mia) return res.status(403).json({ error: "No puedes votarte a ti mismo" });

    await run(
      `INSERT INTO votos (votante_id, categoria_id, nominacion_id) VALUES (?, ?, ?)
       ON CONFLICT(votante_id, categoria_id) DO UPDATE SET nominacion_id = excluded.nominacion_id`,
      [votanteId, nominacion.categoria_id, nominacionId]
    );

    res.json({ categoria_id: nominacion.categoria_id, nominacion_id: nominacionId });
  })
);

export default router;
