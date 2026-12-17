# Verificación local

Con Node 24, ejecuta `npm ci`, `npm run lint`, `npm run build` y `npm run test:web`. La prueba web independiente instrumenta la navegación. La suite React se ejecuta por separado.

Para la API usa un MongoDB temporal, sin montar el volumen de desarrollo. En PowerShell ejecuta desde la raíz

```powershell
$id = docker run --rm -d -p 127.0.0.1::27017 --tmpfs /data/db mongo:8.0
if ($LASTEXITCODE) { throw "MongoDB no arrancó" }
try {
  $port = docker port $id 27017/tcp
  $env:TEST_MONGODB_URI = "mongodb://$port/"
  npm run coverage
  if ($LASTEXITCODE) { throw "Falló la cobertura" }
  npm run load
} finally {
  Remove-Item Env:TEST_MONGODB_URI -ErrorAction SilentlyContinue
  docker stop $id
}
```

La CI mide los módulos cargados en backend/src y exige 95 % de líneas y 85 % de ramas. El arranque y las semillas no se contabilizan si no se importan. La carga usa otra base aleatoria local, la inicializa con temas y la elimina al terminar. Ejecuta 72 lecturas por nivel de concurrencia sobre publicaciones, temas, etiquetas y búsqueda. No representa producción ni tráfico sostenido.

## Moderación

PATCH /api/moderation/reports/:id reserva una decisión en pendingAction. Si falla la ocultación o el registro de auditoría, el reporte continúa abierto. Un moderador debe repetir la misma acción desde la cola. Una acción incompatible devuelve 409. Se conserva el autor de la decisión original y un índice único evita dos eventos por reporte. Puede haber un intervalo con contenido oculto y reporte abierto. El sistema no ejecuta una transacción multidocumento ni recupera automáticamente resoluciones antiguas incompletas.

## Postman

Importa [la colección](../postman/DevCommunity.postman_collection.json) y crea variables locales email y password con una cuenta de demostración. Configura role como member, moderator o admin. Usa el gestor de cookies habilitado y un perfil de pruebas sin sesiones previas. Ejecuta las 16 solicitudes en orden sobre localhost con datos de demostración, incluido el perfil elena_ts. La última comprueba que la sesión quedó revocada. No exportes valores privados.

## Docker

La API y la web se ejecutan como usuario node con capacidades retiradas y sin elevación de privilegios. Para repetir el análisis de imágenes locales usa `trivy image --image-src docker --scanners vuln --severity HIGH,CRITICAL devcommunity-api` y repite con devcommunity-web y mongo:8.0. Los resultados dependen del digest y de la fecha de la base de vulnerabilidades.

## React, accesibilidad y carga sostenida

Ejecuta `npm run test:react -w frontend` desde la raíz. Vitest instrumenta app y components e impone 70 % en líneas, sentencias, ramas y funciones. Las pruebas usan respuestas simuladas. Para validar el comportamiento real repite en navegador a 360, 768 y 1440 px. Incluye inicio, presentación, búsquedas, temas, perfiles, publicación, acceso, registro, guardados, notificaciones, moderación y edición de perfil y publicaciones. Revisa los controles de teclado y el contraste. Las verificaciones automáticas no certifican conformidad WCAG.

Con una API de prueba local que contenga publicaciones, ejecuta `node scripts/sustained.mjs http://127.0.0.1:4000` ajustando el puerto de la instancia aislada. Envía 90 lotes de seis lecturas cada dos segundos. Evita compartir esa instancia con otras pruebas durante la medición.

## MongoDB local

La imagen devcommunity-mongo:phase6 conserva mongod 8.0.38 y mongosh. Se ejecuta con UID 999 y requiere un volumen escribible por ese usuario. Reconstruye con `docker compose build --pull --no-cache mongodb` para renovar los parches de Ubuntu. Revisa la imagen con `trivy image --image-src docker --scanners vuln --severity HIGH,CRITICAL devcommunity-mongo:phase6`. Los resultados del servidor no se aplican a las utilidades externas ni al servicio efímero de CI.

Para respaldos posteriores usa las herramientas de MongoDB por separado. Desde una terminal con mongodump instalado, usa `mongodump --host 127.0.0.1 --port 27018 --username USUARIO_ADMIN --authenticationDatabase admin --gzip --archive=RUTA_PRIVADA`. Sustituye los marcadores por el nombre de administrador y una ruta nueva fuera de Git. Introduce la contraseña cuando la herramienta la pida. El archivo comprimido contiene datos privados y no está cifrado. Restaura primero en una instancia temporal vacía con mongorestore, verifica el recuento y compara dbHash de devcommunity_db sin escrituras simultáneas.
