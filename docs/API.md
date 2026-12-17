# API REST

En desarrollo la API escucha en `http://localhost:4000`. El catálogo OpenAPI está en `/openapi.json`. `/health` diagnostica el proceso y `/ready` comprueba MongoDB. Las operaciones de negocio comienzan con `/api`.

| Ruta | Entrada principal |
| --- | --- |
| POST /auth/register | username, email, password, displayName |
| POST /auth/login | email, password |
| POST /auth/logout | Cookie de sesión |
| GET y PATCH /users/me | PATCH recibe displayName y bio |
| GET /users/{username} | Identificador del perfil |
| GET /posts y /search | page, q, topic, tag, author, sort (new, old, relevance) |
| POST /posts | title, body, topic, tags y snippets con language y code |
| GET /posts/{id} | ObjectId de la publicación |
| GET y POST /posts/{id}/comments | GET recibe page y parent. POST recibe body y parent opcional. |
| PUT y DELETE /posts/{id}/reaction | PUT recibe kind (like o insightful). |
| PUT y DELETE /posts/{id}/bookmark | Identificador de publicación |
| GET /bookmarks | page |
| GET y POST /topics | POST requiere administración y recibe slug y name. |
| GET /tags | Listado de etiquetas |
| GET /notifications | page |
| PATCH /notifications/{id} | Marca como leída para el destinatario. |
| GET y POST /moderation/reports | GET requiere moderación. POST recibe type (post o comment), target y reason. |
| PATCH /moderation/reports/{id} | Requiere moderación. Recibe action (hidden o dismissed). |
| GET /moderation/audit | Requiere moderación. Admite page. |

Las listas paginadas devuelven `items`, `page` y `hasMore`. Los errores devuelven `error` y, en validación, `fields`. El orden usa el identificador como desempate. Los cambios simultáneos en el feed pueden desplazar elementos entre páginas.

## Perfiles y notificaciones

Los nombres de usuario admiten letras latinas sin acentos, números, guiones y guiones bajos. Empiezan por una letra o un número y se normalizan a minúsculas. El nombre **me** está reservado para el perfil de la sesión.

GET /api/notifications devuelve hasta 20 elementos por página. **unreadCount** cuenta todas las notificaciones pendientes del usuario autenticado, incluidas las de otras páginas. Solo el destinatario puede marcarlas como leídas.

GET /api/moderation/audit conserva actor como identificador y devuelve actorUsername para enlazar al perfil. Si la cuenta ya no existe, el nombre es null.
