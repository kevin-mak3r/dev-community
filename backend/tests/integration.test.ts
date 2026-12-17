import { AuditEvent } from "../src/modules/moderation/model.js";
import { Session } from "../src/modules/auth/model.js";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import test from "node:test";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { connectDatabase, seedTopics } from "../src/database.js";
import { User } from "../src/modules/users/model.js";

const origin = "http://localhost:3000";
test("HTTP valida salud, sesión, entradas y origen sin MongoDB", async t => {
  const server = createApp(origin, false).listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = "http://127.0.0.1:" + addr.port;
  assert.equal((await fetch(base + "/health")).status, 200);
  const spec = await (await fetch(base + "/openapi.json")).json();
  assert.equal(spec.openapi, "3.1.0");
  assert.ok(spec.paths["/api/posts"].post.requestBody);
  assert.equal((await fetch(base + "/ready")).status, 503);
  assert.equal((await fetch(base + "/api/users/me")).status, 401);
  assert.equal((await fetch(base + "/api/posts?tag%5B%24ne%5D=x")).status, 400);
  assert.equal((await fetch(base + "/api/auth/logout", { method: "POST", headers: { origin: "https://example.org" } })).status, 403);
});

test("flujo completo con MongoDB y autorización", { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const dbName = "devcommunity_test_" + randomBytes(6).toString("hex");
  const uri = new URL(process.env.TEST_MONGODB_URI!);
  uri.pathname = "/" + dbName;
  await connectDatabase(uri.toString());
  t.after(() => mongoose.disconnect());
  await seedTopics();
  const server = createApp(origin, false).listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = "http://127.0.0.1:" + addr.port + "/api";
  async function call(path: string, status: number, method = "GET", data?: unknown, cookie?: string) {
    const headers: Record<string, string> = { origin };
    if (data !== undefined) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    const response = await fetch(base + path, { method, headers, body: JSON.stringify(data) });
    assert.equal(response.status, status, method + " " + path);
    return response;
  }
  async function register(username: string) {
    const email = username + "@example.org";
    const password = "contraseña para test";
    await call("/auth/register", 201, "POST", { username, email, password, displayName: username });
    const login = await call("/auth/login", 200, "POST", { email, password });
    const cookie = login.headers.get("set-cookie");
    assert.ok(cookie?.includes("HttpOnly"));
    return cookie!.split(";")[0];
  }
  await call("/ruta-inexistente", 404);
  await call("/auth/login", 413, "POST", { value: "a".repeat(160000) });
  const ana = await register("ana");
  const luis = await register("luis");
  const created = await (await call("/posts", 201, "POST", { title: "MongoDB", body: "Datos BSON", topic: "general",
    tags: ["mongodb"], snippets: [{ language: "js", code: "console.log(1)" }] }, ana)).json();
  const path = "/posts/" + created.id;
  await call(path, 403, "PUT", { title: "Hackeado", body: "Intruso", topic: "general", tags: ["fail"], snippets: [] }, luis);
  await call(path, 200, "PUT", { title: "MongoDB Avanzado", body: "Datos BSON y Aggregation", topic: "general",
    tags: ["mongodb", "nosql"], snippets: [{ language: "ts", code: "db.posts.find()" }] }, ana);
  const updatedPost = await (await call(path, 200)).json();
  assert.equal(updatedPost.title, "MongoDB Avanzado");
  assert.equal(updatedPost.tags.length, 2);
  const feed = await (await call("/posts?topic=general&sort=new&page=1", 200)).json();
  assert.equal(feed.items[0]._id, created.id);
  const profile = await (await call("/users/me", 200, "PATCH", { displayName: "Ana Dev", bio: "Aprendiendo MongoDB" }, ana)).json();
  assert.equal(profile.displayName, "Ana Dev");
  assert.equal((await (await call("/users/ana", 200)).json()).bio, "Aprendiendo MongoDB");
  await call("/topics", 403, "POST", { slug: "devops", name: "DevOps" }, ana);
  const results = await (await call("/search?q=BSON&tag=mongodb&sort=relevance", 200)).json();
  assert.equal(results.items[0]._id, created.id);
  const comment = await (await call(path + "/comments", 201, "POST", { body: "Buen ejemplo" }, luis)).json();
  await call(path + "/comments", 201, "POST", { body: "Gracias", parent: comment.id }, ana);
  const replies = await (await call(path + "/comments?parent=" + comment.id, 200)).json();
  assert.equal(replies.items[0].body, "Gracias");
  await call(path + "/reaction", 204, "PUT", { kind: "like" }, luis);
  await call(path + "/bookmark", 204, "PUT", undefined, luis);
  assert.equal((await (await call("/bookmarks", 200, "GET", undefined, luis)).json()).items[0]._id, created.id);
  assert.equal((await (await call("/notifications", 200, "GET", undefined, ana)).json()).items[0].kind, "comment");
  const details = await (await call(path, 200, "GET", undefined, luis)).json();
  assert.equal(details.myReaction, "like");
  assert.equal(details.reactions.like, 1);
  assert.equal(details.bookmarked, true);
  const notices = await (await call("/notifications", 200, "GET", undefined, luis)).json();
  await call("/notifications/" + notices.items[0]._id, 404, "PATCH", undefined, ana);
  await call("/notifications/" + notices.items[0]._id, 204, "PATCH", undefined, luis);
  const report = await (await call("/moderation/reports", 201, "POST", { type: "post", target: created.id, reason: "Revisar" }, luis)).json();
  await call("/moderation/reports", 403, "GET", undefined, luis);
  await t.test("sesión privada, perfil con guion bajo y edición limitada", async () => {
    const nina = await register("nina_dev");
    const profileRes = await call("/users/nina_dev", 200);
    assert.match(profileRes.headers.get("cache-control") ?? "", /no-store/);
    const publicData = await profileRes.json();
    assert.equal(publicData.username, "nina_dev");
    assert.ok(!("passwordHash" in publicData) && !("email" in publicData));
    await call("/posts?author=nina_dev", 200);
    await call("/users/me", 400, "PATCH", { displayName: "Nina", bio: "", role: "admin" }, nina);
    assert.equal((await (await call("/users/me", 200, "GET", undefined, nina)).json()).role, "member");
    await call("/auth/logout", 204, "POST", undefined, nina);
    await call("/users/me", 401, "GET", undefined, nina);
  });
  await t.test("notificaciones privadas y recuento completo", async () => {
    for (let i = 0; i < 21; i++) {
      await call(path + "/comments", 201, "POST", { body: "Comentario " + i }, luis);
    }
    const list = await (await call("/notifications", 200, "GET", undefined, ana)).json();
    assert.equal(list.items.length, 20);
    assert.equal(list.unreadCount, 22);
    const notice = "/notifications/" + list.items[0]._id;
    await call(notice, 404, "PATCH", {}, luis);
    await call(notice, 204, "PATCH", {}, ana);
    assert.equal((await (await call("/notifications?page=2", 200, "GET", undefined, ana)).json()).unreadCount, 21);
  });
  await t.test("marcadores y reacciones son personales y reversibles", async () => {
    await call(path + "/bookmark", 204, "PUT", {}, luis);
    await call(path + "/bookmark", 204, "PUT", {}, luis);
    assert.equal((await (await call("/bookmarks", 200, "GET", undefined, luis)).json()).items.length, 1);
    assert.equal((await (await call("/bookmarks", 200, "GET", undefined, ana)).json()).items.length, 0);
    await call(path + "/reaction", 204, "PUT", { kind: "like" }, luis);
    await call(path + "/reaction", 204, "DELETE", undefined, luis);
    await call(path + "/bookmark", 204, "DELETE", undefined, luis);
    const detail = await (await call(path, 200, "GET", undefined, luis)).json();
    assert.equal(detail.myReaction, null);
    assert.equal(detail.bookmarked, false);
  });
  await t.test("moderación, visibilidad y registro de auditoría", async t => {
    await call("/moderation/reports", 401);
    await call("/moderation/audit", 403, "GET", undefined, luis);
    const moderator = await register("moderadora");
    await User.updateOne({ username: "moderadora" }, { $set: { role: "moderator" } });
    await call("/topics", 403, "POST", { slug: "extra", name: "Extra" }, moderator);
    await call("/moderation/reports", 409, "POST", {
      target: created.id, type: "post", reason: "Revisión editorial"
    }, luis);
    await t.test("decisión concurrente y recuperación tras fallo de auditoría", async t => {
      const entry = await (await call("/moderation/reports", 201, "POST", {
        type: "comment", target: comment.id, reason: "Comentario pendiente"
      }, ana)).json();
      const url = "/moderation/reports/" + entry.id;
      const failure = t.mock.method(AuditEvent, "updateOne", () => { throw new Error("fallo simulado"); });
      try {
        await call(url, 500, "PATCH", { action: "hidden" }, moderator);
      } finally { failure.mock.restore(); }
      const queue = await (await call("/moderation/reports", 200, "GET", undefined, moderator)).json();
      assert.equal(queue.items.find((item: { _id: string }) => item._id === entry.id).pendingAction, "hidden");
      await Promise.all([
        call(url, 409, "PATCH", { action: "dismissed" }, moderator),
        ...Array.from({ length: 5 }, () => call(url, 204, "PATCH", { action: "hidden" }, moderator))
      ]);
      assert.equal(await AuditEvent.countDocuments({ report: entry.id }), 1);
      await call(path + "/comments?parent=" + comment.id, 404);
      assert.equal((await (await call("/moderation/reports", 200, "GET", undefined, moderator)).json()).items.length, 1);
    });
    const resolve = "/moderation/reports/" + report.id;
    await call(resolve, 403, "PATCH", { action: "hidden" }, luis);
    await call(resolve, 204, "PATCH", { action: "hidden" }, moderator);
    await call(resolve, 204, "PATCH", { action: "hidden" }, moderator);
    await call(resolve, 409, "PATCH", { action: "dismissed" }, moderator);
    await call(path, 404);
    await call(path + "/comments", 404);
    assert.equal((await (await call("/search?q=MongoDB", 200)).json()).items.length, 0);
    assert.equal((await (await call("/moderation/audit", 200, "GET", undefined, moderator)).json()).items.length, 2);
    await User.updateOne({ username: "moderadora" }, { $set: { role: "member" } });
    await call("/moderation/reports", 403, "GET", undefined, moderator);
  });
  await t.test("la renovación invalida la sesión anterior y se respeta el vencimiento", async () => {
    const response = await call("/auth/login", 200, "POST", { email: "luis@example.org", password: "contraseña para test" }, luis);
    const next = response.headers.get("set-cookie")!.split(";")[0];
    assert.notEqual(next, luis);
    await call("/users/me", 401, "GET", undefined, luis);
    await call("/users/me", 200, "GET", undefined, next);
    const user = await User.findOne({ username: "luis" }).orFail();
    await Session.updateMany({ user: user._id }, { $set: { expiresAt: new Date(0) } });
    await call("/users/me", 401, "GET", undefined, next);
  });
  await User.updateOne({ username: "ana" }, { $set: { role: "moderator" } });
  await call("/moderation/reports/" + report.id, 409, "PATCH", { action: "dismissed" }, ana);
  await call(path, 404);
  const audit = await (await call("/moderation/audit", 200, "GET", undefined, ana)).json();
  assert.equal(audit.items[0].action, "hidden");
  assert.equal(audit.items[0].actorUsername, "moderadora");
  await call("/topics", 403, "POST", { slug: "devops", name: "DevOps" }, ana);
  await User.updateOne({ username: "ana" }, { $set: { role: "admin" } });
  await call("/topics", 201, "POST", { slug: "devops", name: "DevOps" }, ana);
  const topics = await (await call("/topics", 200)).json();
  assert.ok(topics.some((topic: { slug: string }) => topic.slug === "devops"));
  await call("/auth/logout", 204, "POST", undefined, ana);
  await call("/users/me", 401, "GET", undefined, ana);
});
