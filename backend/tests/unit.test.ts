import { config } from "../src/config.js";
import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../src/modules/auth/service.js";
import { feedInput, postInput } from "../src/modules/posts/validators.js";

test("scrypt aplica sales únicas y verifica contraseñas", async () => {
  const a = await hashPassword("una contraseña de ejemplo");
  const b = await hashPassword("una contraseña de ejemplo");
  assert.notEqual(a, b);
  assert.equal(await verifyPassword("una contraseña de ejemplo", a), true);
  assert.equal(await verifyPassword("otra contraseña", a), false);
  assert.equal(await verifyPassword("otra contraseña", "incorrecto"), false);
});
test("la búsqueda solo admite los parámetros y tipos declarados", () => {
  assert.equal(feedInput.safeParse({ "tag[$ne]": "x" }).success, false);
  assert.equal(feedInput.safeParse({ tag: { $ne: "x" } }).success, false);
  assert.equal(feedInput.safeParse({ page: "0" }).success, false);
  assert.equal(feedInput.parse({ page: "2", tag: " MongoDB " }).tag, "mongodb");
});
test("la publicación elimina etiquetas duplicadas y preserva la indentación del código", () => {
  const code = "  const x = 1;\n";
  const post = postInput.parse({ title: "Ejemplo", body: "Contenido", topic: "general",
    tags: ["TypeScript", "typescript"], snippets: [{ language: "ts", code }] });
  assert.deepEqual(post.tags, ["typescript"]);
  assert.equal(post.snippets[0].code, code);
});

test("el origen web debe ser exacto y HTTPS exige cookies seguras", () => {
  const env = { MONGODB_URI: "mongodb://localhost/test", WEB_ORIGIN: "https://example.org" };
  assert.equal(config.safeParse(env).success, false);
  assert.equal(config.safeParse({ ...env, COOKIE_SECURE: "true" }).success, true);
  for (const WEB_ORIGIN of ["http://localhost/ruta", "ftp://localhost", "http://user@localhost"]) {
    assert.equal(config.safeParse({ ...env, WEB_ORIGIN }).success, false);
  }
});
