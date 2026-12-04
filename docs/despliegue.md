# Lab 09 · Guía de despliegue (GitHub + Render + HTTPS)

Estado del proyecto: **listo para desplegar**. Lo que falta lo hace el equipo con sus cuentas: subir a GitHub, crear el servicio en Render y copiar la URL pública (nadie puede hacerlo por ustedes porque requiere sus cuentas).

## 0. Checklist del docente aplicado al proyecto

| Punto del checklist | Cómo está resuelto |
|---|---|
| `"start": "node server.js"` | `package.json` → `scripts.start` |
| Versión de Node en `engines` | `"engines": { "node": ">=18" }` |
| `.env` fuera de GitHub | `.gitignore` incluye `.env`, `node_modules/` y `public/uploads/` |
| Variables en el panel del PaaS | `NODE_ENV`, `SESSION_SECRET`, `DATABASE_URL`, `DB_SSL` (ver `render.yaml`); `PORT` lo pone Render |
| Script DDL en la nube | `npm run db:init` (en `render.yaml` corre en el *build*); es idempotente |
| SSL en el Pool | `db.js`: `ssl: { rejectUnauthorized: false }` si `DB_SSL=true`, o automático con `DATABASE_URL` + producción |
| Dominio HTTPS | Render lo entrega (`https://<nombre>.onrender.com`); el servidor confía en el proxy (`trust proxy`), pone la cookie `Secure` y envía HSTS |
| Logs / CORS | Logs en Render → *Logs*. La API y el front salen del mismo origen, por eso **no hace falta CORS** (y no se habilita: menos superficie de ataque) |
| Salud | `GET /api/salud` → 200 `ok` si el servidor y la base responden; Render la usa como *health check* |

## 1. Subir el código a GitHub (historial claro)

Desde la carpeta del proyecto, **una sola persona** (la responsable del repositorio):

```bash
git init
git branch -M main
git status                      # comprueba que NO aparezcan .env, node_modules ni public/uploads
git add .
git commit -m "Proyecto Primeros Pasos: portal con Express y PostgreSQL (Labs 02-08)"
git remote add origin https://github.com/<usuario>/primeros-pasos.git
git push -u origin main
```

Luego cada integrante trabaja en su rama (`feature/<nombre>`), con commits pequeños y mensajes que digan qué cambió ("Agrega validación de precio en el formulario"), y entrega por Pull Request. El reparto está en `docs/reparto-equipo.md`.

**Antes del primer `push`:** `git ls-files | grep -E "^\.env$"` no debe imprimir nada. Si alguna vez subieron un `.env` por error, **cambien las claves** (borrar el archivo después no basta: queda en el historial).

## 2. Desplegar en Render

### Opción A — Blueprint (recomendada, 5 minutos)
1. En <https://render.com> crea una cuenta e inicia sesión con GitHub.
2. **New + → Blueprint** → elige el repositorio. Render lee `render.yaml`.
3. Confirma. Render crea la base `guias-bebe-db` y el servicio `guias-bebe`, enlaza `DATABASE_URL` y genera `SESSION_SECRET`.
4. Espera el *build* (instala paquetes y ejecuta `npm run db:init`) hasta ver **Live**.

### Opción B — a mano
1. **New + → PostgreSQL** (plan Free). Copia la **Internal Database URL** (o la External si el servicio está en otra región).
2. **New + → Web Service** → repositorio. Build Command: `npm install && npm run db:init`. Start Command: `npm start`.
3. **Environment → Add variable:** `NODE_ENV=production`, `SESSION_SECRET=<cadena aleatoria>`, `DATABASE_URL=<la URL de la base>`, `DB_SSL=true`.
   - Cadena aleatoria: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. **Health Check Path:** `/api/salud`. Despliega.

### Si usan Railway o Supabase
- **Railway:** *New Project → Deploy from GitHub* + *Add PostgreSQL*; copia `DATABASE_URL` de la base a las variables del servicio; el comando de build/arranque es el mismo.
- **Supabase:** crea el proyecto, usa su *Connection string* como `DATABASE_URL` (con `DB_SSL=true`) y ejecuta `npm run db:init` **una vez desde tu PC** con esa variable puesta; el servicio web va en Render/Railway.

## 3. Verificar la producción (evidencia para el PDF)

1. Abre `https://<tu-servicio>.onrender.com/api/salud` → `{"status":"success","message":"ok"}`.
2. Candado 🔒 en el navegador (certificado emitido por la plataforma) y la URL empieza con `https://`.
3. En DevTools → Network → cualquier respuesta: debe verse `Strict-Transport-Security` y `Content-Security-Policy`; en Application → Cookies, `connect.sid` con `HttpOnly`, `Secure` y `SameSite=Lax`.
4. Ejecuta la prueba de flujo completo contra la URL pública:
   ```bash
   BASE_URL=https://<tu-servicio>.onrender.com node scripts/prueba-flujo.js
   ```
   Debe terminar con "0 con fallas". Guarda la captura de la consola.
5. Postman: cambia la variable `baseUrl` de la colección a la URL pública y ejecútala (no más de 2 veces en 10 min por el límite de intentos). Guarda la captura.
6. En Render → **Logs**: revisa que no haya errores y que se vean las peticiones.

## 4. Límites del plan gratuito (avísenlo en la exposición)

Comprueben los detalles actuales en <https://render.com/docs/free>:
- El servicio gratis **se duerme** tras un rato sin visitas; la primera petición tarda varios segundos en despertarlo. **Ábranlo 5 minutos antes de exponer.**
- La base de datos gratuita de Render **caduca** (el plazo ha cambiado con el tiempo y era de 30 días al revisarlo). Si caduca, hay que crear otra y volver a ejecutar `npm run db:init`.
- El disco del servicio es **temporal**: las fotos subidas desde el panel (`public/uploads/`) se pierden en cada redeploy o reinicio. Los datos y cuentas sí persisten (están en PostgreSQL). Para fotos permanentes haría falta un servicio de almacenamiento (fuera del alcance del curso); mientras tanto, las guías sin foto usan la ilustración de su categoría.

## 5. Problemas típicos

| Síntoma | Causa y solución |
|---|---|
| El build falla en `db:init` con *ECONNREFUSED* o *SSL* | `DATABASE_URL` mal copiada o sin `DB_SSL=true` |
| Entra, pero el login no mantiene la sesión | Falta `NODE_ENV=production`/proxy HTTPS, o abrieron el sitio por `http://`; usen siempre `https://` |
| Error "Falta SESSION_SECRET" en los logs | La variable no está en el panel de Render |
| 503 en `/api/salud` | La base está caída o caducó |
| "relation fichas does not exist" | No se ejecutó `npm run db:init` en el build |
