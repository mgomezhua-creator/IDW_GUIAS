# Primeros Pasos · Guías de compra para padres primerizos

Proyecto del curso **Introducción al Desarrollo Web** (UNSA). Portal con guías de compra para bebés y niños, con panel de asesores protegido por sesión. Está completo hasta el **Lab 09**: formularios y CSS (Lab 02), diseño responsive (Lab 03), JavaScript y DOM (Lab 04), Node.js y npm (Lab 05), Express (Lab 06), autenticación y seguridad (Lab 07) y **PostgreSQL + CRUD + API REST + Fetch API (Lab 08)** y **despliegue en la nube con HTTPS (Lab 09)**.

Categorías del equipo: Asientos de seguridad para autos · Camas cuna · Coches para bebés y accesorios · Cunas infantiles · Cunas para bebés.

## Cómo ejecutarlo

Necesitas **Node.js 18 o más** y **PostgreSQL 14 o más** encendido en tu computadora.

```bash
npm install
npm run setup     # crea el .env con un SESSION_SECRET aleatorio y los datos de PostgreSQL
# abre el archivo .env y escribe tu contraseña de PostgreSQL en DB_PASSWORD
npm run db:init   # crea la base "guias_bebe", las tablas y las 15 guías de ejemplo
npm start         # http://localhost:3000
```

- `npm run db:init` se puede ejecutar varias veces: no duplica datos. Si prefieres hacerlo a mano, usa `psql -U postgres -f sql/01-crear-base.sql` y luego `psql -U postgres -d guias_bebe -f sql/02-esquema.sql`.
- El servidor **no arranca** si falta `SESSION_SECRET` ni si no puede conectarse a PostgreSQL, y dice el motivo (a propósito, para no fallar en silencio).
- El `.env` nunca se sube a GitHub; `.env.example` muestra qué variables existen.

## Páginas

| Página | Qué hace |
|---|---|
| `index.html` | Portada: carrusel, categorías, etapas, guías recientes, FAQ |
| `guias.html` | Búsqueda, filtros, orden por precio, favoritos y comparar (hasta 3) |
| `categoria.html?c=<slug>` | Una categoría: qué mirar, seguridad y sus guías |
| `nosotros.html` / `contacto.html` | Equipo y formulario de contacto |
| `login.html` | Ingreso y registro de asesores |
| `panel.html` | Protegida: tabla de tus guías con crear, editar y eliminar; leer mensajes |

## Base de datos (Lab 08)

PostgreSQL guarda todo: cuentas, guías, mensajes y sesiones. Los datos **sobreviven al reiniciar el servidor**.

```
users 1 ──< fichas >── 1 categorias        mensajes >── 1 asuntos
                  └──── 1 etapas           session (la usa express-session)
```

| Tabla | Para qué sirve | Restricciones destacadas |
|---|---|---|
| `users` | Asesores | `PRIMARY KEY`, `email UNIQUE NOT NULL` y en minúsculas (`CHECK`), `password_hash` (bcrypt) |
| `fichas` | Guías | `user_id` → `users` (`ON DELETE CASCADE`; `NULL` = guía del equipo), `categoria` → `categorias`, `etapa` → `etapas`, `precio NUMERIC(10,2) CHECK (precio > 0)` |
| `categorias`, `etapas`, `asuntos` | Catálogos (se cargan desde `data/categorias.js`) | `PRIMARY KEY` por `slug`; las otras tablas los referencian (integridad referencial) |
| `mensajes` | Formulario de contacto | `asunto` → `asuntos`, todos los campos `NOT NULL` |
| `session` | Sesiones de `connect-pg-simple` | `sid PRIMARY KEY`, índice por `expire` |

Archivos: `sql/01-crear-base.sql`, `sql/02-esquema.sql`, `db.js` (Pool de Conexiones con `pg`), `scripts/init-db.js`.

**Todas las consultas están parametrizadas** (`$1, $2, …`): los valores viajan aparte del SQL, así que no hay Inyección SQL. El único texto SQL que cambia según la petición es el `ORDER BY`, y sale de una lista fija. Ver `docs/cuestionario-lab08.md`.

## API

| Método y ruta | Acceso | Respuestas |
|---|---|---|
| `GET /api/salud` | público | 200, 503 |
| `GET /api/meta` | público | 200 |
| `GET /api/fichas?categoria=&etapa=&q=&orden=&ids=&limit=` | público | 200 |
| `GET /api/fichas/:id` | público | 200, 404 |
| `POST /api/auth/register` | público | 201, 400, 409 |
| `POST /api/auth/login` | público | 200, 400, 401 |
| `POST /api/auth/logout` · `GET /api/auth/sesion` | público | 200 |
| `GET /api/perfil` | sesión | 200, 401 |
| `GET /api/fichas/mias` · `POST /api/fichas` | sesión | 200 / 201, 400, 401 |
| `PUT /api/fichas/:id` · `DELETE /api/fichas/:id` | sesión y autor | 200, 400, 401, 403, 404 |
| `POST /api/fichas/:id/imagen` · `DELETE /api/fichas/:id/imagen` | sesión y autor | 200, 401, 403, 404, 413, 415 |
| `POST /api/contacto` | público | 201, 400, 429 |
| `GET /api/contacto` · `DELETE /api/contacto/:id` | sesión | 200, 401, 404 |

Los 5 endpoints CRUD de las guías (como pide la guía del Lab 08): `GET /api/fichas` (listar), `GET /api/fichas/:id` (una guía), `POST /api/fichas` (crear), `PUT /api/fichas/:id` (actualizar) y `DELETE /api/fichas/:id` (eliminar). Si PostgreSQL no responde, la API contesta 503.

## Seguridad aplicada

- Contraseñas con **bcrypt** (10 rondas); nunca se devuelven. Máximo 72 caracteres (límite de bcrypt).
- Mismo mensaje y tiempo parecido si falla el correo o la contraseña (no revela qué correos existen).
- Sesión con cookie `httpOnly`, `sameSite=lax`, `secure` en producción, 1 hora; se regenera al iniciar sesión; se guarda en PostgreSQL.
- Middleware de autenticación (401) y comprobación de autoría (403).
- Validación en el servidor de todos los campos, más restricciones `NOT NULL`, `UNIQUE`, `CHECK` y llaves foráneas en la base.
- **Consultas parametrizadas** contra Inyección SQL; las credenciales de la base están en el `.env`.
- El texto del servidor se escapa antes de mostrarlo (anti-XSS).
- Cabeceras: CSP estricta (sin scripts en línea), `X-Frame-Options`, `nosniff`, `Referrer-Policy`.
- En producción: `trust proxy`, cookie `Secure`, cabecera HSTS y SSL hacia la base de datos.
- Límite de intentos (429) en login, registro y contacto; campo trampa `sitio` contra robots.

## Datos en el navegador (localStorage)

`pp_favoritos` y `pp_comparar`: listas de ids. No hay datos personales. Si el navegador bloquea el almacenamiento, el portal sigue funcionando.

## Imágenes

Cada guía puede tener su **foto propia**: se sube desde el panel (JPG, PNG o WebP). El navegador la reduce a 1000×750 y el servidor guarda el archivo en `public/uploads/` con un nombre aleatorio, revisando su tipo real; en PostgreSQL solo se guarda el nombre del archivo (`fichas.imagen`). Esa carpeta no se sube a GitHub: si clonas el proyecto en otra computadora, las fotos subidas no viajan con el código. Si una guía no tiene foto, se usa la ilustración de su categoría.

Las ilustraciones de `public/img/` son **originales y temporales**. Para usar fotos reales, guarda el archivo con el mismo nombre (o cambia `imagen` en `data/categorias.js`) y revisa que tengas derechos de uso.

## Datos de ejemplo

`data/seed.js` trae 15 guías ilustrativas (nombres genéricos, precios referenciales en soles) que `npm run db:init` guarda en la tabla `fichas` con `user_id` vacío (guías del equipo, nadie las edita). **Reemplázalas** por las recomendaciones reales del grupo: edita `data/seed.js` antes de ejecutar `npm run db:init` por primera vez, o publica las tuyas desde el panel.

## Pruebas

Importa `postman/Primeros-Pasos-Lab08.postman_collection.json` (variable `baseUrl`) y ejecútala con el Collection Runner en orden. Son 47 peticiones y 67 verificaciones; deben pasar todas con PostgreSQL. Por el límite de intentos, no la ejecutes más de 2 veces en 10 minutos. Por consola: `npx newman run postman/Primeros-Pasos-Lab08.postman_collection.json`.

`node scripts/prueba-flujo.js` ejecuta el flujo completo (registro → login → CRUD → logout, más vacíos, duplicados, 401/403 e inyección SQL) contra el servidor local o contra una URL pública: `BASE_URL=https://tu-app.onrender.com node scripts/prueba-flujo.js`.

Los cuestionarios teóricos están en `docs/cuestionario-lab07.md`, `docs/cuestionario-lab08.md` y `docs/cuestionario-lab09.md`.

## Reparto del equipo (4 integrantes, una rama por persona)

Está en **`docs/reparto-equipo.md`**: quién es dueña de cada archivo del Lab 08, qué laboratorios anteriores (02 al 07) verifica cada una con una lista de pruebas, qué debe explicar en la presentación y qué falta revisar.

Flujo: `git checkout -b feature/<nombre>` → commits pequeños → Pull Request a `main` revisado por otra persona.

## Despliegue (Lab 09)

Guía paso a paso en **`docs/despliegue.md`** (GitHub + Render + verificación HTTPS). Resumen: sube el repositorio a GitHub (sin `.env`), en Render crea un *Blueprint* con `render.yaml` (base PostgreSQL + servicio web) y comprueba `https://<tu-app>.onrender.com/api/salud`. Variables en el panel del servicio: `NODE_ENV=production`, `SESSION_SECRET`, `DATABASE_URL` (+ `DB_SSL=true`); `PORT` lo asigna la plataforma. Limitaciones del plan gratuito (servicio que se duerme, base que caduca, fotos subidas que no persisten) explicadas allí.
