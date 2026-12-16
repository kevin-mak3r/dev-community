# MongoDB Compass

Conecta Compass a `127.0.0.1:27018`. Para inspeccionar el proyecto con el usuario de aplicación, configura `devcommunity_db` como base de autenticación. Para los ejercicios, usa un usuario con permiso sobre `devcommunity_practica`. Los ejercicios tienen su propia colección y no afectan las publicaciones.

Abre el shell de Compass y ejecuta los comandos en orden. El último solo elimina el documento que acabas de crear mediante su ObjectId.

```javascript
use devcommunity_practica
const practica = db.perfiles.insertOne({ nombre: "Ana", habilidades: ["MongoDB"], activo: true })
db.perfiles.find({ activo: true }, { nombre: 1, habilidades: 1 })
db.perfiles.updateOne({ _id: practica.insertedId }, { $addToSet: { habilidades: "Node.js" } })
db.perfiles.aggregate([
  { $match: { activo: true } },
  { $unwind: "$habilidades" },
  { $group: { _id: "$habilidades", total: { $sum: 1 } } },
  { $sort: { total: -1, _id: 1 } }
])
db.perfiles.deleteOne({ _id: practica.insertedId })
```

En la pestaña Documents, pega `{ "activo": true }` en Filter. En Aggregations, puedes agregar cada etapa del ejemplo para inspeccionar los resultados intermedios.
