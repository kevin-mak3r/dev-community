# Verificación local

Con Node 24, ejecuta `npm ci`, `npm run lint`, `npm run build` y `npm run test:web`. La prueba web instrumenta el módulo de navegación. La cobertura de componentes visuales queda fuera de esta métrica.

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
