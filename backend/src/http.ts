import type { Request } from "express";
import { z } from "zod";

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export const id = z.string().regex(/^[a-f\d]{24}$/i, "Identificador inválido");
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{0,39}$/);
export const text = (max: number) => z.string().trim().min(1).max(max);
export const pageInput = {
  page: z.string().regex(/^[1-9]\d{0,3}$/).transform(Number).optional(),
};
export const pagination = z.object(pageInput).strict();
export type Actor = { id: string; role: "member" | "moderator" | "admin" };
export function actor(req: Request): Actor {
  if (!req.actor) throw new HttpError(401, "Inicia sesión para continuar");
  return req.actor;
}
export function moderator(req: Request): Actor {
  const user = actor(req);
  if (user.role === "member") throw new HttpError(403, "Permisos insuficientes");
  return user;
}
declare module "express-serve-static-core" {
  interface Request { actor?: Actor }
}
