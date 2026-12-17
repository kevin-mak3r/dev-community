import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Page from "../app/page";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(location.search) }));
const user = { _id: "u", username: "elena_ts", displayName: "Elena Ramos", role: "admin", bio: "Perfil técnico" };
const post = { _id: "42", title: "Consulta de índices", body: "Ejemplo de rendimiento", author: user,
  topic: "general", tags: ["mongodb"], snippets: [{language:"js",code:"db.stats()"}],
  reactions: { like: 2 }, createdAt: new Date().toISOString() };
let guest = false;
let foreign = false;
beforeEach(() => {
  guest = false;
  foreign = false;
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const path = new URL(url).pathname.slice(4);
    if (guest && path === "/users/me") return Response.json({ error: "Sesión requerida" }, { status: 401 });
    if (foreign && path === "/users/me") return Response.json({...user, username:"ana", _id:"v", role:"member"});
    if (path.startsWith("/users/")) return Response.json(user);
    if (path === "/posts/42") return Response.json(post);
    if (path === "/topics") return Response.json([{ slug: "general", name: "General" }]);
    if (path === "/tags") return Response.json([{slug:"mongodb"}]);
    const item = path.includes("comments") ? { ...post, depth:0, body: "Respuesta técnica" }
      : path.includes("notifications") ? { _id:"1", actor:user, kind:"comment", post:"42", read:false }
      : path.includes("moderation") ? { _id:"2", type:"post", target:"42", reason:"Reporte de prueba", action:"hidden", actor:"u", actorUsername:"elena_ts" }
      : post;
    return Response.json({ items:[item], page:1, hasMore:true, unreadCount:1 });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
test.each([
  ["feed", "Consulta de índices"], ["search&q=indices","Consulta de índices"],
  ["saved","Consulta de índices"], ["post&id=42","Respuesta técnica"], ["profile&username=elena_ts","Perfil técnico"],
  ["topics","General"], ["admin","Reporte de prueba"], ["notifications","Elena Ramos"],
  ["login","Bienvenido de vuelta"], ["register","Únete a DevCommunity"], ["landing","colaboración"],
  ["edit-profile","perfil"], ["create","publicación"], ["edit&id=42","publicación"]
])("presenta la vista %s", async (route, title) => {
  guest = ["login","register","landing"].includes(route);
  history.replaceState(null,"","/?view="+route);
  render(<Page />);
  await waitFor(() => expect(screen.getByRole("main").textContent).toMatch(new RegExp(title,"i")));
});
test.each(["saved","admin","edit-profile","notifications","create"])("protege %s", async route => {
  guest=true;
  history.replaceState(null,"","/?view="+route);
  render(<Page />);
  expect(await screen.findByText("Inicia sesión para continuar")).toBeTruthy();
  expect(screen.queryByText("Reporte de prueba")).toBeNull();
});
function openView(route: string) {
  history.replaceState(null,"","/?view="+route);
  render(<Page />);
}
function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
async function requested(path: string, method: string) {
  await waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/api/"+path),expect.objectContaining({method})));
}
test("menú, teclado, filtros e historial", async () => {
  openView("feed");
  await screen.findByText("Consulta de índices");
  const menu = screen.getByLabelText("Menú principal");
  fireEvent.click(menu);
  expect(menu.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(document,{key:"Escape"});
  expect(menu.getAttribute("aria-expanded")).toBe("false");
  type("Buscar publicaciones","mongodb");
  fireEvent.submit(screen.getByLabelText("Buscar publicaciones").closest("form")!);
  await screen.findByText("Aplicar búsqueda");
  type("Filtrar por tema","general");
  type("Filtrar por etiqueta","mongodb");
  fireEvent.click(screen.getByText("Aplicar búsqueda"));
  await waitFor(()=>expect(location.search).toContain("topic=general"));
  history.replaceState(null,"","/?view=topics");
  fireEvent.popState(window);
  expect(await screen.findByText("Comunidades y temas técnicos")).toBeTruthy();
});
test.each(["register","login"])("envía %s",async route=>{
  guest=true;
  openView(route);
  type("Correo electrónico","test@example.org");
  type("Contraseña","Una clave local 42!");
  if(route==="register"){
    type("Nombre visible","Elena");
    type("Nombre de usuario","me");
    fireEvent.submit(screen.getByLabelText("Contraseña").closest("form")!);
    await screen.findByText(/reservado/);
    type("Nombre de usuario","elena_ts");
  }
  fireEvent.submit(screen.getByLabelText("Contraseña").closest("form")!);
  await requested("auth/"+route,"POST");
});
test.each(["create","edit&id=42"])("valida y guarda %s",async route=>{
  openView(route);
  await screen.findByLabelText("Título");
  type("Título","Consulta eficiente");
  type("Contenido","Contenido de la publicación");
  type("Etiquetas","MongoDB,react");
  type("Tema","general");
  if(route==="create")fireEvent.click(screen.getByText("Agregar código"));
  type("Código","db.posts.find()");
  fireEvent.click(screen.getByText("Vista previa"));
  expect(await screen.findByText("Consulta eficiente")).toBeTruthy();
  fireEvent.click(screen.getByText(/^Editar$/));
  fireEvent.submit(screen.getByLabelText("Título").closest("form")!);
  await requested(route==="create"?"posts":"posts/42",route==="create"?"POST":"PUT");
});
test("actualiza el perfil",async()=>{
  openView("edit-profile");
  await screen.findByLabelText("Biografía");
  type("Nombre del perfil","Ana");
  type("Biografía","Pruebas");
  fireEvent.click(screen.getByText("Guardar perfil"));
  await requested("users/me","PATCH");
});
test("guarda y abre la publicación",async()=>{
  openView("feed");
  fireEvent.click(await screen.findByTitle("Guardar publicación"));
  await requested("posts/42/bookmark","PUT");
  fireEvent.click(await screen.findByText("Consulta de índices"));
  await screen.findByText("Respuesta técnica");
  fireEvent.click(screen.getByText("Responder"));
  expect(document.querySelectorAll("textarea").length).toBeGreaterThan(1);
});
test.each(["Descartar","Ocultar contenido"])("moderación permite %s", async label => {
  openView("admin");
  fireEvent.click(await screen.findByText(label));
  await requested("moderation/reports/2","PATCH");
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining("reports/2"),expect.objectContaining({
    body: JSON.stringify({ action: label==="Descartar"?"dismissed":"hidden" })
  }));
});
test("marca notificaciones y avanza a la página siguiente",async()=>{
  openView("notifications");
  fireEvent.click(await screen.findByText("Marcar leída"));
  await requested("notifications/1","PATCH");
  fireEvent.click(screen.getByLabelText("Página siguiente"));
  await requested("notifications?page=2","GET");
});
test("reporta contenido y envía el motivo",async()=>{
  openView("post&id=42");
  await screen.findByText("Respuesta técnica");
  fireEvent.click(screen.getAllByTitle("Reportar contenido")[0]);
  fireEvent.change(screen.getByPlaceholderText(/Explica el motivo/), {target:{value:"Contenido duplicado"}});
  fireEvent.click(screen.getByText("Enviar reporte"));
  await requested("moderation/reports","POST");
});
test("cambia filtros desde la portada y navega al perfil",async()=>{
  openView("feed");
  await screen.findByText("Consulta de índices");
  fireEvent.click(within(screen.getByRole("group",{name:"Temas del feed"})).getByText("General"));
  await waitFor(()=>expect(location.search).toContain("topic=general"));
  fireEvent.click(screen.getByLabelText(/Mi perfil de Elena/));
  await waitFor(()=>expect(location.search).toContain("username=elena_ts"));
  fireEvent.click(screen.getByLabelText("Ver notificaciones"));
  expect(await screen.findByText("Marcar leída")).toBeTruthy();
  fireEvent.click(screen.getByText("Cerrar sesión"));
  await requested("auth/logout","POST");
});
test("la auditoría abre el perfil por nombre",async()=>{
  openView("admin");
  fireEvent.click(await screen.findByText("Auditoría de acciones"));
  fireEvent.click(await screen.findByRole("button",{name:"@elena_ts"}));
  await requested("users/elena_ts","GET");
});
test("un miembro no puede abrir el editor de otro autor",async()=>{
  foreign=true;
  openView("edit&id=42");
  expect(await screen.findByText(/No tienes permiso/)).toBeTruthy();
  expect(screen.queryByLabelText("Título")).toBeNull();
});
test("el administrador puede añadir temas",async()=>{
  openView("topics");
  await screen.findByLabelText("Slug del tema");
  type("Slug del tema","testing");
  type("Nombre público del tema","Pruebas");
  fireEvent.submit(screen.getByLabelText("Slug del tema").closest("form")!);
  await requested("topics","POST");
});
test("envía comentarios",async()=>{
  openView("post&id=42");
  const field=await screen.findByPlaceholderText(/Comparte tu perspectiva/);
  fireEvent.change(field,{target:{value:"Comentario de prueba"}});
  fireEvent.submit(field.closest("form")!);
  await requested("posts/42/comments","POST");
});
test("navega desde la barra lateral",async()=>{
  openView("feed");
  await screen.findByText("Consulta de índices");
  for(const [name,view] of [
    ["Comunidades y temas","topics"],["Búsqueda avanzada","search"],["Acerca de la plataforma","landing"],
    ["Publicaciones guardadas","saved"],["Notificaciones","notifications"],["Mi perfil","profile"],
    ["Panel administrativo","admin"],["Feed de la comunidad","feed"]
  ]){
    const nav=within(screen.getByRole("navigation",{name:"Navegación principal"}));
    fireEvent.click(nav.getByText(name));
    await waitFor(()=>expect(location.search).toContain("view="+view));
  }
  fireEvent.click(screen.getByLabelText("Publicar"));
  await screen.findByLabelText("Título");
  fireEvent.click(screen.getByRole("button", {name:/Ir al inicio/}));
  expect(await screen.findByText("Consulta de índices")).toBeTruthy();
});
test("explora desde la presentación",async()=>{
  guest=true;
  openView("landing");
  fireEvent.click(await screen.findByText(/Explorar el Feed/));
  await screen.findByText("Consulta de índices");
  fireEvent.click(screen.getByText("Iniciar sesión"));
  expect(await screen.findByLabelText("Contraseña")).toBeTruthy();
});
test("copia código y comparte el enlace",async()=>{
  const writeText=vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText}});
  try {
    openView("feed");
    fireEvent.click(await screen.findByLabelText("Copiar código al portapapeles"));
    await waitFor(()=>expect(writeText).toHaveBeenCalledWith("db.stats()"));
    fireEvent.click(screen.getByTitle("Copiar enlace"));
    await waitFor(()=>expect(writeText).toHaveBeenCalledWith(expect.stringContaining("view=post&id=42")));
    fireEvent.click(screen.getByTitle("Editar publicación"));
    await screen.findByLabelText("Título");
  } finally { Reflect.deleteProperty(navigator,"clipboard"); }
});
test("reacciona y regresa desde la discusión",async()=>{
  openView("post&id=42");
  await screen.findByText("Respuesta técnica");
  await waitFor(()=>expect(screen.getByText("Útil").closest("button")?.disabled).toBe(false));
  fireEvent.click(screen.getByText("Útil"));
  await requested("posts/42/reaction","PUT");
  fireEvent.click(screen.getByText("Volver al feed"));
  await waitFor(()=>expect(location.search).toContain("view=feed"));
});
test("edita su perfil desde la ficha pública",async()=>{
  openView("profile&username=elena_ts");
  fireEvent.click(await screen.findByText("Editar perfil"));
  await screen.findByLabelText("Biografía");
  fireEvent.click(screen.getByText(/Volver a mi perfil/));
  await screen.findByText("Perfil técnico");
});
