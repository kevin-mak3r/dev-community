import { z } from "zod";
import { text } from "../../http.js";

export const usernameInput = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/)
  .refine(value => value !== "me", "Nombre de usuario reservado");

export const profileInput = z.object({ displayName: text(80), bio: z.string().trim().max(500) }).strict();
