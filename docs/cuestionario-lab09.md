# Lab 09 · Cuestionario, plan de pruebas y conclusiones

## Cuestionario

**1. ¿Por qué es una falla grave subir el `.env` o credenciales escritas en el código a un repositorio público? ¿Qué herramientas previenen la fuga?**

El `.env` contiene los secretos que dan acceso a la aplicación: la contraseña/URL de la base de datos y el `SESSION_SECRET` con el que se firman las cookies. En un repositorio público cualquiera puede leerlos; hay robots que rastrean GitHub buscando claves en cuestión de minutos. Con la URL de la base un atacante lee, modifica o borra todos los datos (correos, hashes, guías); con el `SESSION_SECRET` puede falsificar sesiones. Además **Git guarda el historial**: borrar el archivo en un commit posterior no lo elimina de los commits anteriores, así que la única solución es **rotar (cambiar) las claves**.

Prevención:
- `.gitignore` con `.env` (lo usa este proyecto) y un `.env.example` sin valores reales.
- Variables de entorno en el panel del PaaS en vez de archivos en el repositorio.
- Revisar `git status` / `git diff --staged` antes de cada commit.
- Herramientas que escanean: **GitHub Secret Scanning y Push Protection**, **git-secrets**, **gitleaks** y **truffleHog** (también como *pre-commit hook* o en GitHub Actions), y gestores de secretos (Render/Railway Environment, AWS Secrets Manager, Vault).

**2. Función del certificado TLS/HTTPS en una aplicación desplegada.**

HTTPS es HTTP dentro de un canal cifrado con **TLS**. El certificado, emitido por una autoridad certificadora, cumple tres funciones: (1) **autenticar** al servidor, para que el navegador sepa que habla con el dominio real y no con un impostor; (2) permitir acordar claves para **cifrar** el tráfico (confidencialidad): contraseñas, cookies de sesión y datos del formulario no se leen en una red WiFi pública; (3) garantizar **integridad**: nadie puede alterar el contenido en tránsito. En este proyecto Render termina TLS y entrega el certificado; Express confía en el proxy (`trust proxy`), la cookie de sesión lleva `Secure` (solo viaja por HTTPS) y se envía `Strict-Transport-Security` para que el navegador no vuelva a usar HTTP.

**3. Diferencia entre Desarrollo y Producción en Node.js/Express.**

| Aspecto | Desarrollo | Producción |
|---|---|---|
| `NODE_ENV` | `development` (o sin definir) | `production` (Express y librerías optimizan y reducen mensajes de error) |
| Dónde corre | `localhost`, HTTP, tu PC | Servidor en la nube, HTTPS con dominio público |
| Variables | Archivo `.env` local | Panel del PaaS; el `.env` no existe en el servidor |
| Base de datos | PostgreSQL local, sin SSL | PostgreSQL gestionada, `DATABASE_URL` y SSL |
| Cookie de sesión | `secure: false` (HTTP) | `secure: true`, `trust proxy`, HSTS |
| Arranque | `npm run dev` (reinicia al cambiar archivos) | `npm start` (`node server.js`), el PaaS lo reinicia si cae |
| Puerto | 3000 fijo | El que asigna la plataforma (`process.env.PORT`) |
| Errores y logs | Detalle en consola | Mensajes genéricos al usuario, detalle solo en logs; monitoreo y *health check* |
| Datos | De prueba | Reales: copias de seguridad y secretos protegidos |

## Plan de pruebas (flujo completo)

Se ejecuta con `node scripts/prueba-flujo.js` (contra local o contra la URL pública) y con la colección de Postman.

| # | Prueba | Resultado esperado |
|---|---|---|
| 1 | `GET /api/salud` | 200; HSTS y CSP presentes en producción |
| 2 | Lectura pública, búsqueda sin resultados, id inexistente o no numérico | 200 con 0 guías / 404 (nunca 500) |
| 3 | Rutas protegidas sin sesión (`/mias`, `POST /fichas`, `GET /contacto`) | **401** |
| 4 | Registro válido → 201; mismo correo en mayúsculas → **409**; datos vacíos/inválidos → **400**; clave incorrecta → 401 | Sin exponer contraseña ni hash |
| 5 | Login → cookie `HttpOnly`, `SameSite=Lax` y `Secure` (producción) | 200 |
| 6 | Dashboard de usuaria nueva (datos vacíos) | 200 con 0 guías |
| 7 | CRUD: crear (201), precio negativo o categoría falsa (400), leer, editar (200), eliminar (200), leer eliminada (404) | Según la API |
| 8 | Otra usuaria edita/elimina guía ajena | **403** |
| 9 | Inyección SQL en la búsqueda (`'; DROP TABLE fichas;--`) | 200 sin resultados; la tabla sigue existiendo |
| 10 | Logout → `/mias` | 200 → 401 |
| 11 | Páginas `/`, `/guias.html`, `/login.html`, `/panel.html`; ruta inexistente | 200 / 404 |

**Resultados obtenidos en el entorno de desarrollo del proyecto (PostgreSQL local):**
- `prueba-flujo.js` con `NODE_ENV=production`, `DATABASE_URL` y simulando el proxy HTTPS: **41 correctas, 0 fallas** (incluye HSTS y cookie `Secure`).
- `prueba-flujo.js` en modo desarrollo: **39 correctas, 0 fallas**.
- Postman (47 peticiones, 67 verificaciones): **0 fallas**.
- En producción por HTTP simple (sin proxy HTTPS) el login no mantiene la sesión: es lo esperado con cookie `Secure`.

Pendiente para el PDF: repetir las pruebas 1–11 y el Postman contra **la URL pública de Render** y adjuntar las capturas. Estos resultados locales no sustituyen la verificación del despliegue real.

## Arquitectura (para el PDF)

```
Navegador (HTML + Bootstrap + JS con fetch)
      │  HTTPS (TLS terminado por Render)
      ▼
Render Web Service · Node.js + Express
   cabeceras (CSP, HSTS) → JSON → logger → sesión → rutas → controladores → errorHandler
      │  SSL, Pool de conexiones (pg), consultas parametrizadas
      ▼
Render PostgreSQL: users · fichas · categorias · etapas · asuntos · mensajes · session
```

Diagrama E-R:

```
users 1 ──< fichas >── 1 categorias        mensajes >── 1 asuntos
                  └──── 1 etapas           session (express-session / connect-pg-simple)
```
Detalle de tablas y restricciones: `README.md` y `sql/02-esquema.sql`.

## Conclusiones

1. Pasar de `localhost` a la nube no cambia la lógica de la aplicación, pero sí su **configuración**: lo que cambia entre entornos (puerto, URL de la base, secreto de sesión, SSL) debe vivir en variables de entorno, nunca en el código.
2. La seguridad en producción es un conjunto de capas: HTTPS/TLS y HSTS en el transporte, cookies `HttpOnly`/`Secure`/`SameSite`, contraseñas con bcrypt, consultas parametrizadas, validación y control de permisos (401/403), y secretos fuera del repositorio.
3. Un plan de pruebas de flujo completo, incluidos los casos negativos (vacíos, duplicados, rutas no autorizadas, inyección SQL), detecta errores que las pruebas "felices" no ven y se puede repetir en cada despliegue.
4. Los servicios gratuitos tienen límites (el servicio se duerme, la base caduca, el disco es temporal); conocerlos evita sorpresas el día de la presentación.
5. Git con `.gitignore` correcto, ramas por integrante y commits claros hace que el trabajo en equipo sea trazable y que ningún secreto llegue al repositorio.
