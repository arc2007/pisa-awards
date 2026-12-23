import { Router } from "express";
import { all, anioActual, edicionFinalizada, get, run } from "../db";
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
      solo_admin: number;
      es_mia: number;
    }>(
      `SELECT n.categoria_id, c.nombre AS categoria, n.descripcion, c.anio, c.votacion_abierta, c.solo_admin,
              EXISTS(SELECT 1 FROM nominacion_usuarios nu
                     WHERE nu.nominacion_id = n.id AND nu.usuario_id = ?) AS es_mia
       FROM nominaciones n JOIN categorias c ON c.id = n.categoria_id
       WHERE n.id = ?`,
      [votanteId, nominacionId]
    );

    if (!nominacion) return res.status(404).json({ error: "Nominación no encontrada" });
    if (nominacion.solo_admin && req.usuario!.rol !== "admin") {
      return res.status(403).json({ error: "Este premio solo lo vota el admin" });
    }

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
    if (nominacion.anio !== (await anioActual()) || (await edicionFinalizada(nominacion.anio))) {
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

/**
 * GET /api/votos/escrutinio
 * Cuánta gente ha votado ya todas las categorías abiertas de la edición actual
 * (solo cuentan las ranas, no los pisarranas de reparto). No dice quién ni qué.
 */
router.get(
  "/escrutinio",
  asyncHandler(async (_req, res) => {
    const anio = await anioActual();
    const abiertas = await get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM categorias WHERE anio = ? AND votacion_abierta = 1 AND solo_admin = 0`,
      [anio]
    );
    const categorias = abiertas?.n ?? 0;
    const completos = await all<{ votante_id: number }>(
      `SELECT v.votante_id
       FROM votos v
       JOIN categorias c ON c.id = v.categoria_id
       JOIN usuarios u   ON u.id = v.votante_id
       WHERE c.anio = ? AND c.votacion_abierta = 1 AND c.solo_admin = 0 AND u.rol <> 'externo'
       GROUP BY v.votante_id
       HAVING COUNT(*) >= ?`,
      [anio, categorias]
    );
    const total = (await get<{ n: number }>(`SELECT COUNT(*) AS n FROM usuarios WHERE rol <> 'externo'`))!.n;
    res.json({ completos: categorias ? completos.length : 0, total });
  })
);

export default router;
