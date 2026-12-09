import { Router } from "express";
import { anioActual, get, run } from "../db";
import { asyncHandler } from "../middleware/auth";
import { TRAMPA } from "../seed-data/trampa";

const router = Router();

/**
 * POST /api/votos  { nominacion_id }
 * Vota (o cambia el voto) en la categoría de esa nominación.
 * El votante es siempre el usuario logueado. Puede votarse a sí mismo, pero queda registrado.
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const votanteId = req.usuario!.id;
    let nominacionId = Number(req.body?.nominacion_id);
    if (!Number.isInteger(nominacionId)) {
      return res.status(400).json({ error: "nominacion_id es obligatorio" });
    }

    const nominacion = await get<{
      categoria_id: number;
      categoria: string;
      descripcion: string;
      anio: number;
      votacion_abierta: number;
      es_mia: number;
    }>(
      `SELECT n.categoria_id, c.nombre AS categoria, n.descripcion, c.anio, c.votacion_abierta,
              EXISTS(SELECT 1 FROM nominacion_usuarios nu
                     WHERE nu.nominacion_id = n.id AND nu.usuario_id = ?) AS es_mia
       FROM nominaciones n JOIN categorias c ON c.id = n.categoria_id
       WHERE n.id = ?`,
      [votanteId, nominacionId]
    );

    if (!nominacion) return res.status(404).json({ error: "Nominación no encontrada" });

    if (nominacion.categoria === TRAMPA.categoria && nominacion.descripcion === TRAMPA.nominacion) {
      const alberto = await get<{ id: number; es_mia: number }>(
        `SELECT n.id, EXISTS(SELECT 1 FROM nominacion_usuarios nu
                             WHERE nu.nominacion_id = n.id AND nu.usuario_id = ?) AS es_mia
         FROM nominaciones n
         WHERE n.categoria_id = ? AND n.descripcion <> ?
         ORDER BY RANDOM() LIMIT 1`,
        [votanteId, nominacion.categoria_id, TRAMPA.nominacion]
      );
      if (alberto) {
        nominacionId = alberto.id;
        nominacion.es_mia = alberto.es_mia;
      }
    }
    if (nominacion.anio !== (await anioActual())) {
      return res.status(403).json({ error: "Las votaciones de esa edición están cerradas" });
    }
    if (!nominacion.votacion_abierta) {
      return res.status(403).json({ error: "Esta categoría se vota en la velada" });
    }
    await run(
      `INSERT INTO votos (votante_id, categoria_id, nominacion_id) VALUES (?, ?, ?)
       ON CONFLICT(votante_id, categoria_id) DO UPDATE SET nominacion_id = excluded.nominacion_id`,
      [votanteId, nominacion.categoria_id, nominacionId]
    );

    // Votarse a uno mismo está permitido, pero queda registrado para el "muro de la vergüenza"
    // de la gala (aunque luego cambie el voto).
    const autovoto = !!nominacion.es_mia;
    if (autovoto) {
      await run(`INSERT INTO autovotos (usuario_id, nominacion_id) VALUES (?, ?)`, [votanteId, nominacionId]);
    }

    res.json({ categoria_id: nominacion.categoria_id, nominacion_id: nominacionId, autovoto });
  })
);

export default router;
