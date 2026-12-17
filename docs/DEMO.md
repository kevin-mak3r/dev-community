# DevCommunity · Recorrido para entrevistas

[Abrir la demo pública en Cloudflare Pages](https://devcommunity-kevin.pages.dev/)

La demo utiliza los componentes de la aplicación con datos ficticios en memoria. No hace falta iniciar sesión. Funciona sin un servidor de API y sin MongoDB. Utiliza solo contenido de ejemplo. Recargar o pulsar **Reiniciar** descarta los cambios. Los enlaces a publicaciones creadas durante la sesión son temporales.

## Recorrido de dos minutos

1. Abre **Abrir conversación**. Examina la consulta de MongoDB y responde al comentario sobre índices.
2. Guarda la publicación y comprueba el resultado en **Guardados**. Prueba el filtro **Frontend** desde Inicio.
3. En **Ver mi perfil** puedes editar la biografía de Alex y consultar sus publicaciones.
4. Pulsa **Publicar**, selecciona un tema y añade un fragmento de código. Revisa la vista previa antes de publicarlo.
5. Pulsa **Reiniciar** para regresar a los datos iniciales.

La cuenta simulada es un miembro. Autenticación, permisos reales, auditoría, moderación administrativa y persistencia se prueban con la aplicación completa. La búsqueda de demostración filtra texto en memoria y no reproduce la clasificación del índice de MongoDB.

## Ejecutar en local

Desde la raíz, con Node 24 y Python 3 disponibles, ejecuta

```sh
npm ci
npm run build:demo -w frontend
python -m http.server 3077 --bind 127.0.0.1 --directory frontend/demo-out
```

Abre [la demo local](http://127.0.0.1:3077/). La compilación establece NEXT_PUBLIC_DEMO solo para el proceso de exportación. El directorio frontend/demo-out está excluido de Git. La CI compila el sitio sin publicarlo.

## Alojamiento gratuito evaluado

| Opción | Uso posible | Límites relevantes |
| --- | --- | --- |
| [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) | Primera opción para la exportación estática | 500 compilaciones mensuales. Conviene publicar únicamente el contenido de frontend/demo-out. |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Alternativa para un portafolio personal | Uso personal y no comercial. |
| [Render Free](https://render.com/docs/free) y [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) | API Express y MongoDB para una futura prueba completa | Render comparte 750 horas gratuitas mensuales por espacio y suspende servicios tras 15 minutos inactivos. Atlas limita el almacenamiento a 0,5 GB. |

Se publicó únicamente la exportación estática por carga directa, sin vincular GitHub. Evita el arranque en frío de la API y no consume las horas compartidas con otros proyectos. Antes de habilitar un backend público hay que revisar las cuotas disponibles, el origen HTTPS, las cookies y los permisos de la base. La política de seguridad permite scripts locales y los bloques de arranque identificados por hash en cada compilación.

## Seguridad de la exportación

La revisión del 17 de diciembre de 2026 comparó la portada y 24 recursos públicos de JavaScript, CSS y SVG con sus hashes locales. Gitleaks no detectó secretos en la exportación. Las pruebas no registraron llamadas a la API ni a otros orígenes.

El [proceso de compilación](../frontend/build-demo.mjs) genera las cabeceras de Pages con los hashes de los scripts en línea. La política restringe las conexiones al propio origen, bloquea los marcos y permite estilos en línea. Se comprobaron además el bloqueo de interpretación de tipos MIME, la política de referencia y las restricciones de cámara, micrófono y ubicación. Al actualizar la demo conserva el archivo _headers generado en la misma compilación.

La revisión se limita a la demo estática. No cubre la instalación privada de Express, MongoDB ni las credenciales de servicios externos.
