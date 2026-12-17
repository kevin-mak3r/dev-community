# Preparación local

Usa Node.js 22 actualizado, npm y Docker Desktop en modo Linux. Crea `.env` a partir de `.env.example` y completa las credenciales locales. Utiliza contraseñas distintas para el administrador y la aplicación. En la URI, codifica los caracteres reservados del usuario y de la contraseña. Usa `mongodb://usuario:contraseña@127.0.0.1:27018/devcommunity_db?authSource=devcommunity_db` como patrón para `MONGODB_URI`. En `MONGODB_DOCKER_URI`, sustituye el host por `mongodb:27017`.

```powershell
docker info --format '{{.ServerVersion}}'
docker compose up -d --wait mongodb
docker compose exec -T mongodb mongosh --quiet --file /opt/devcommunity/mongo-app-user.js
npm ci
```

El script de usuario usa las credenciales del contenedor y conserva los usuarios existentes. Si ya habías arrancado MongoDB antes de incorporar el script, vuelve a ejecutar `docker compose up -d --wait mongodb` para aplicar el montaje. Mantén las credenciales de administrador originales si reutilizas el volumen.

En una terminal con Node.js 22, ejecuta la API y en otra inicia el frontend. Usa `localhost` en ambas URL para que el navegador envíe la cookie en las peticiones a la API.

```powershell
node --env-file=.env node_modules/tsx/dist/cli.mjs watch backend/src/server.ts
npm run dev -w frontend
```

Abre `http://localhost:3000`. La API carga los temas iniciales al arrancar. Para habilitar el panel de administración, registra una cuenta y asigna el rol desde una terminal de administración del proyecto.

```powershell
$env:DEVCOMMUNITY_ADMIN_USERNAME = 'tu-usuario'
node --env-file=.env node_modules/tsx/dist/cli.mjs backend/src/seed.ts
Remove-Item Env:DEVCOMMUNITY_ADMIN_USERNAME
```

También puedes construir y levantar ambos servicios con Docker tras crear el usuario de aplicación.

```powershell
docker compose -f compose.yaml -f compose.app.yaml up -d --build --wait
```

Verifica con `npm run lint`, `npm run build` y `npm test`. Para la prueba con MongoDB, define `TEST_MONGODB_URI` contra una instancia de pruebas. La prueba crea una base de nombre aleatorio. Usa una instancia desechable para ejecutar la prueba, porque los datos quedan en esa instancia.

## Configuración local de seguridad

WEB_ORIGIN debe ser el origen exacto del frontend sin ruta ni barra final. Para HTTPS configura COOKIE_SECURE=true. La carga de datos de demostración se bloquea con NODE_ENV=production y exige una contraseña de 12 a 128 caracteres. Usa una base aislada para las pruebas.
