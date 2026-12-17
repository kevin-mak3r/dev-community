# DevCommunity

[**Abrir la demo interactiva**](https://devcommunity-kevin.pages.dev/) · [Arquitectura](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Pruebas](docs/VERIFICACION.md)

Comunidad para compartir código, discutir decisiones técnicas y organizar publicaciones por temas. El proyecto combina Next.js, React y TypeScript con una API Express y MongoDB.

![Feed con filtros por tema, publicación técnica y vista previa de código](docs/feed-demo.png)

## Qué probar en dos minutos

1. Abre [la conversación sobre índices](https://devcommunity-kevin.pages.dev/?view=post&id=indices). Responde a un comentario y guarda la publicación.
2. Entra en **Guardados** desde la barra de navegación de la misma pestaña. Comprueba que aparece la publicación que acabas de guardar.
3. Edita la biografía de Alex o crea una publicación con código. Revisa la vista previa y pulsa **Publicar ahora**.
4. Usa **Reiniciar** para recuperar el estado inicial.

La demo pública funciona con datos ficticios en memoria. Abrir otro enlace, recargar o cerrar la pestaña reinicia los cambios. No introduzcas información personal. La autenticación, la moderación real y la persistencia requieren la aplicación completa en local.

## Experiencia móvil

| Explorar | Leer y guardar | Perfil |
| --- | --- | --- |
| ![Inicio móvil](docs/inicio-movil.png) | ![Detalle de la publicación](docs/hilo-movil.png) | ![Perfil móvil de Alex](docs/perfil-movil.png) |

## Decisiones técnicas

- **Una interfaz, dos modos.** La exportación estática usa un simulador en memoria. La versión completa consume la API con TanStack Query.
- **Permisos en el servidor.** Express comprueba la sesión y el rol en las operaciones privadas. Las sesiones utilizan cookies HttpOnly.
- **Moderación recuperable.** Una decisión interrumpida permanece en la cola. Repetirla conserva el autor y evita duplicar el registro de auditoría.

[Ver los diagramas de ejecución, moderación y datos](docs/ARCHITECTURE.md) · [Captura del editor](docs/editor.png)

## Ejecutar el proyecto

Para la demo estática necesitas Node 24 y, para el servidor local de este ejemplo, Python 3.

```sh
npm ci
npm run build:demo -w frontend
python -m http.server 3077 --bind 127.0.0.1 --directory frontend/demo-out
```

Abre [localhost en el puerto 3077](http://127.0.0.1:3077/). Para ejecutar la API y la base, sigue la [guía de configuración](docs/SETUP.md). Las pruebas de integración requieren una instancia temporal de MongoDB.

| Verificación | Comando |
| --- | --- |
| Análisis estático | `npm run lint` |
| Compilación completa | `npm run build` |
| Navegación | `npm run test:web` |
| Componentes y simulador | `npm run test:react -w frontend` |
| API con MongoDB temporal | `npm run coverage` |

La [CI](.github/workflows/ci.yml) verifica ambas compilaciones sin publicar archivos. La [guía de la demo](docs/DEMO.md) explica la separación de entornos. Para explorar el modelo consulta [los ejercicios de MongoDB](docs/PRACTICA.md) y [la colección Postman](postman/DevCommunity.postman_collection.json).

## Calidad de la demo pública

Medición de laboratorio del 17 de diciembre de 2026 en la portada de Cloudflare Pages. Las puntuaciones corresponden a una ejecución por dispositivo y pueden variar con la red.

| Lighthouse | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Móvil | 97 | 100 | 100 | 100 | 2,2 s | 0 |
| Escritorio | 100 | 100 | 100 | 100 | 0,5 s | 0,007 |

Probamos nueve vistas a 360, 768 y 1440 píxeles con Edge y axe. El recorrido incluyó crear una publicación y reiniciar la demo. Queda por revisar con lector de pantalla el nombre accesible del botón de perfil señalado por Lighthouse en escritorio. [Alcance de la auditoría](docs/DEMO.md#seguridad-de-la-exportación).

## Licencia

El código se distribuye bajo la [licencia MIT](LICENSE).
