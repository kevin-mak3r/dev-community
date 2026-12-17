# DevCommunity

DevCommunity es una comunidad de desarrollo con un frontend Next.js, una API Express y MongoDB. Consulta [Preparación local](docs/SETUP.md) para configurar las credenciales de aplicación, arrancar los servicios y ejecutar las pruebas. Consulta las [pruebas y verificaciones](docs/VERIFICACION.md).

## Demo para reclutadores

[Explora el recorrido de dos minutos y las instrucciones de ejecución](docs/DEMO.md). Prueba el feed, los hilos y los perfiles con una cuenta ficticia, sin registro ni conexión a MongoDB.

![Feed de la demo de DevCommunity](docs/feed-demo.png)

[Vista móvil del perfil](docs/perfil-movil.png)

Los ejemplos de esta guía usan una colección de práctica independiente del modelo de la aplicación.

## MongoDB local

Con Docker Desktop en modo de contenedores Linux, ejecuta estos comandos desde la raíz del proyecto en PowerShell. Usa una contraseña local exclusiva para el proyecto.

```powershell
$env:DEVCOMMUNITY_MONGO_USER = 'devcommunity_admin'
$env:DEVCOMMUNITY_MONGO_PASSWORD = Read-Host 'Contraseña local de MongoDB' -MaskInput
docker compose up -d --wait mongodb
docker compose ps
```

Si tu versión de PowerShell no admite `-MaskInput`, usa PowerShell 7 para este ejemplo. En MongoDB Compass, crea una conexión a `127.0.0.1:27018` y selecciona autenticación por usuario y contraseña. Usa las credenciales anteriores y configura `admin` como base de autenticación.

El volumen `devcommunity_mongodb-data` conserva los documentos al recrear el contenedor. Las variables de inicialización crean el usuario solo cuando el volumen está vacío. Para detener el servicio conservando los datos, ejecuta `docker compose stop mongodb`.

## Documentos y colecciones

MongoDB organiza datos en bases de datos y colecciones. Una colección contiene documentos BSON, con campos que pueden incluir arreglos, objetos anidados, fechas e identificadores. Cada documento tiene un campo `_id` único dentro de su colección.

Por ejemplo, los enlaces de un perfil pueden vivir dentro del mismo documento si se leen y actualizan junto con ese perfil. Esta estructura permite recuperar ambos datos en una consulta y actualizar un documento de forma atómica. En una base relacional, esos enlaces podrían estar en una tabla relacionada y recuperarse mediante un JOIN. Conviene usar documentos separados cuando un conjunto de datos crece continuamente o tiene un ciclo de vida propio. Los índices ayudan a buscar y ordenar por los campos usados en las consultas frecuentes.

## Consultas en MongoDB Compass

Abre el shell integrado de Compass y ejecuta estas consultas en la base de práctica. El primer comando de escritura crea o actualiza dos documentos con identificadores fijos, así puedes repetir el ejercicio.

```javascript
use devcommunity_practica

db.perfiles.updateOne(
  { _id: "ejemplo-ana" },
  { $set: { nombre: "Ana", habilidades: ["Node.js", "MongoDB"], activo: true } },
  { upsert: true }
)
db.perfiles.updateOne(
  { _id: "ejemplo-luis" },
  { $set: { nombre: "Luis", habilidades: ["Node.js"], activo: false } },
  { upsert: true }
)

db.perfiles.find(
  { activo: true, habilidades: "MongoDB" },
  { _id: 0, nombre: 1, habilidades: 1 }
).sort({ nombre: 1 })

db.perfiles.aggregate([
  { $unwind: "$habilidades" },
  { $group: { _id: "$habilidades", perfiles: { $sum: 1 } } },
  { $sort: { perfiles: -1, _id: 1 } }
])
```

En la pestaña Documents de Compass, también puedes pegar `{ "activo": true, "habilidades": "MongoDB" }` en Filter y `{ "_id": 0, "nombre": 1, "habilidades": 1 }` en Project. El filtro encuentra a Ana. La agregación cuenta dos perfiles para Node.js y uno para MongoDB.

## Integración de Mongoose con Node.js

Mongoose usa el driver de MongoDB para abrir una conexión desde Node.js. Sus esquemas definen los tipos y validaciones que aplica la aplicación, y los modelos exponen operaciones como `find` y `create`. La validación de Mongoose se aplica a través del modelo. Compass accede directamente a MongoDB y puede escribir datos sin pasar por esa validación.

Ejemplo educativo para un proyecto que ya tenga Mongoose instalado y reciba la URI de conexión mediante `MONGODB_URI`. La URI debe seleccionar `devcommunity_practica` e incluir `authSource=admin` con las credenciales locales codificadas para URL.

```javascript
const mongoose = require("mongoose");

const perfilSchema = new mongoose.Schema({
  _id: String,
  nombre: { type: String, required: true },
  habilidades: [String],
  activo: Boolean,
});

const Perfil = mongoose.model("Perfil", perfilSchema, "perfiles");

async function consultarPerfiles() {
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const perfiles = await Perfil.find({ activo: true }).lean();
    console.log(perfiles);
  } finally {
    await mongoose.disconnect();
  }
}

consultarPerfiles().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
```

En un servidor HTTP, se espera a que la conexión esté lista antes de aceptar peticiones y se reutiliza durante la vida del proceso.

[Pruebas, carga, moderación y colección de Postman](docs/VERIFICACION.md)
