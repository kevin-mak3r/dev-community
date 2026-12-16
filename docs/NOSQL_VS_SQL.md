# NoSQL y SQL

En un diseño relacional, publicaciones, fragmentos y etiquetas suelen distribuirse en tablas relacionadas por claves. Un JOIN reconstruye la vista. MongoDB puede guardar los fragmentos en el mismo documento de publicación, conservando su orden y permitiendo actualizarlos junto con el texto en una sola operación atómica.

El tamaño y la frecuencia de acceso orientan el modelado. Los fragmentos son pocos, mientras que un hilo puede tener muchas respuestas. DevCommunity embebe los primeros y consulta las segundas de forma paginada con referencias e índices. Una base relacional ofrece claves foráneas declarativas. En este diseño, la API comprueba la pertenencia entre comentario y publicación antes de crear una respuesta.
