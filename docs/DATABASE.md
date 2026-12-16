# Base de datos

La aplicación usa `devcommunity_db`. El servicio de desarrollo publica MongoDB en `127.0.0.1:27018` y guarda los datos en `devcommunity_mongodb-data`.

| Colección | Modelo e índices |
| --- | --- |
| users | Usuario y correo únicos. El hash y el correo se excluyen por defecto al leer. |
| sessions | Hash único del token y TTL sobre expiresAt. |
| posts | Autor por referencia. Tema y etiquetas por identificador. Fragmentos embebidos. Índices para feed, tema, etiqueta, autor y búsqueda de texto. |
| comments | Referencias a publicación, autor y comentario padre. Índice para listar cada nivel del hilo. |
| topics y tags | Identificadores únicos para navegación y filtros. |
| reactions y bookmarks | Referencias a usuario y publicación. Un registro por par. |
| notifications | Referencias a destinatario, actor, publicación y comentario. Índices por destinatario y fecha, y unicidad por destinatario y comentario. |
| reports y auditevents | Referencias al actor y contenido. Un reporte por autor y objetivo, y un evento por resolución. |

Los fragmentos de código se embeben porque se leen con la publicación y su cantidad está acotada. Los comentarios, marcadores y reacciones pueden crecer con el tiempo y tienen vida propia, por lo que usan colecciones separadas.
