import express, { type ErrorRequestHandler } from "express";
import path from "path";
import { initDb } from "./db";
import { requireAuth } from "./middleware/auth";
import { migrarPasswordsPlanas } from "./passwords";
import authRoutes from "./routes/auth";
import categoriasRoutes from "./routes/categorias";
import votosRoutes from "./routes/votos";

const PORT = Number(process.env.PORT) || 8080;
const publicDir = path.join(__dirname, "public"); // el Dockerfile copia aquí el build de Angular

const app = express();
app.set("trust proxy", 1);
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/categorias", requireAuth, categoriasRoutes);
app.use("/api/votos", requireAuth, votosRoutes);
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
