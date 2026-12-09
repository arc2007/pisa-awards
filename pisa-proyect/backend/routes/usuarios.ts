import { Router } from "express";
import { all } from "../db";
import { asyncHandler } from "../middleware/auth";
import type { Usuario } from "../types";

const router = Router();

/** GET /api/usuarios  -> participantes (sin contraseñas) */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(
      await all<Usuario>(
        `SELECT id, username, display_name, rol FROM usuarios
         ORDER BY CASE rol WHEN 'externo' THEN 1 ELSE 0 END, display_name`
      )
    );
  })
);

export default router;
