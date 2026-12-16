import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, sessionControllers } from "./controller.js";

export function authRoutes(secure: boolean) {
  const router = Router();
  const { login, logout } = sessionControllers(secure);
  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false,
    message: { error: "Demasiados intentos. Inténtalo más tarde." } });

  router.post("/register", limit, register);
  router.post("/login", limit, login);
  router.post("/logout", logout);
  return router;
}
