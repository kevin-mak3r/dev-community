import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath,[next,"build","--webpack"],{
  stdio:"inherit",env:{...process.env,NEXT_PUBLIC_DEMO:"true",NEXT_TELEMETRY_DISABLED:"1"}
});
process.exitCode=result.status??1;

// Only the static export may be uploaded. Hash the inline Next bootstrap per build.
if (!process.exitCode) {
  const { readFileSync, readdirSync, writeFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const { join } = await import("node:path");
  const hashes = new Set();
  for (const file of readdirSync("demo-out", {recursive:true,withFileTypes:true})) {
    if (file.isDirectory()) continue;
    if (!file.isFile() || !/\.(html|js|css|txt|svg)$/.test(file.name)) throw Error("Archivo inesperado: "+file.name);
    const text = readFileSync(join(file.parentPath,file.name),"utf8");
    if (/mongodb(\+srv)?:\/\/|localhost:4000|127\.0\.0\.1:4000|BEGIN [A-Z ]*PRIVATE KEY|sourceMappingURL=/.test(text)) throw Error("Revisar "+file.name);
    if (file.name.endsWith(".html")) {
      for (const [,code] of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
        if (code) hashes.add("'sha256-"+createHash("sha256").update(code).digest("base64")+"'");
      }
    }
  }
  if (!hashes.size) throw Error("No se encontró el arranque de Next");
  const policy = "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' "+[...hashes].join(" ");
  if (policy.length > 1900) throw Error("Revisar tamaño de CSP");
  writeFileSync("demo-out/_headers", [
    "/*", "  Content-Security-Policy: "+policy, "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: DENY", "  Referrer-Policy: no-referrer",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()", ""
  ].join("\n"));
}
