import { Router } from "express";
import { all } from "../db";
import { asyncHandler } from "../middleware/auth";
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
 * GET /api/categorias
 * Categorías con sus nominaciones y el voto del usuario logueado.
 * Si es admin, además incluye `resultados` (votos por nominación).
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const usuario = req.usuario!;
    const esAdmin = usuario.rol === "admin";

    const [categorias, filas, misVotos, conteos] = await Promise.all([
      all<{ id: number; nombre: string; descripcion: string | null; es_videos: number }>(
        `SELECT id, nombre, descripcion, es_videos FROM categorias ORDER BY id`
      ),
      all<FilaNominacion>(
        `SELECT n.categoria_id, n.id AS nominacion_id, n.descripcion, n.video_url,
                u.id AS usuario_id, u.username, u.display_name, u.rol
         FROM nominaciones n
         LEFT JOIN nominacion_usuarios nu ON nu.nominacion_id = n.id
         LEFT JOIN usuarios u             ON u.id = nu.usuario_id
         ORDER BY n.id, u.display_name`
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
      const estado: CategoriaEstado = {
        ...c,
        es_videos: !!c.es_videos,
        nominados,
        haVotado: miVoto.has(c.id),
        miVotoNominacionId: miVoto.get(c.id) ?? null,
      };

      if (esAdmin) {
        estado.resultados = nominados
          .map((n): Resultado => ({ id: n.id, descripcion: n.descripcion, votos: votosPorNominacion.get(n.id) ?? 0 }))
          .sort((a, b) => b.votos - a.votos || a.id - b.id);
      }
      return estado;
    });

    res.json(resultado);
  })
);

export default router;
