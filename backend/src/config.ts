import { z } from "zod";

export const config = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url().default("http://localhost:3000"),
  MONGODB_URI: z.string().min(1).refine(value => /^mongodb(\+srv)?:\/\//.test(value)),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
});
