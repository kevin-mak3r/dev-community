# Aprender MongoDB

MongoDB almacena documentos en colecciones. BSON es el formato binario de esos documentos y admite tipos como fecha y ObjectId. MongoDB asigna un ObjectId a `_id` cuando no proporcionas uno. Las referencias guardan identificadores de otros documentos. Los objetos y arreglos embebidos forman parte del documento que los contiene.

Mongoose es un ODM, un mapeador de objetos y documentos. Un esquema declara formas, validaciones y referencias. El modelo ejecuta consultas con el driver de MongoDB. La API valida entradas con Zod antes de entregar valores a Mongoose. Una escritura directa desde Compass omite esa capa de aplicación.

Un índice reduce el trabajo de consultas compatibles a cambio de espacio y de mantenimiento en cada escritura. Prueba `db.posts.find({ hidden: false }).sort({ createdAt: -1, _id: -1 }).explain("executionStats")` en la base de aplicación. Revisa `totalKeysExamined` y `totalDocsExamined` para ver cuánto exploró MongoDB.

Una agregación transforma documentos por etapas. Por ejemplo, `$match` filtra, `$unwind` emite una fila por elemento de un arreglo y `$group` resume las filas. La guía de Compass incluye un ejercicio completo.
