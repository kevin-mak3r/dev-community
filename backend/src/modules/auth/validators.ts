import { z } from "zod";
import { slug, text } from "../../http.js";

export const loginInput = z.object({
  email: z.email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(12).max(128),
}).strict();
export const registerInput = loginInput.extend({ username: slug.refine(value => value !== "me", "Nombre de usuario reservado"), displayName: text(80) });
