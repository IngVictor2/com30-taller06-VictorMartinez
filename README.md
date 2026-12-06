# COM30 · Taller 10 — Inventario con acceso restringido: token, interceptor y guard

Aplicación Angular que agrega la sección `/taller10` al repositorio de la Mesa de Ayuda TI. El ingreso usa Reactive Forms, la sesión se conserva en una signal y en `localStorage`, un interceptor funcional adjunta el token a las rutas protegidas, un guard impide abrir el inventario sin sesión y un 401 cierra la sesión y vuelve al ingreso con el mensaje del servidor. Se conservan las secciones anteriores: solicitudes, estadísticas, mercado y parcial 2.

## Rutas

| Ruta | Vista | Protección | Carga |
| --- | --- | --- | --- |
| `/taller10` | Redirección a `ingreso` | — | `loadChildren` |
| `/taller10/ingreso` | `Ingreso` | — | `loadComponent` |
| `/taller10/inventario` | `Inventario` | `autenticadoGuard` | `loadComponent` |

`app.routes.ts` registra `/taller10` con `loadChildren`; `taller10.routes.ts` define las rutas hijas. El menú principal incluye el enlace **Taller 10** con `routerLink` y `routerLinkActive`.

## Sesión (R1)

`SesionService` declara una signal privada `datos` y expone `usuario`, `token` y `estaAutenticado` con `computed`. Al iniciar sesión guarda la respuesta completa en `localStorage` bajo la clave `taller10-sesion`; `cerrar()` borra la signal y la entrada de `localStorage`. Al recargar, el constructor lee la sesión guardada, por lo que un F5 conserva la sesión.

## Ingreso (R2)

El formulario es reactivo y no usa `ngModel`: `username` es obligatorio y `password` es obligatorio con mínimo 6 caracteres. El botón **Entrar** queda deshabilitado mientras el formulario es inválido o hay una petición en curso. Un 400 del servidor se muestra en el formulario con el mensaje recibido. Al autenticarse navega a `?volver=` si existe, o a `/taller10/inventario`.

## Interceptor (R3)

`tokenInterceptor` es un `HttpInterceptorFn` registrado con `provideHttpClient(withInterceptors([...]))`. Solo clona la petición y agrega `Authorization: Bearer <token>` cuando la URL contiene `/auth/` y no es `/auth/login`. Ningún servicio ni componente escribe la cabecera a mano. `sesionExpiradaInterceptor` observa los 401 de esas rutas, cierra la sesión y navega al ingreso con `motivo`.

## Guard (R4)

`autenticadoGuard` es un `CanActivateFn`. Si `estaAutenticado()` es verdadero devuelve `true`; si no, devuelve un `UrlTree` a `/taller10/ingreso` con `queryParams: { volver: estado.url }`. El guard protege la navegación del cliente; el servidor sigue siendo la frontera de seguridad.

## Inventario (R5)

`Inventario` usa `httpResource<ListaProductos>(() => ({ url: 'https://dummyjson.com/auth/products/category/groceries', params: { limit: 0, select: 'title,price,stock' } }))`. La plantilla muestra los estados de carga, error y datos. `productos`, `total` y `reponer` son `computed`; `reponer` cuenta los productos con `stock < 10`. La cabecera muestra el nombre del usuario y los botones **Recargar** y **Salir**.

## Manejo del 401 (R6)

Si una petición a `/auth/` distinta de `/auth/login` responde 401, `sesionExpiradaInterceptor` llama a `cerrar()`, extrae el mensaje del cuerpo (`error.error.message`) y navega a `/taller10/ingreso` con `motivo`. El ingreso muestra ese mensaje en un `role="alert"`; la pantalla nunca queda en blanco.

## Endpoints y usuarios

| Operación | Petición | Respuesta |
| --- | --- | --- |
| Ingreso | `POST /auth/login { username, password, expiresInMins }` | 200 · usuario, `accessToken`, `refreshToken` |
| Ingreso inválido | La misma con clave incorrecta | 400 · `Invalid credentials` |
| Inventario | `GET /auth/products/category/groceries?limit=0&select=title,price,stock` | 200 · 27 productos |
| Inventario sin token | La misma sin `Authorization` | 401 · `Access Token is required` |
| Inventario con token vencido | La misma con un token expirado | 401 · `Token Expired!` |

Usuarios de prueba: `emilys / emilyspass` y `michaelw / michaelwpass`.

## Tabla B — Casos de prueba

| Caso | Acción | Resultado esperado | Obtenido |
| --- | --- | --- | --- |
| C1 | Sin sesión, abrir `/taller10/inventario` | Redirige a `/taller10/ingreso?volver=%2Ftaller10%2Finventario`; en F12 > Red no hay petición a `/auth/products` | Redirigió a `ingreso?volver=%2Ftaller10%2Finventario`; el guard cortó la navegación y no se registró la petición. |
| C2 | `emilys` con clave `12345` y luego `123456` | Con 5 caracteres el botón sigue deshabilitado y no sale petición; con 6 se habilita | Con `12345` el botón siguió deshabilitado y no hubo POST; al agregar el sexto carácter se habilitó. |
| C3 | Ingresar `emilys / 123456` | POST 400; mensaje `Invalid credentials`; sigue en ingreso | POST 400; mostró `Invalid credentials` y permaneció en `/taller10/ingreso`. |
| C4 | Ingresar `emilys / emilyspass` | 200; la cabecera muestra `Emily Johnson` y abre `/taller10/inventario` | 200; mostró `Sesión de Emily Johnson` y navegó al inventario. |
| C5 | Inventario | GET con `Authorization: Bearer eyJ.`; 27 productos; `Reponer` 3: Apple (8), Eggs (9), Green Chili Pepper (3); Cooking Oil (10) no entra | GET 200 con `Authorization: Bearer eyJ...`; 27 productos; `3 por reponer`: Apple (8), Eggs (9), Green Chili Pepper (3); Cooking Oil (10) quedó Disponible. |
| C6 | F5 en `/taller10/inventario` | La sesión sigue; 27 productos sin volver a ingresar | Tras F5 siguió la sesión y cargaron los 27 productos sin pasar por el ingreso. |
| C7 | Encabezados del POST `/auth/login` | Sin `Authorization`: el interceptor no la agrega al ingreso | El POST no llevó `Authorization`; el interceptor solo actúa en `/auth/` distintas de `/auth/login`. |
| C8 | Pulsar **Salir** y abrir `/taller10/inventario` | La sesión desaparece de `localStorage`; redirige al ingreso como C1 | `Salir` borró `taller10-sesion` y llevó al ingreso; al abrir el inventario volvió a `ingreso?volver=`. |
| C9 | Ingresar con `expiresInMins: 1`; pasado el minuto, recargar el inventario | GET 401 `Token Expired!`; la sesión se cierra y el ingreso muestra ese mensaje | GET 401 `Token Expired!`; la sesión se borró y la URL quedó `/taller10/ingreso?motivo=Token%20Expired!` con el mensaje visible. |
| C10 | Ingresar `michaelw / michaelwpass` | Cabecera `Michael Williams`; `Reponer` 3 (los mismos productos) | Mostró `Sesión de Michael Williams`; 27 productos y los mismos 3 por reponer (Apple, Eggs, Green Chili Pepper). |

Casos límite: C2 prueba el borde de la validación (5 y 6 caracteres); C5 deja fuera el stock 10 porque la condición es estricta; C7 comprueba que el token no viaja al ingreso; C9 es un error del servidor que debe verse como mensaje, nunca como pantalla en blanco.

## Tabla C — Análisis y conclusiones

**A1.** La cabecera de C5 empieza `Bearer eyJhbGciOiJIU` (20 caracteres). El POST de C7 no la lleva porque `esRutaProtegida` exige `/auth/` y excluye `/auth/login`; el interceptor hace `next(req)` sin clonar cuando la URL no es protegida. Si se agregara el token a toda petición, viajaría también a APIs de terceros y quedaría expuesto a fugas y suplantación.

**A2.** Sin token, `GET https://dummyjson.com/auth/products/category/groceries` responde **401** con `{"message":"Access Token is required"}`. El guard solo impide activar la ruta en el cliente y redirige con `?volver=`; el servidor es quien valida el Bearer y protege los datos. El guard no basta porque el cliente es controlable y la API se puede llamar directamente.

**A3.** `npx ng build` termina sin errores; la salida queda en `dist/taller06/browser` y el paquete inicial pesa **408.79 kB** (103.44 kB estimados de transferencia). Un servidor de archivos estáticos sin configuración devuelve **404** al recargar `/taller10/inventario`, porque no existe ese archivo; se resuelve con un fallback SPA a `index.html` (Nginx `try_files`, Netlify, Firebase) o con `withHashLocation()` (`/#/taller10/inventario`), que funciona sin configurar pero pierde URLs limpias.

**Conclusión.** El interceptor funcional adjunta el token solo a `/auth/` protegidas; el guard mejora la experiencia pero la seguridad real está en el servidor; C5 y C9 confirman 200 con Bearer y 401 con cierre de sesión y mensaje visible, sin pantalla en blanco.

## Evidencias

- C5, F12 > Red: `GET https://dummyjson.com/auth/products/category/groceries?limit=0&select=title,price,stock` → **200 OK** y, en Encabezados de solicitud, `Authorization: Bearer eyJ...`: [`docs/evidencias/c5-red-200-authorization.png`](docs/evidencias/c5-red-200-authorization.png).
- C9, F12 > Red: `GET` con token vencido → **401 Unauthorized** y `{"message":"Token Expired!"}`; el ingreso muestra `Token Expired!`: [`docs/evidencias/c9-401-token-expired.png`](docs/evidencias/c9-401-token-expired.png).
- Informe completo: [`docs/informe/COM30_Taller10_Martinez.pdf`](docs/informe/COM30_Taller10_Martinez.pdf).

## Verificación

- `npx ng build` termina sin errores. Salida: `dist/taller06/browser`; paquete inicial **408.79 kB** (103.44 kB estimados de transferencia).
- `npm test -- --watch=false`: **51 pruebas aprobadas en 10 archivos**.
- Commits `T10`: rutas y sesión, ingreso, interceptor e inventario, `T10: avance`, guard y 401, documentación e informe.
- Sin `HttpClient` en componentes, sin `Authorization` escrita a mano, guard e interceptor funcionales, sin `NgModule` ni `*ngIf` en código nuevo, y sin clave ni token impresos en consola.

## Cómo ejecutar

Requisitos: Node.js 20 o superior y npm.

```bash
npm install
npm start
```

Abrir <http://localhost:4200/taller10/ingreso>.

```bash
# compilación de producción
npm run build

# pruebas unitarias
npm test -- --watch=false
```

## Estructura

```text
src/app/
├── app.config.ts                    # provideHttpClient + withInterceptors
├── app.routes.ts                    # /taller10 con loadChildren
├── app.html                         # menú con el enlace Taller 10
└── taller10/
    ├── taller10.routes.ts           # ingreso e inventario
    ├── sesion.service.ts            # signal privada, computed y localStorage
    ├── interceptores.ts             # tokenInterceptor y sesionExpiradaInterceptor
    ├── guards.ts                    # autenticadoGuard
    ├── producto.model.ts            # Producto y ListaProductos
    ├── ingreso/                     # Reactive Forms y mensaje del 400
    │   ├── ingreso.ts
    │   ├── ingreso.html
    │   └── ingreso.css
    └── inventario/                  # httpResource, estados, total y reponer
        ├── inventario.ts
        ├── inventario.html
        └── inventario.css
```

## Repositorio

<https://github.com/IngVictor2/com30-taller06-VictorMartinez.git>
