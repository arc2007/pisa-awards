import { Router } from "express";
import { asyncHandler } from "../middleware/auth";
import type { Gif } from "../types";

/**
 * Búsqueda de GIFs en Klipy. La clave va en el secreto KLIPY_API_KEY (nunca en el código:
 * el repo es público) y el navegador nunca la ve.
 *
 * La clave de test permite 100 llamadas por HORA, así que cada búsqueda se guarda en
 * memoria un rato: si dos personas buscan "bruh", Klipy solo se llama una vez.
 */
const router = Router();

const KLIPY = "https://api.klipy.com/api/v1";
const POR_PAGINA = 24;
const CACHE_MS = 60 * 60 * 1000;
const CACHE_MAX = 300;
/** Si Klipy dice que se ha acabado el cupo, no se le vuelve a llamar en este rato. */
const PAUSA_AGOTADO_MS = 5 * 60 * 1000;

const cache = new Map<string, { gifs: Gif[]; hasta: number }>();
let agotadoHasta = 0;

interface Formato {
  url: string;
  width: number;
  height: number;
}
type Tamano = Partial<Record<"gif" | "webp" | "jpg" | "mp4" | "webm", Formato>>;
interface ItemKlipy {
  id: number | string;
  title?: string;
  type?: string;
  file?: Partial<Record<"hd" | "md" | "sm" | "xs", Tamano>>;
}

/** Se queda con un GIF/WebP pequeño para la miniatura y uno mediano para el chat. */
function aGif(item: ItemKlipy): Gif | null {
  const f = item.file;
  if (!f) return null; // p. ej. anuncios: no traen `file`
  const preview = f.sm?.webp ?? f.sm?.gif ?? f.xs?.gif;
  const grande = f.hd?.webp ?? f.md?.gif ?? f.hd?.gif ?? preview;
  if (!preview || !grande) return null;
  return {
    id: String(item.id),
    titulo: item.title ?? "",
    preview: preview.url,
    url: grande.url,
    ancho: grande.width,
    alto: grande.height,
  };
}

/** GET /api/gifs?q=texto  (sin q: los populares) */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const clave = process.env.KLIPY_API_KEY;
    if (!clave) return res.status(503).json({ error: "Los GIFs no están configurados" });

    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase().slice(0, 50) : "";
    const cacheKey = q || "__populares__";
    const enCache = cache.get(cacheKey);
    if (enCache && enCache.hasta > Date.now()) return res.json(enCache.gifs);

    if (agotadoHasta > Date.now()) {
      return res.status(429).json({ error: "GIFs agotados por ahora, prueba en un rato" });
    }

    const params = new URLSearchParams({
      page: "1",
      per_page: String(POR_PAGINA),
      customer_id: String(req.usuario!.id),
      locale: "es",
      ...(q ? { q } : {}),
    });
    const url = `${KLIPY}/${clave}/gifs/${q ? "search" : "trending"}?${params}`;

    const respuesta = await fetch(url, { signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (respuesta?.status === 429) {
      agotadoHasta = Date.now() + PAUSA_AGOTADO_MS;
      return res.status(429).json({ error: "GIFs agotados por ahora, prueba en un rato" });
    }
    if (!respuesta?.ok) return res.status(502).json({ error: "No se pudieron cargar los GIFs" });

    const cuerpo = (await respuesta.json()) as { data?: { data?: ItemKlipy[] } };
    const gifs = (cuerpo.data?.data ?? []).map(aGif).filter((g): g is Gif => !!g);

    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(cacheKey, { gifs, hasta: Date.now() + CACHE_MS });
    res.json(gifs);
  })
);

export default router;
