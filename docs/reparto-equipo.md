# Reparto del equipo · Proyecto "Primeros Pasos" (Labs 02 al 08)

Integrantes: **Sarah, Melany, Melanie y Hillary**. El trabajo tiene dos partes:

- **Parte A · Código del Lab 08:** cada archivo nuevo o modificado del Lab 08 tiene una sola dueña. Ella lo entiende, lo prueba y lo explica.
- **Parte B · Verificación de los Labs 02 al 07:** cada una revisa los laboratorios que **construyó otra**, con una lista de pruebas concreta. Una persona distinta mira el trabajo con ojos nuevos y se encuentran errores que la autora no ve.

| | Parte A · Lab 08 (dueña del código) | Parte B · Verifica (lab de otra) | Su propio lab (la revisan otras) |
|---|---|---|---|
| **Sarah** | Base de datos, usuarios y sesiones | **Lab 06** (de Melany) | Lab 07 |
| **Melany** | Servidor: CRUD de guías, errores, configuración | **Lab 07** (de Sarah) | Lab 05 y Lab 06 |
| **Melanie** | Panel con tabla dinámica y Fetch API | **Lab 02 y Lab 03** (de Hillary) | Lab 04 |
| **Hillary** | Contacto, cuestionario, README y pruebas | **Lab 04 y Lab 05** (de Melanie y Melany) | Lab 02 y Lab 03 |

---

## Parte A · Código del Lab 08 (un archivo, una dueña)

| Dueña | Archivos |
|---|---|
| **Sarah** | `sql/01-crear-base.sql`, `sql/02-esquema.sql`, `db.js`, `scripts/init-db.js`, `controllers/authController.js`, `controllers/perfilController.js` |
| **Melany** | `controllers/fichasController.js`, `controllers/imagenController.js`, `server.js`, `middleware/errorHandler.js`, `middleware/asincrono.js`, `middleware/validar.js`, `package.json`, `scripts/crear-env.js`, `.env.example` |
| **Melanie** | `public/panel.html`, `public/js/panel.js` |
| **Hillary** | `controllers/contactoController.js`, `docs/cuestionario-lab08.md`, `README.md`, `postman/`, `data/seed.js` (coordinar con las demás, ver pendientes) |

**Qué debe poder explicar y mostrar cada una**

- **Sarah:** el diagrama de tablas y sus restricciones (`PRIMARY KEY`, `UNIQUE`, `NOT NULL`, `CHECK`, llaves foráneas); para qué sirve el Pool (`db.js`); por qué `INSERT` de usuarios captura el error `23505` y responde 409. *Demostración:* registrarse, iniciar sesión, reiniciar el servidor y seguir con la sesión abierta (vive en la tabla `session`).
- **Melany:** los 5 endpoints CRUD y el SQL de cada uno (`$1, $2, …`); por qué el `ORDER BY` sale de la lista `ORDENES` y no del usuario; qué hace `asincrono.js` y por qué Express 4 lo necesita. *Demostración:* ejecutar Postman (47 peticiones) y luego probar `?q=' OR 1=1;--`.
- **Melanie:** cómo la tabla se actualiza sin recargar: cada acción hace `fetch` (GET, POST, PUT o DELETE) y vuelve a llamar a `cargarMias()`. *Demostración:* crear, editar, subir foto y eliminar una guía con la pestaña *Network* abierta.
- **Hillary:** las 3 respuestas del cuestionario (inyección SQL, Pool, CORS); cómo se levanta el proyecto desde cero con el README. *Demostración:* enviar un mensaje de contacto y verlo en el panel y con `psql` en la tabla `mensajes`.

**Cómo trabajar con Git (Lab 01)**

1. Una sola persona sube el proyecto completo a GitHub en `main` (primer commit).
2. Cada una crea su rama (`feature/sarah`, `feature/melany`, `feature/melanie`, `feature/hillary`) y hace commits **solo sobre sus archivos**. Así no hay conflictos.
3. Revisión de Pull Request en círculo: **Hillary → Sarah → Melany → Melanie → Hillary** (la que aparece primero revisa el PR de la siguiente). Nadie aprueba su propio PR.

---

## Parte B · Verificación de los Labs 02 al 07

Cómo se trabaja: levantar el proyecto (README), recorrer la lista de su lab y anotar cada problema en la tabla de hallazgos del final. La dueña del lab corrige; quien verificó vuelve a comprobar.

### Lab 02 · Formularios y CSS · verifica **Melanie** (autora: Hillary)
- [ ] En `contacto.html` y `panel.html`, enviar el formulario vacío: se marcan los campos inválidos y **no sale ninguna petición** en *Network* (usan `checkValidity()`).
- [ ] **Hallazgo ya detectado:** `login.html` tiene `novalidate` y `login.js` no usa `checkValidity()`: el inicio de sesión solo revisa que no esté vacío y el **registro** envía todo al servidor sin validar en el navegador (el servidor sí responde 400). Para que el Lab 02 se vea en estos formularios, validar con `checkValidity()` como en `contacto.js` (y probar correo inválido y contraseña corta).
- [ ] Probar correo mal escrito, texto demasiado corto (`minlength`) y demasiado largo (`maxlength`).
- [ ] Cada `label for` coincide con el `id` de su campo; hacer clic en la etiqueta enfoca el campo.
- [ ] Los campos usan el tipo correcto (`email`, `number`, `password`) y `autocomplete` donde corresponde.
- [ ] Con las herramientas de desarrollo → *Computed*, mostrar el **modelo de caja** (margin, border, padding, content) de una tarjeta de formulario.
- [ ] **Hallazgo ya detectado:** `public/css/styles.css` no tiene la regla propia `*, *::before, *::after { box-sizing: border-box; }` (hoy lo aplica Bootstrap). Para que el Lab 02 quede explícito, agregarla con un comentario "Lab 02".
- [ ] Los mismos datos inválidos, enviados a la API con Postman, responden 400 (se valida también en el servidor).

### Lab 03 · Responsive con Flexbox, Grid y Bootstrap · verifica **Melanie** (autora: Hillary)
- [ ] Las 8 páginas `.html` tienen `<meta name="viewport">` (ya revisado: sí).
- [ ] Abrir cada página a 360 px, 768 px y 1200 px: no hay desplazamiento horizontal, el menú se vuelve hamburguesa y las tarjetas se reacomodan.
- [ ] Señalar en `styles.css` un uso de **Flexbox**, uno de **Grid** y un `@media` (el archivo tiene 4 consultas `@media`).
- [ ] Señalar en `index.html` la cuadrícula de Bootstrap (`row`, `col-lg-*`), el carrusel y el acordeón de preguntas frecuentes.
- [ ] Bootstrap se carga desde `public/vendor/` (sin depender de internet); comprobar que la página se ve igual sin conexión, salvo las tipografías de Google.
- [ ] Las imágenes tienen `alt` útil (o vacío si son decorativas) y mantienen su proporción al cambiar el ancho.

### Lab 04 · JavaScript, DOM y eventos · verifica **Hillary** (autora: Melanie)
- [ ] Consola sin errores rojos en las 8 páginas (el error de las fuentes de Google sin internet no cuenta).
- [ ] `guias.html`: buscar con y sin tildes (`moises` y `MOISÉS` encuentran lo mismo), filtrar por categoría y etapa, ordenar por precio.
- [ ] Favoritos y comparador (máximo 3): marcar algunas, recargar y comprobar que siguen marcadas; en *Application → Local Storage* aparecen `pp_favoritos` y `pp_comparar`.
- [ ] **Prueba anti-XSS:** en el panel, publicar una guía con título `<img src=x onerror=alert(1)>`. Debe verse como texto y no ejecutarse (`PP.esc` en `common.js`).
- [ ] Identificar en el código un ejemplo de: `const/let`, función flecha, plantilla de texto, `async/await` y delegación de eventos (`panel.js`).

### Lab 05 · Node.js y npm · verifica **Hillary** (autora: Melany)
- [ ] `node -v` es 18 o más; `npm install` termina sin errores; `npm start` muestra "Servidor en http://localhost:3000".
- [ ] `package.json` tiene los scripts `setup`, `db:init`, `start`, `dev` y las dependencias correctas.
- [ ] `.gitignore` contiene `node_modules/` y `.env`; el `.env` **no** aparece en `git status`.
- [ ] `npm run setup` no sobrescribe un `.env` que ya existe.
- [ ] Señalar el uso de módulos nativos de Node: `fs`, `path` y `crypto` (en `controllers/imagenController.js`, `scripts/crear-env.js` y `server.js`).
- [ ] **Hallazgo ya detectado:** el proyecto usa Express y no tiene un servidor con el módulo nativo `http` del Lab 05. Decidir con el docente si basta con lo anterior o si se agrega una demo corta.

### Lab 06 · Express, rutas, middlewares y capas · verifica **Sarah** (autora: Melany)
- [ ] Dibujar el recorrido de una petición: ruta (`routes/`) → controlador (`controllers/`) → base de datos (`db.js`).
- [ ] En `server.js`, comprobar el **orden** de los middlewares: cabeceras, JSON, logger, sesión, archivos estáticos, rutas de la API, 404 de la API, 404 de páginas y, al final, el de errores.
- [ ] La terminal imprime una línea por petición (método, URL, código, milisegundos) y no imprime contraseñas.
- [ ] `curl -s localhost:3000/api/meta` → 200 · `curl -s localhost:3000/api/noexiste` → 404 en JSON · abrir `/pagina-que-no-existe` → página `404.html`.
- [ ] `curl -s -X POST localhost:3000/api/contacto -H 'Content-Type: application/json' -d '{malo'` → 400 (JSON inválido).
- [ ] Colección de Postman completa: 47 de 47 peticiones correctas.

### Lab 07 · Autenticación y seguridad · verifica **Melany** (autora: Sarah)
- [ ] Registro con contraseña de menos de 8 caracteres → 400; con un correo repetido → 409.
- [ ] En `psql`: `SELECT email, password_hash FROM users;` muestra hashes que empiezan con `$2a$` o `$2b$` (nunca la contraseña).
- [ ] Login con correo inexistente y con contraseña equivocada: **el mismo mensaje**.
- [ ] *Application → Cookies:* `connect.sid` con **HttpOnly** y **SameSite=Lax**.
- [ ] Sin sesión: `curl -i localhost:3000/api/perfil` → 401; abrir `panel.html` sin iniciar sesión → redirige a `login.html`.
- [ ] Con dos cuentas (A y B): B intenta editar o borrar una guía de A → 403; también una guía del equipo (de ejemplo) → 403.
- [ ] `curl -I localhost:3000` muestra `Content-Security-Policy`, `X-Frame-Options` y `X-Content-Type-Options`.
- [ ] Más de 30 intentos de login en 10 minutos → 429 (probar con un bucle corto).
- [ ] Cerrar sesión y volver a pedir `/api/perfil` → 401.

### Tabla de hallazgos (copiar y llenar)

| Lab | Archivo | Qué pasó | Cómo corregir | Responsable | Estado |
|---|---|---|---|---|---|
| 02 | `public/css/styles.css` | Falta la regla propia de `box-sizing` | Agregarla con comentario "Lab 02" | Hillary | Pendiente |
| 02 | `public/js/login.js` | Registro e inicio de sesión sin validación nativa en el navegador | Usar `checkValidity()` y mostrar los errores | Hillary (con Sarah, dueña de `login.js`) | Pendiente |
| 05 | — | No hay servidor con `http` nativo | Consultar al docente o crear una demo corta | Melany | Pendiente |

---

## Pendientes comunes antes de presentar

1. **Guías reales.** Sugerencia: Sarah → Asientos de seguridad para autos · Melany → Camas cuna · Melanie → Coches para bebés y accesorios · Hillary → Cunas infantiles y Cunas para bebés. En `data/seed.js` cada una edita **solo el bloque de su categoría** (evita conflictos de Git) antes de ejecutar `npm run db:init` por primera vez, o publica las suyas desde el panel.
2. **Fotos reales** con derechos de uso, o dejar las ilustraciones originales.
3. **Confirmar con el docente** que las 5 categorías sean las asignadas (nota en `data/categorias.js`) y si el Lab 08 debe incluir además el módulo `estudiantes` de la guía (`gestion_academica`).
4. **`nosotros.html`:** las cuatro figuran con el mismo cargo ("Investigación y redacción de guías"); ajustarlo si quieren mostrar roles distintos.
5. Cada una debe poder levantar el proyecto en su computadora con el README (PostgreSQL local + `npm run db:init`) antes del día de la presentación.
