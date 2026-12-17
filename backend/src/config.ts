import { z } from "zod";

export const config = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url().refine(value => {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.origin === value;
  }, "Usa un origen HTTP o HTTPS sin ruta").default("http://localhost:3000"),
  MONGODB_URI: z.string().min(1).refine(value => /^mongodb(\+srv)?:\/\//.test(value)),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
}).refine(env => env.COOKIE_SECURE || env.WEB_ORIGIN.startsWith("http://"), {
  message: "HTTPS requiere COOKIE_SECURE=true", path: ["COOKIE_SECURE"],
});
