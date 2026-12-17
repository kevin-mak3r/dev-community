# Arquitectura de DevCommunity

## Dos formas de ejecutar la misma interfaz

```mermaid
flowchart TB
  subgraph Publica["Demo pública · Cloudflare Pages"]
    CDN["HTML, CSS y JavaScript"] --> UI["React en el navegador"]
    UI --> Sim["Simulador de la demo"]
    Sim --> Mem["Datos ficticios en la pestaña"]
    Mem -. "Se reinician al recargar" .-> Sim
  end
  subgraph Local["Aplicación completa · entorno local"]
    Web["Next.js y TanStack Query"] -->|"REST y cookie HttpOnly"| API["Express"]
    API --> Auth["Origen, sesión y permisos"]
    Auth --> Routes["Rutas y validación Zod"]
    Routes --> Services["Servicios de dominio"]
    Services --> Models["Modelos Mongoose"]
    Models --> DB[("MongoDB 8")]
  end
```

El punto de separación está en [api.ts](../frontend/components/api.ts). El comando de exportación activa el simulador al compilar. La demo puede reproducir interacciones, pero no autentica usuarios y no tiene acceso a la base. En la aplicación completa el servidor valida cada entrada independientemente de los controles del navegador.

## Moderación y recuperación de fallos

```mermaid
sequenceDiagram
  actor M as Moderador
  participant API as Express
  participant R as Reportes
  participant P as Publicaciones o comentarios
  participant A as Auditoría
  M->>API: Resolver reporte
  API->>API: Verificar sesión y rol
  API->>R: Reservar decisión en reporte abierto
  alt Decisión incompatible
    API-->>M: 409 Conflicto
  else Decisión válida o reintento compatible
    opt Ocultar contenido
      API->>P: Marcar contenido oculto
    end
    API->>A: Registrar un evento único por reporte
    API->>R: Cerrar y retirar decisión pendiente
    API-->>M: 204 Sin contenido
  end
```

Una interrupción puede dejar un reporte abierto con una decisión reservada. Repetir la misma acción permite completar las escrituras y conserva al autor original. Este mecanismo no garantiza una transacción atómica entre colecciones. Consulta [el servicio de moderación](../backend/src/modules/moderation/service.ts) y [sus pruebas](../backend/tests/integration.test.ts).

## Relaciones principales

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : inicia
  USERS ||--o{ POSTS : publica
  POSTS ||--o{ COMMENTS : recibe
  USERS ||--o{ COMMENTS : escribe
  COMMENTS o|--o{ COMMENTS : agrupa
  USERS ||--o{ BOOKMARKS : guarda
  POSTS ||--o{ BOOKMARKS : aparece
  USERS ||--o{ REACTIONS : expresa
  POSTS ||--o{ REACTIONS : recibe
  USERS ||--o{ NOTIFICATIONS : recibe
  USERS ||--o{ REPORTS : presenta
  REPORTS ||--o| AUDITEVENTS : genera
```

Las líneas representan referencias lógicas. Los fragmentos de código están embebidos en la publicación. El objetivo de un reporte puede ser una publicación o un comentario, según su tipo. Véase [el modelo de datos y sus índices](DATABASE.md).

## Del código privado a la demo pública

```mermaid
flowchart LR
  R["Repositorio privado"] --> B["Compilación de la demo"]
  B --> E["frontend/demo-out"]
  E --> V["Revisión de archivos, secretos y cabeceras"]
  V --> P["Cloudflare Pages"]
  P --> N["Navegador"]
  N --> M["Datos ficticios en memoria"]
  M -->|Recargar| S["Estado inicial"]
```

El sitio se publica desde la carpeta exportada. El código cliente enviado al navegador es visible. Las credenciales, las copias de seguridad y el servidor quedan fuera del directorio publicado.
