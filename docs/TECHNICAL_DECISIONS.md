# Decisiones técnicas

- Los tokens de sesión son aleatorios y su hash se guarda con expiración. El cierre de sesión revoca el token en MongoDB. Las contraseñas se guardan mediante scrypt con sal aleatoria.
- El acceso desde un navegador usa un origen permitido, cookies SameSite y comprobación del origen para mutaciones. Activa COOKIE_SECURE en HTTPS.
- La búsqueda usa el índice de texto del servidor y combina filtros explícitos con paginación. El código y el texto se renderizan como texto en React.
- El alcance administrativo incluye revisión de reportes, ocultamiento, auditoría y creación de temas. La asignación de roles se hace por seeder.
- En MongoDB local de un solo nodo, comentario y notificación se escriben en operaciones separadas. Una interrupción entre ambas puede dejar un comentario sin aviso.
- La resolución de un reporte guarda primero su estado y permite al mismo moderador repetir la acción para aplicar el ocultamiento y la auditoría. Una interrupción entre escrituras requiere repetir la petición.
