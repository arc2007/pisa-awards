import type { NextFunction, Request, RequestHandler, Response } from "express";
import { get } from "../db";
import type { Usuario } from "../types";

/** Días que dura una sesión antes de tener que volver a hacer login. */
const DIAS_SESION = 30;

/** Envuelve un handler async para que sus errores lleguen al error handler de Express. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function tokenDe(req: Request): string | null {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  return tipo === "Bearer" && token ? token : null;
}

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
