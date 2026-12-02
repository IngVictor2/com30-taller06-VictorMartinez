# COM30 · Taller 09 — Mercado: CRUD contra una API con HttpClient

Aplicación Angular que amplía el repositorio del **Taller 08** con la sección `/mercado`, un CRUD sobre la categoría `groceries` de la API pública <https://dummyjson.com>. Se conservan la Mesa de Ayuda TI, sus rutas y el Parcial 2; la sección nueva se carga de forma diferida y no comparte estado con las solicitudes.

## Ruta y arquitectura

| Ruta | Vista | Carga |
| --- | --- | --- |
| `/mercado` | `ListaMercado` | `loadChildren` hacia `mercado.routes.ts` |
| `/mercado/:id` | `DetalleMercado` | Ruta hija; `id` con `input.required` y `numberAttribute` |

`app.routes.ts` registra `/mercado` con `loadChildren`; el menú principal tiene el enlace **Mercado** con `routerLink` y `routerLinkActive`.

## Decisiones técnicas

- `provideHttpClient()` en `app.config.ts`. Ningún componente inyecta `HttpClient`: `MercadoService` es la única puerta a la API.
- `MercadoService` declara la URL base en una constante, la interfaz `Producto`, `ListaProductos` y `NuevoProducto`, y concentra las lecturas y escrituras.
- El listado usa `httpResource<ListaProductos>(() => ({ url, params }))`. Las signals `busqueda`, `orden` y `limite` alimentan la petición: sin búsqueda se consulta `/products/category/groceries`; con búsqueda, `/products/search`. El orden envía `sortBy=price`, `order` y `limit`.
- `productos` y `reponer` son `computed` sobre el recurso. `reponer` cuenta los productos con `stock < 10`.
- El detalle usa `get<Producto>` tipado y `subscribe` con las signals `cargando`, `errorCarga` y `producto`. Se eligió así porque el `:id` cambia dentro de la misma ruta y conviene reiniciar el estado en cada carga; además, las mutaciones actualizan el producto de forma imperativa.
- Las escrituras usan `post`, `patch` y `delete` tipados. Tras la respuesta, el estado local se actualiza con `agregarAlListado`, `reemplazarEnListado` o `quitarDelListado`.
- `catchError` convierte el `HttpErrorResponse` en un `Error` con el mensaje de `mensajeDeError`: status 0 → «Sin conexión…», 404 → «404 · mensaje de la API», 500 o más → «Error N · El mercado no está disponible…».
- El listado muestra los estados de carga, error, vacío y datos. El detalle muestra carga, error y datos. Un 404 nunca deja la pantalla en blanco.
- Formularios reactivos para el alta y para el stock; `@if`/`@for` con `track`; componentes standalone y signals.

## Endpoints utilizados

| Operación | Petición | Respuesta comprobada |
| --- | --- | --- |
| Listado | `GET /products/category/groceries?limit=0&select=title,price,stock` | 200 · 27 productos |
| Búsqueda | `GET /products/search?q=pepper&limit=0` | 200 · 2 productos |
| Orden | `GET /products/category/groceries?sortBy=price&order=desc&limit=3` | 200 |
| Detalle | `GET /products/26` | 200 · 404 si no existe |
| Alta | `POST /products/add` con `{ title, price, stock, category }` | 201 · id 195 |
| Cambio | `PATCH /products/16` con `{ stock: 20 }` | 200 · registro actualizado |
| Eliminación | `DELETE /products/42` | 200 · `isDeleted: true` |

La API simula las escrituras: responde como si guardara, pero no conserva el cambio. La aplicación actualiza su estado local con la respuesta y una recarga devuelve los 27 productos originales.

## Casos de prueba (tabla B)

| Caso | Acción | Resultado esperado | Obtenido |
| --- | --- | --- | --- |
| C1 | Abrir `/mercado` | Primero «Cargando…»; luego 27 productos. El primero: Apple · 1.99 · stock 8 | Cargó y mostró 27; Apple · $1.99 · stock 8. |
| C2 | Contador «Reponer» (stock < 10) | 3: Apple (8), Eggs (9), Green Chili Pepper (3). Cooking Oil (10) no entra | 3; Cooking Oil (10) quedó fuera. |
| C3 | Buscar «pepper» | 2: Green Bell Pepper (1.29) y Green Chili Pepper (0.99) | 2, con esos precios. |
| C4 | Buscar «zzz» | Mensaje de vacío; no es un error: la API responde 200 con total 0 | Mensaje de vacío; 0 productos y sin error. |
| C5 | Orden: precio descendente, 3 | Protein Powder 19.99 · Fish Steak 14.99 · Beef Steak 12.99 | Esos tres, en ese orden. |
| C6 | Abrir `/mercado/26` | Green Chili Pepper · 0.99 · stock 3 · marcado «Reponer» | Coincidió; mostró la etiqueta «Reponer». |
| C7 | Abrir `/mercado/999` | Status 404; mensaje legible con «Product with id '999' not found» | «404 · Product with id '999' not found» dentro del detalle. |
| C8 | Alta: Guayaba · 2.50 · stock 40 | POST 201 con id 195; el listado muestra 28 productos | 201, id 195; «Alta confirmada» y 28 visibles. |
| C9 | Cambiar stock de Apple (16) a 20 | PATCH 200 con stock 20; «Reponer» pasa a 2 | 200; Apple quedó en 20 y «Reponer» en 2. |
| C10 | Eliminar Water (42) | DELETE 200 con isDeleted: true; el listado vuelve a 27 | 200 con `isDeleted: true`; volvió a 27. |

## Análisis (tabla C)

**A1.** Después del alta de C8, `PATCH /products/195` responde **404** con `Product with id '195' not found`. La API simuló el alta y no la guardó: el id 195 solo existe en el estado local. Si la API persistiera, el servicio seguiría usando el id devuelto por el POST y refrescaría el detalle o el listado después de cada mutación para confirmar el dato del servidor.

**A2.** En el listado, `httpResource` expone `isLoading()`, `error()` y `hasValue()`; la plantilla usa `@if (listado.isLoading())` y `@if (errorListado())`, donde `errorListado` aplica `mensajeDeError`. En el detalle, `get` + `subscribe` alimenta `cargando` y `errorCarga`, que se activan y limpian en `cargar(id)`. Elegí `get` para el detalle porque el `:id` cambia sin salir de la ruta y necesito reiniciar el estado en cada carga y actualizar el producto tras un PATCH o DELETE.

**A3.** Con F12 → Red → Sin conexión, al repetir la carga de C1 el usuario ve **«Sin conexión · No se pudo comunicar con el mercado. Verifique su red.»** y al servicio llega **status 0** (`HttpErrorResponse`). Elegí ese texto porque distingue la falla de red de un 404 o un 500, explica la causa y ofrece una acción con el botón **Reintentar**; la vista no se bloquea.

## Evidencias

- C8, F12 → Red: `POST https://dummyjson.com/products/add` → **201 Created**; la aplicación muestra la respuesta `Guayaba #195 · $2.50 · stock 40` y el listado pasa a 28: [`docs/evidencias/taller09-c8.png`](docs/evidencias/taller09-c8.png).
- C7, F12 → Red: `GET /products/999` → **404** y mensaje «404 · Product with id '999' not found» dentro del detalle: [`docs/evidencias/taller09-c7.png`](docs/evidencias/taller09-c7.png).
- A3 verificado con la red desconectada: mensaje de «Sin conexión» y status 0 en el recurso.
- Informe completo: [`docs/informe/COM30_Taller09_Martinez.pdf`](docs/informe/COM30_Taller09_Martinez.pdf).

## Verificación

- `npm run build` termina sin errores.
- `npm test -- --watch=false` aprueba 50 pruebas.
- Commits del taller: `506458a` (HttpClient y servicio), `74dc0c8` (listado con `httpResource`), `ad4bc12` (`T09: avance`, búsqueda, orden y detalle), `243d75e` (alta, cambio y eliminación) y los commits de documentación e informe.
- Cumplimiento: sin `NgModule`, sin `*ngIf`, sin `HttpClient` en componentes y sin lecturas sin estado de carga o error.

## Cómo ejecutar

Requisitos: Node.js 20 o superior y npm.

```bash
npm install
npm start
```

Abrir <http://localhost:4200/mercado>.

```bash
# compilación de producción
npm run build

# pruebas unitarias
npm test -- --watch=false
```

## Estructura

```text
src/app/
├── app.config.ts                    # provideHttpClient + provideRouter
├── app.routes.ts                    # /mercado con loadChildren
├── app.html                         # menú con el enlace Mercado
└── mercado/
    ├── mercado.routes.ts            # '' → ListaMercado, ':id' → DetalleMercado
    ├── mercado.service.ts           # httpResource, CRUD, errores y estado local
    ├── producto.model.ts            # Producto, ListaProductos, NuevoProducto
    ├── mercado.service.spec.ts      # servicio, mensajes y actualizaciones locales
    ├── lista-mercado/               # listado, filtros, alta, stock y eliminación
    │   ├── lista-mercado.ts
    │   ├── lista-mercado.html
    │   └── lista-mercado.css
    └── detalle-mercado/             # detalle con get + subscribe y 404
        ├── detalle-mercado.ts
        ├── detalle-mercado.html
        ├── detalle-mercado.css
        └── detalle-mercado.spec.ts
```

## Repositorio

<https://github.com/IngVictor2/com30-taller06-VictorMartinez.git>
