import express, { type ErrorRequestHandler } from "express";
import fs from "fs";
import path from "path";
import { initDb, sonidosDir, videosDir } from "./db";
import { requireAuth } from "./middleware/auth";
import { migrarPasswordsPlanas } from "./passwords";
import authRoutes from "./routes/auth";
import categoriasRoutes from "./routes/categorias";
import comentariosRoutes from "./routes/comentarios";
import galaRoutes from "./routes/gala";
import gifsRoutes from "./routes/gifs";
import palmaresRoutes from "./routes/palmares";
import usuariosRoutes from "./routes/usuarios";
import votosRoutes from "./routes/votos";

const PORT = Number(process.env.PORT) || 8080;
const publicDir = path.join(__dirname, "public"); // el Dockerfile copia aquí el build de Angular

/** Ficheros privados (vídeos, sonidos): solo con sesión y sin caché compartida. */
const estaticoPrivado = (dir: string) =>
  express.static(dir, {
    cacheControl: false,
    setHeaders: (res) => res.setHeader("Cache-Control", "private, max-age=604800"),
  });

const app = express();
app.set("trust proxy", 1);
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/categorias", requireAuth, categoriasRoutes);
app.use("/api/votos", requireAuth, votosRoutes);
app.use("/api/palmares", requireAuth, palmaresRoutes);
app.use("/api/usuarios", requireAuth, usuariosRoutes);
app.use("/api/gala", requireAuth, galaRoutes);
app.use("/api/comentarios", requireAuth, comentariosRoutes);
app.use("/api/gifs", requireAuth, gifsRoutes);
app.use("/api/videos", requireAuth, estaticoPrivado(videosDir));

// GET /api/sonidos -> lista de sonidos subidos; /api/sonidos/<archivo> -> el audio
app.get("/api/sonidos", requireAuth, (_req, res) => {
  const archivos = fs.existsSync(sonidosDir) ? fs.readdirSync(sonidosDir) : [];
  res.json(archivos.filter((f) => /\.(mp3|ogg|wav|m4a)$/i.test(f)));
});
app.use("/api/sonidos", requireAuth, estaticoPrivado(sonidosDir));

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

app.use(express.static(publicDir));
app.get("*", (_req, res) => res.sendFile(path.join(publicDir, "index.html")));

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
};
app.use(errorHandler);

async function main() {
  await initDb();
  await migrarPasswordsPlanas();
  app.listen(PORT, "0.0.0.0", () => console.log(`✅ Backend escuchando en el puerto ${PORT}`));
}

main().catch((err) => {
  console.error("❌ No se pudo arrancar el servidor:", err);
  process.exit(1);
});
