import { z } from "zod";
import { loginInput, registerInput } from "./modules/auth/validators.js";
import { postInput } from "./modules/posts/validators.js";
import { profileInput } from "./modules/users/validators.js";
import { topicInput } from "./modules/topics/validators.js";
import { commentInput } from "./modules/comments/validators.js";
import { reactionInput } from "./modules/reactions/validators.js";
import { reportInput, resolutionInput } from "./modules/moderation/validators.js";

const requestSchemas: Record<string, z.ZodType> = {
  "post /api/auth/register": registerInput,
  "post /api/auth/login": loginInput,
  "patch /api/users/me": profileInput,
  "post /api/posts": postInput,
  "put /api/posts/{post}": postInput,
  "patch /api/posts/{post}": postInput,
  "post /api/posts/{post}/comments": commentInput,
  "put /api/posts/{post}/reaction": reactionInput,
  "post /api/topics": topicInput,
  "post /api/moderation/reports": reportInput,
  "patch /api/moderation/reports/{id}": resolutionInput,
};
const feedParams = ["page", "q", "topic", "tag", "author", "sort"];
const queryParams: Record<string, string[]> = {
  "/api/posts": feedParams, "/api/search": feedParams, "/api/posts/{post}/comments": ["page", "parent"],
  "/api/bookmarks": ["page"], "/api/notifications": ["page"], "/api/moderation/reports": ["page"],
  "/api/moderation/audit": ["page"],
};
const paths: Record<string, Record<string, unknown>> = {};
const routes = [
  ["get", "/health", "Estado del proceso", 200],
  ["get", "/ready", "Conexión con MongoDB", 200],
  ["post", "/api/auth/register", "Registrar cuenta", 201],
  ["post", "/api/auth/login", "Abrir sesión", 200],
  ["post", "/api/auth/logout", "Cerrar sesión", 204],
  ["get", "/api/users/me", "Obtener mi perfil", 200, true],
  ["patch", "/api/users/me", "Editar mi perfil", 200, true],
  ["get", "/api/users/{username}", "Consultar perfil", 200],
  ["get", "/api/posts", "Feed paginado", 200],
  ["get", "/api/search", "Buscar publicaciones", 200],
  ["post", "/api/posts", "Publicar", 201, true],
  ["get", "/api/posts/{post}", "Consultar publicación", 200],
  ["put", "/api/posts/{post}", "Editar publicación", 200, true],
  ["patch", "/api/posts/{post}", "Actualizar publicación", 200, true],
  ["get", "/api/posts/{post}/comments", "Consultar comentarios o respuestas", 200],
  ["post", "/api/posts/{post}/comments", "Crear comentario o respuesta", 201, true],
  ["put", "/api/posts/{post}/reaction", "Guardar reacción", 204, true],
  ["delete", "/api/posts/{post}/reaction", "Retirar reacción", 204, true],
  ["put", "/api/posts/{post}/bookmark", "Guardar marcador", 204, true],
  ["delete", "/api/posts/{post}/bookmark", "Retirar marcador", 204, true],
  ["get", "/api/bookmarks", "Consultar marcadores", 200, true],
  ["get", "/api/topics", "Listar temas", 200],
  ["post", "/api/topics", "Crear tema como administrador", 201, true],
  ["get", "/api/tags", "Listar etiquetas", 200],
  ["get", "/api/notifications", "Listar notificaciones", 200, true],
  ["patch", "/api/notifications/{id}", "Marcar notificación como leída", 204, true],
  ["post", "/api/moderation/reports", "Reportar contenido", 201, true],
  ["get", "/api/moderation/reports", "Listar reportes abiertos", 200, true],
  ["patch", "/api/moderation/reports/{id}", "Resolver reporte", 204, true],
  ["get", "/api/moderation/audit", "Consultar auditoría", 200, true],
] as const;
for (const [method, path, summary, status, session] of routes) {
  const parameters = Array.from(path.matchAll(/\{(\w+)\}/g), ([, name]) => ({
    name, in: "path", required: true, schema: { type: "string" },
  }));
  const input = requestSchemas[method + " " + path];
  const query = method === "get" ? (queryParams[path] ?? []).map(name => ({
    name, in: "query", schema: name === "page" ? { type: "integer", minimum: 1, maximum: 9999 } : { type: "string" },
  })) : [];
  (paths[path] ??= {})[method] = {
    summary, parameters: [...parameters, ...query], security: session ? [{ session: [] }] : [],
    ...(input ? { requestBody: { required: true, content: {
      "application/json": { schema: z.toJSONSchema(input, { io: "input", unrepresentable: "any" }) },
    } } } : {}),
    responses: { [status]: { description: "Operación completada" }, default: {
      description: "Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
    } },
  };
}
export const openapi = {
  openapi: "3.1.0",
  info: { title: "DevCommunity API", version: "1.0.0" },
  paths,
  components: {
    securitySchemes: { session: { type: "apiKey", in: "cookie", name: "devcommunity_session" } },
    schemas: { Error: { type: "object", required: ["error"], properties: { error: { type: "string" } } } },
  },
};
