import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import pino from "pino";
import { ZodError } from "zod";
import { HttpError } from "./http.js";
import { authRoutes } from "./modules/auth/routes.js";
import { authenticate } from "./modules/auth/service.js";
import { bookmarks, savedPosts } from "./modules/bookmarks/routes.js";
import { comments } from "./modules/comments/routes.js";
import { moderation } from "./modules/moderation/routes.js";
import { notifications } from "./modules/notifications/routes.js";
import { posts } from "./modules/posts/routes.js";
import { reactions } from "./modules/reactions/routes.js";
import { search } from "./modules/search/routes.js";
import { tags } from "./modules/tags/routes.js";
import { topics } from "./modules/topics/routes.js";
import { users } from "./modules/users/routes.js";
import { openapi } from "./openapi.js";

export const log = pino({ base: { service: "devcommunity-api" } });
export function createApp(origin: string, secure: boolean) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use((req, res, next) => {
    const start = performance.now();
    res.on("finish", () => log.info({
      method: req.method, route: req.route?.path, status: res.statusCode,
      durationMs: Math.round(performance.now() - start),
    }, "Petición atendida"));
    next();
  });
  app.use(cors({ origin, credentials: true }));
  app.use((req, _res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.headers.origin && req.headers.origin !== origin) {
      return next(new HttpError(403, "Origen no autorizado"));
    }
    next();
  });
  app.use(rateLimit({ windowMs: 60_000, limit: 240, standardHeaders: "draft-8", legacyHeaders: false,
    message: { error: "Demasiadas solicitudes" } }));
  app.use(express.json({ limit: "150kb" }));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/ready", async (_req, res) => {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) throw new HttpError(503, "MongoDB no disponible");
    try { await mongoose.connection.db.command({ ping: 1 }); }
    catch { throw new HttpError(503, "MongoDB no disponible"); }
    res.json({ status: "ready" });
  });
  app.get("/openapi.json", (_req, res) => res.json(openapi));
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  app.use("/api/auth", authRoutes(secure));
  app.use("/api", async (req, _res, next) => {
    await authenticate(req);
    next();
  });
  app.use("/api/users", users);
  app.use("/api/posts", posts, comments, reactions, bookmarks);
  app.use("/api/topics", topics);
  app.use("/api/tags", tags);
  app.use("/api/search", search);
  app.use("/api/bookmarks", savedPosts);
  app.use("/api/notifications", notifications);
  app.use("/api/moderation", moderation);
  app.use((_req, _res, next) => next(new HttpError(404, "Ruta inexistente")));
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    void _next;
    if (error instanceof ZodError) {
      res.status(400).json({ error: "Datos inválidos", fields: error.issues.map(issue => ({ path: issue.path, message: issue.message })) });
    } else if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else if (error?.code === 11000) {
      res.status(409).json({ error: "El registro ya existe" });
    } else if (error?.type === "entity.parse.failed" || error?.type === "entity.too.large") {
      res.status(error.status).json({ error: "Cuerpo JSON inválido o demasiado grande" });
    } else {
      log.error({ type: error instanceof Error ? error.name : "Unknown" }, "Error inesperado");
      res.status(500).json({ error: "Error interno" });
    }
  };
  app.use(errors);
  return app;
}
