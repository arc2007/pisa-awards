import { Router } from "express";
import { all, anioActual, edicionFinalizada, get, run } from "../db";
import { asyncHandler } from "../middleware/auth";
import type { Comentario } from "../types";

const router = Router();

const MAX_TEXTO = 500;
/** Al abrir el chat solo se traen los últimos; luego llegan los nuevos con `?desde=`. */
const MAX_HISTORIAL = 200;
/** Solo se aceptan GIFs servidos por Klipy (no URLs cualquiera). */
const GIF_PERMITIDO = /^https:\/\/static\.klipy\.com\//;

interface Fila {
  id: number;
  categoria_id: number;
  texto: string | null;
  gif_url: string | null;
  gif_ancho: number | null;
  gif_alto: number | null;
  creado_en: string;
  usuario_id: number;
  username: string;
  display_name: string;
}

const SELECT = `
  SELECT c.id, c.categoria_id, c.texto, c.gif_url, c.gif_ancho, c.gif_alto, c.creado_en,
         u.id AS usuario_id, u.username, u.display_name
  FROM comentarios c JOIN usuarios u ON u.id = c.usuario_id`;

const aComentario = ({ usuario_id, username, display_name, ...c }: Fila): Comentario => ({
  ...c,
  usuario: { id: usuario_id, username, display_name },
});

/** Las historias cerradas no se pueden ver ni comentar hasta la velada (salvo el admin). */
async function categoriaVisible(categoriaId: number, esAdmin: boolean): Promise<boolean> {
  const cat = await get<{ anio: number; votacion_abierta: number }>(`SELECT anio, votacion_abierta FROM categorias WHERE id = ?`, [
    categoriaId,
  ]);
  return !!cat && (esAdmin || !!cat.votacion_abierta || (await edicionFinalizada(cat.anio)));
}

/** GET /api/comentarios/conteos -> { [categoria_id]: número de comentarios } del año actual */
router.get(
  "/conteos",
  asyncHandler(async (_req, res) => {
    const filas = await all<{ categoria_id: number; n: number }>(
      `SELECT c.categoria_id, COUNT(*) AS n
       FROM comentarios c JOIN categorias cat ON cat.id = c.categoria_id
       WHERE cat.anio = ? GROUP BY c.categoria_id`,
      [await anioActual()]
    );
    res.json(Object.fromEntries(filas.map((f) => [f.categoria_id, f.n])));
  })
);

/**
 * GET /api/comentarios?categoria_id=X[&desde=ID]
 * Sin `desde`: los últimos mensajes. Con `desde`: solo los posteriores a ese id (polling).
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const categoriaId = Number(req.query.categoria_id);
    const desde = req.query.desde ? Number(req.query.desde) : null;
    if (!Number.isInteger(categoriaId)) return res.status(400).json({ error: "categoria_id inválido" });
    if (desde !== null && !Number.isInteger(desde)) return res.status(400).json({ error: "desde inválido" });
    if (!(await categoriaVisible(categoriaId, req.usuario!.rol === "admin"))) {
      return res.status(404).json({ error: "Categoría no disponible" });
    }

    const filas =
      desde !== null
        ? await all<Fila>(`${SELECT} WHERE c.categoria_id = ? AND c.id > ? ORDER BY c.id`, [categoriaId, desde])
        : (
            await all<Fila>(`${SELECT} WHERE c.categoria_id = ? ORDER BY c.id DESC LIMIT ?`, [
              categoriaId,
              MAX_HISTORIAL,
            ])
          ).reverse();
    res.json(filas.map(aComentario));
  })
);

/** POST /api/comentarios  { categoria_id, texto?, gif?: { url, ancho, alto } } */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const usuario = req.usuario!;
    const categoriaId = Number(req.body?.categoria_id);
    const texto = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";
    const gif = req.body?.gif;

    if (!Number.isInteger(categoriaId)) return res.status(400).json({ error: "categoria_id inválido" });
    if (texto.length > MAX_TEXTO) return res.status(400).json({ error: `Máximo ${MAX_TEXTO} caracteres` });
    if (gif && (typeof gif.url !== "string" || !GIF_PERMITIDO.test(gif.url))) {
      return res.status(400).json({ error: "GIF no válido" });
    }
    if (!texto && !gif) return res.status(400).json({ error: "El mensaje está vacío" });
    if (!(await categoriaVisible(categoriaId, usuario.rol === "admin"))) {
      return res.status(404).json({ error: "Categoría no disponible" });
    }

    const dimension = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 ? v : null);
    const { lastID } = await run(
      `INSERT INTO comentarios (categoria_id, usuario_id, texto, gif_url, gif_ancho, gif_alto) VALUES (?, ?, ?, ?, ?, ?)`,
      [categoriaId, usuario.id, texto || null, gif?.url ?? null, dimension(gif?.ancho), dimension(gif?.alto)]
    );
    const fila = await get<Fila>(`${SELECT} WHERE c.id = ?`, [lastID]);
    res.status(201).json(aComentario(fila!));
  })
);

/** DELETE /api/comentarios/:id  (el autor o el admin) */
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const usuario = req.usuario!;
    const id = Number(req.params.id);
    const comentario = await get<{ usuario_id: number }>(`SELECT usuario_id FROM comentarios WHERE id = ?`, [id]);
    if (!comentario) return res.status(404).json({ error: "Comentario no encontrado" });
    if (comentario.usuario_id !== usuario.id && usuario.rol !== "admin") {
      return res.status(403).json({ error: "Solo puedes borrar tus comentarios" });
    }
    await run(`DELETE FROM comentarios WHERE id = ?`, [id]);
    res.status(204).end();
  })
);

export default router;
