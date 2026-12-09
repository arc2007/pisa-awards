import { Router } from "express";
import { randomBytes } from "crypto";
import { get, run } from "../db";
import { COOKIE_SESION, DIAS_SESION, asyncHandler, requireAuth, tokenDe } from "../middleware/auth";
import { verifyPassword } from "../passwords";
import type { Usuario } from "../types";

const router = Router();

/** POST /api/auth/login  { username, password } -> { token, usuario } */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
      return res.status(400).json({ error: "username y password son obligatorios" });
    }

    const row = await get<Usuario & { password: string }>(
      `SELECT id, username, display_name, rol, password FROM usuarios WHERE username = ?`,
      [username.trim().toLowerCase()]
    );

    if (!row || !(await verifyPassword(password, row.password))) {
      return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
    }

    const { password: _, ...usuario } = row;
    const token = randomBytes(32).toString("hex");
    await run(`INSERT INTO sesiones (token, usuario_id) VALUES (?, ?)`, [token, usuario.id]);

    res.cookie(COOKIE_SESION, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api",
      maxAge: DIAS_SESION * 24 * 60 * 60 * 1000,
    });
    res.json({ token, usuario });
  })
);

/** POST /api/auth/logout -> cierra la sesión actual */
router.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    await run(`DELETE FROM sesiones WHERE token = ?`, [tokenDe(req)]);
    res.clearCookie(COOKIE_SESION, { path: "/api" });
    res.status(204).end();
  })
);

export default router;
