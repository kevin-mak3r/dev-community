const testPassword = crypto.randomUUID() + "Aa1!";
import assert from "node:assert/strict";

const API_BASE = "http://localhost:4000/api";
const WEB_BASE = "http://localhost:3000";
const ORIGIN = "http://localhost:3000";

async function runE2E() {
  const adminPassword = process.env.DEVCOMMUNITY_E2E_ADMIN_PASSWORD;
  if (!adminPassword) throw new Error("Falta DEVCOMMUNITY_E2E_ADMIN_PASSWORD");
  console.log("🚀 Iniciando suite de verificación end-to-end sobre entorno activo...");

  // 1. Health & Ready
  const healthRes = await fetch("http://localhost:4000/health");
  assert.equal(healthRes.status, 200, "API health check falló");
  const readyRes = await fetch("http://localhost:4000/ready");
  assert.equal(readyRes.status, 200, "MongoDB ready check falló");
  console.log("✅ 1. Backend y MongoDB respondiendo correctamente.");

  // 2. Web Frontend Views
  const views = ["", "?view=landing", "?view=login", "?view=register", "?view=topics", "?view=search"];
  for (const v of views) {
    const webRes = await fetch(`${WEB_BASE}/${v}`);
    assert.equal(webRes.status, 200, `Frontend falló para ruta: ${v}`);
    const html = await webRes.text();
    assert.ok(html.includes("DevCommunity") || html.includes("html"), `HTML devuelto no válido para ${v}`);
  }
  console.log("✅ 2. Frontend Next.js sirviendo todas las vistas en HTTP 200.");

  // Helper for API calls
  async function apiCall(path: string, method = "GET", data?: unknown, cookie?: string) {
    const headers: Record<string, string> = { origin: ORIGIN };
    if (data !== undefined) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
    return res;
  }

  // 3. User Registration
  const randomSuffix = Math.floor(Math.random() * 100000);
  const username = `dev-tester-${randomSuffix}`;
  const email = `${username}@example.com`;
  const password = testPassword;

  const regRes = await apiCall("/auth/register", "POST", {
    email,
    password,
    username,
    displayName: "Tester Fullstack",
  });
  assert.equal(regRes.status, 201, "Fallo al registrar usuario");
  console.log(`✅ 3. Registro de usuario exitoso: @${username}`);

  // 4. Login & Session Cookie
  const loginRes = await apiCall("/auth/login", "POST", { email, password });
  assert.equal(loginRes.status, 200, "Fallo al iniciar sesión");
  const setCookie = loginRes.headers.get("set-cookie");
  assert.ok(setCookie?.includes("devcommunity_session"), "Cookie de sesión no recibida");
  const cookie = setCookie.split(";")[0];
  console.log("✅ 4. Inicio de sesión exitoso y cookie devcommunity_session recibida.");

  // 5. Authenticated Profile & Profile Update
  const meRes = await apiCall("/users/me", "GET", undefined, cookie);
  assert.equal(meRes.status, 200);
  const me = await meRes.json();
  assert.equal(me.username, username);

  const updateProfileRes = await apiCall("/users/me", "PATCH", {
    displayName: "Tester Senior",
    bio: "Especialista en QA, Node.js y MongoDB.",
  }, cookie);
  assert.equal(updateProfileRes.status, 200);
  const updatedMe = await updateProfileRes.json();
  assert.equal(updatedMe.displayName, "Tester Senior");
  console.log("✅ 5. Consulta y actualización de perfil comprobadas.");

  // 6. Create Post with Snippets
  const createPostRes = await apiCall("/posts", "POST", {
    title: `Arquitectura de Microfrontends con Next.js ${randomSuffix}`,
    body: "Comparto este análisis técnico sobre integración de microfrontends con módulo federado y server components.",
    topic: "frontend",
    tags: ["microfrontends", "nextjs", "react"],
    snippets: [
      {
        language: "typescript",
        code: "export const config = { runtime: 'nodejs' };\nconsole.log('Microfrontend inicializado');",
      },
    ],
  }, cookie);
  assert.equal(createPostRes.status, 201, "Error creando publicación");
  const { id: postId } = await createPostRes.json();
  assert.ok(postId, "ID de publicación no recibido");
  console.log(`✅ 6. Creación de publicación con snippets en MongoDB exitosa (ID: ${postId}).`);

  // 7. Edit Own Post
  const editPostRes = await apiCall(`/posts/${postId}`, "PUT", {
    title: `Arquitectura de Microfrontends con Next.js y React 19 ${randomSuffix}`,
    body: "Versión actualizada con análisis de rendimiento de Server Actions.",
    topic: "frontend",
    tags: ["microfrontends", "nextjs", "react", "performance"],
    snippets: [
      {
        language: "typescript",
        code: "// Versión 2 con TypeScript estricto\nconst version = '2.4.0';",
      },
    ],
  }, cookie);
  assert.equal(editPostRes.status, 200, "Fallo al editar publicación propia");

  const postDetailsRes = await apiCall(`/posts/${postId}`, "GET");
  assert.equal(postDetailsRes.status, 200);
  const postDetails = await postDetailsRes.json();
  assert.ok(postDetails.title.includes("React 19"), "La publicación no se actualizó correctamente");
  assert.equal(postDetails.tags.length, 4);
  console.log("✅ 7. Edición de publicación propia comprobada exitosamente.");

  // 8. Verify Permissions (Another user cannot edit)
  const anotherUser = `intruder-${randomSuffix}`;
  await apiCall("/auth/register", "POST", {
    email: `${anotherUser}@example.com`,
    password: testPassword,
    username: anotherUser,
    displayName: "Intruder User",
  });
  const intruderLogin = await apiCall("/auth/login", "POST", {
    email: `${anotherUser}@example.com`,
    password: testPassword,
  });
  const intruderCookie = intruderLogin.headers.get("set-cookie")!.split(";")[0];

  const unauthorizedEdit = await apiCall(`/posts/${postId}`, "PUT", {
    title: "Hackeado",
    body: "Modificación no autorizada",
    topic: "frontend",
    tags: ["hacked"],
    snippets: [],
  }, intruderCookie);
  assert.equal(unauthorizedEdit.status, 403, "Se permitió editar publicación sin ser el autor");
  console.log("✅ 8. Control de permisos verificado en backend (403 Forbidden para usuarios no autorizados).");

  // 9. Comments and Nested Replies
  const commentRes = await apiCall(`/posts/${postId}/comments`, "POST", {
    body: "Excelente artículo sobre microfrontends.",
  }, intruderCookie);
  assert.equal(commentRes.status, 201);
  const { id: commentId } = await commentRes.json();

  const replyRes = await apiCall(`/posts/${postId}/comments`, "POST", {
    body: "¡Muchas gracias! En el próximo post analizaré el costo de hidratación.",
    parent: commentId,
  }, cookie);
  assert.equal(replyRes.status, 201);
  console.log("✅ 9. Comentarios y respuestas anidadas persistidos en MongoDB.");

  // 10. Reactions & Bookmarks
  await apiCall(`/posts/${postId}/reaction`, "PUT", { kind: "like" }, intruderCookie);
  await apiCall(`/posts/${postId}/reaction`, "PUT", { kind: "insightful" }, cookie);
  await apiCall(`/posts/${postId}/bookmark`, "PUT", undefined, cookie);

  const postAfterReactions = await (await apiCall(`/posts/${postId}`, "GET", undefined, cookie)).json();
  assert.equal(postAfterReactions.reactions.like, 1);
  assert.equal(postAfterReactions.reactions.insightful, 1);
  assert.equal(postAfterReactions.myReaction, "insightful");
  assert.equal(postAfterReactions.bookmarked, true);

  const bookmarksRes = await apiCall("/bookmarks", "GET", undefined, cookie);
  assert.equal(bookmarksRes.status, 200);
  const bookmarks = await bookmarksRes.json();
  assert.ok(bookmarks.items.some((b: { _id: string }) => b._id === postId));
  console.log("✅ 10. Reacciones y marcadores verificados y persistentes.");

  // 11. Search in MongoDB Full-Text Index
  const searchRes = await apiCall(`/search?q=Microfrontends&tag=react&sort=relevance`, "GET");
  assert.equal(searchRes.status, 200);
  const searchResults = await searchRes.json();
  assert.ok(searchResults.items.some((item: { _id: string }) => item._id === postId));
  console.log("✅ 11. Búsqueda con texto completo en MongoDB verificada.");

  // 12. Notifications
  const notifRes = await apiCall("/notifications", "GET", undefined, cookie);
  assert.equal(notifRes.status, 200);
  const notifs = await notifRes.json();
  assert.ok(notifs.items.length > 0, "No se generó notificación");
  const firstNoticeId = notifs.items[0]._id;
  const markReadRes = await apiCall(`/notifications/${firstNoticeId}`, "PATCH", undefined, cookie);
  assert.equal(markReadRes.status, 204);
  console.log("✅ 12. Notificaciones generadas y marcadas como leídas.");

  // 13. Admin Moderation & Audit
  // Login with existing admin account
  const adminLogin = await apiCall("/auth/login", "POST", {
    email: "admin@devcommunity.local",
    password: adminPassword,
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get("set-cookie")!.split(";")[0];

  const reportRes = await apiCall("/moderation/reports", "POST", {
    type: "post",
    target: postId,
    reason: "Revisión de compliance de código",
  }, intruderCookie);
  assert.equal(reportRes.status, 201);
  const { id: reportId } = await reportRes.json();

  const openReports = await (await apiCall("/moderation/reports", "GET", undefined, adminCookie)).json();
  assert.ok(openReports.items.some((r: { _id: string }) => r._id === reportId));

  const resolveReport = await apiCall(`/moderation/reports/${reportId}`, "PATCH", { action: "dismissed" }, adminCookie);
  assert.equal(resolveReport.status, 204);

  const auditRes = await (await apiCall("/moderation/audit", "GET", undefined, adminCookie)).json();
  assert.ok(auditRes.items.some((a: { report: string }) => a.report === reportId));
  console.log("✅ 13. Panel de moderación y auditoría de administradores comprobados.");

  console.log("\n🎉 ¡TODAS LAS VERIFICACIONES END-TO-END PASARON EXITOSAMENTE!");
}

runE2E().catch(err => {
  console.error("❌ Error en suite E2E:", err);
  process.exit(1);
});
