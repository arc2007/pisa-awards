import { Router } from "express";
import { all, anioActual, edicionFinalizada, get, run } from "../db";
import { asyncHandler, requireAdmin } from "../middleware/auth";
import type { CategoriaEstado, Nominacion, Resultado } from "../types";

const router = Router();

interface FilaNominacion {
  categoria_id: number;
  nominacion_id: number;
  descripcion: string;
  video_url: string | null;
  usuario_id: number | null;
  username: string;
  display_name: string;
  rol: Nominacion["usuarios"][number]["rol"];
}

/**
 * GET /api/categorias[?anio=2025]
 * Categorías de una edición (por defecto la actual) con sus nominaciones
 * y el voto del usuario logueado.
 * Si es admin, además incluye `resultados` (votos por nominación).
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const usuario = req.usuario!;
    const esAdmin = usuario.rol === "admin";
    const anio = req.query.anio ? Number(req.query.anio) : await anioActual();
    if (anio !== null && !Number.isInteger(anio)) return res.status(400).json({ error: "anio inválido" });

    const [finalizada, categorias, filas, misVotos, conteos] = await Promise.all([
      edicionFinalizada(anio),
      all<{
        id: number;
        anio: number;
        nombre: string;
        descripcion: string | null;
        es_videos: number;
        votacion_abierta: number;
        solo_admin: number;
        ganador_nominacion_id: number | null;
      }>(
        `SELECT id, anio, nombre, descripcion, es_videos, votacion_abierta, solo_admin, ganador_nominacion_id
         FROM categorias WHERE anio = ? ORDER BY orden IS NULL, orden, id`,
        [anio]
      ),
      all<FilaNominacion>(
        `SELECT n.categoria_id, n.id AS nominacion_id, n.descripcion, n.video_url,
                u.id AS usuario_id, u.username, u.display_name, u.rol
         FROM nominaciones n
         JOIN categorias c                ON c.id = n.categoria_id AND c.anio = ?
         LEFT JOIN nominacion_usuarios nu ON nu.nominacion_id = n.id
         LEFT JOIN usuarios u             ON u.id = nu.usuario_id
         ORDER BY n.id, u.display_name`,
        [anio]
      ),
      all<{ categoria_id: number; nominacion_id: number }>(
        `SELECT categoria_id, nominacion_id FROM votos WHERE votante_id = ?`,
        [usuario.id]
      ),
      esAdmin
        ? all<{ nominacion_id: number; votos: number }>(
            `SELECT nominacion_id, COUNT(*) AS votos FROM votos GROUP BY nominacion_id`
          )
        : Promise.resolve([]),
    ]);

    // Agrupa filas (nominación x usuario) en nominaciones por categoría.
    const nominacionesPorCategoria = new Map<number, Map<number, Nominacion>>();
    for (const f of filas) {
      const deCategoria = nominacionesPorCategoria.get(f.categoria_id) ?? new Map();
      nominacionesPorCategoria.set(f.categoria_id, deCategoria);

      let nom = deCategoria.get(f.nominacion_id);
      if (!nom) {
        nom = { id: f.nominacion_id, descripcion: f.descripcion, video_url: f.video_url, usuarios: [] };
        deCategoria.set(f.nominacion_id, nom);
      }
      if (f.usuario_id) {
        nom.usuarios.push({ id: f.usuario_id, username: f.username, display_name: f.display_name, rol: f.rol });
      }
    }

    const miVoto = new Map(misVotos.map((v) => [v.categoria_id, v.nominacion_id]));
    const votosPorNominacion = new Map(conteos.map((c) => [c.nominacion_id, c.votos]));

    const resultado: CategoriaEstado[] = categorias.map((c) => {
      const nominados = [...(nominacionesPorCategoria.get(c.id)?.values() ?? [])];
      const votacionAbierta = !!c.votacion_abierta;
      const { ganador_nominacion_id, ...datos } = c;
      const estado: CategoriaEstado = {
        ...datos,
        es_videos: !!c.es_videos,
        votacion_abierta: votacionAbierta,
        solo_admin: !!c.solo_admin,
        finalizada,
        // Las historias no se enseñan hasta que se abren en la velada (el admin sí las ve).
        nominados: votacionAbierta || finalizada || esAdmin ? nominados : [],
        haVotado: miVoto.has(c.id),
        miVotoNominacionId: miVoto.get(c.id) ?? null,
      };

      if (esAdmin) {
        estado.resultados = nominados
          .map((n): Resultado => ({ id: n.id, descripcion: n.descripcion, votos: votosPorNominacion.get(n.id) ?? 0 }))
          .sort((a, b) => b.votos - a.votos || a.id - b.id);
        estado.ganador_nominacion_id = ganador_nominacion_id;
      }
      return estado;
    });

    res.json(resultado);
  })
);

/** PATCH /api/categorias/:id  { votacion_abierta: boolean }  (solo admin, para la velada) */
router.patch(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const abierta = req.body?.votacion_abierta;
    if (typeof abierta !== "boolean") return res.status(400).json({ error: "votacion_abierta debe ser true o false" });

    const { changes } = await run(`UPDATE categorias SET votacion_abierta = ? WHERE id = ?`, [
      abierta ? 1 : 0,
      Number(req.params.id),
    ]);
    if (!changes) return res.status(404).json({ error: "Categoría no encontrada" });

    res.json({ id: Number(req.params.id), votacion_abierta: abierta });
  })
);

/**
 * PUT /api/categorias/:id/ganador  { nominacion_id: number | null }  (solo admin)
 * Guarda el ganador decidido en la gala (p. ej. tras desempatar votando en persona).
 */
router.put(
  "/:id/ganador",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const categoriaId = Number(req.params.id);
    const nominacionId = req.body?.nominacion_id;
    if (nominacionId !== null && !Number.isInteger(nominacionId)) {
      return res.status(400).json({ error: "nominacion_id debe ser un número o null" });
    }
    if (nominacionId !== null) {
      const nom = await get(`SELECT 1 FROM nominaciones WHERE id = ? AND categoria_id = ?`, [nominacionId, categoriaId]);
      if (!nom) return res.status(400).json({ error: "Esa nominación no es de esta categoría" });
    }
    const { changes } = await run(`UPDATE categorias SET ganador_nominacion_id = ? WHERE id = ?`, [
      nominacionId,
      categoriaId,
    ]);
    if (!changes) return res.status(404).json({ error: "Categoría no encontrada" });
    res.json({ id: categoriaId, ganador_nominacion_id: nominacionId });
  })
);

export default router;
