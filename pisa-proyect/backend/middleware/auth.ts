import type { NextFunction, Request, RequestHandler, Response } from "express";
import { get } from "../db";
import type { Usuario } from "../types";

/** Días que dura una sesión antes de tener que volver a hacer login. */
export const DIAS_SESION = 30;

/**
 * El token también va en una cookie HttpOnly para que el navegador pueda
 * pedir los vídeos (<video src> no permite poner cabeceras).
 */
export const COOKIE_SESION = "sesion";

/** Envuelve un handler async para que sus errores lleguen al error handler de Express. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/** Token de `Authorization: Bearer <token>` o, si no viene, de la cookie de sesión. */
export function tokenDe(req: Request): string | null {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo === "Bearer" && token) return token;

  const cookie = (req.headers.cookie ?? "")
    .split(";")
    .map((c) => c.trim().split("="))
    .find(([nombre]) => nombre === COOKIE_SESION);
  return cookie?.[1] || null;
}

/** Solo para admins; va después de `requireAuth`. */
export const requireAdmin: RequestHandler = (req, res, next) => {
  if (req.usuario?.rol !== "admin") return res.status(403).json({ error: "Solo para admin" });
  next();
};

/** Exige `Authorization: Bearer <token>` válido y deja el usuario en `req.usuario`. */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = tokenDe(req);
  const usuario =
    token &&
    (await get<Usuario>(
      `SELECT u.id, u.username, u.display_name, u.rol
       FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token = ? AND s.creada_en > datetime('now', ?)`,
      [token, `-${DIAS_SESION} days`]
    ));

  if (!usuario) return res.status(401).json({ error: "Sesión no válida, vuelve a entrar" });

  req.usuario = usuario;
  next();
});
