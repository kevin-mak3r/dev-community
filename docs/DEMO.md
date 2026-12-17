# DevCommunity · Recorrido para entrevistas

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

Para la primera visita de un reclutador conviene la demo estática. Evita el arranque en frío de la API y no consume las horas compartidas con otros proyectos. Antes de habilitar un backend público hay que revisar las cuotas disponibles, el origen HTTPS, las cookies y los permisos de la base. Esta evaluación no reserva recursos.
