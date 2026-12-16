# Arquitectura

Next.js usa App Router para servir el dashboard. Los componentes cliente consultan la API REST por HTTP con TanStack Query. React Hook Form y Zod validan los formularios de sesión y publicación. La API vuelve a validar cada entrada antes de consultar MongoDB.

Express aplica controles comunes antes de despachar las rutas. Cada módulo mantiene su modelo y rutas. Los flujos que coordinan colecciones, como crear un comentario con una notificación, viven en servicios. Mongoose prepara los índices al conectar y conserva una conexión compartida por proceso.

Un usuario registrado inicia una sesión con una cookie HTTP-only, crea una publicación en un tema y puede responder en un hilo. La búsqueda usa el índice de texto de MongoDB. Las rutas privadas comprueban el usuario de la sesión y el rol actual antes de operar.
