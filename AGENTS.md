# DevCommunity

- Mantén la documentación educativa en español.
- Implementa cada funcionalidad de extremo a extremo. Define el modelo MongoDB y sus índices, conecta la lógica de negocio con la API y el frontend, y verifica el flujo con pruebas.
- Usa Mongoose para declarar esquemas y reutiliza una conexión por proceso. Mantén las reglas de negocio fuera de los controladores y valida las entradas en el límite de la API.
- Documenta los contratos de la API, las variables de entorno y los comandos de verificación. Conserva la compatibilidad con documentos existentes al cambiar esquemas.
- Cubre los casos de éxito, datos inválidos y errores relevantes. Aísla los datos de prueba de los datos de desarrollo y no borres volúmenes compartidos.
- No registres secretos ni incluyas credenciales en el repositorio. Acepta únicamente filtros de consulta explícitos y aplica autorización a las operaciones sobre recursos.
- Mantén MongoDB local en un volumen de Docker y limita la publicación del puerto a la interfaz de loopback. No intervengas en servicios de otros proyectos.
- Actualiza PROJECT_STATUS.md con las verificaciones ejecutadas, sus resultados y los bloqueos.
