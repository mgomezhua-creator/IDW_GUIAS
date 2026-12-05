// Lab 09: prueba de flujo completo contra un servidor ya encendido (local o desplegado).
// Uso:  BASE_URL=https://tu-app.onrender.com node scripts/prueba-flujo.js
//       (sin BASE_URL usa http://localhost:3000)
// Con REMOTO_HTTP=1 se envía X-Forwarded-Proto: https para simular el proxy HTTPS de la nube
// cuando pruebas en tu PC con NODE_ENV=production (si no, la cookie "secure" no se guarda por HTTP).
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const simularHttps = process.env.REMOTO_HTTP === '1';
let ok = 0, fallos = 0;

function verificar(nombre, condicion, detalle = '') {
  if (condicion) { ok++; console.log('  OK   ' + nombre); }
  else { fallos++; console.log('  FALLA ' + nombre + (detalle ? '  -> ' + detalle : '')); }
}

// Cliente mínimo con "frasco de cookies" (cada usuario tiene el suyo)
function cliente() {
  let cookie = '';
  return async (metodo, ruta, cuerpo) => {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    if (simularHttps) headers['X-Forwarded-Proto'] = 'https';
    const r = await fetch(BASE + ruta, { method: metodo, headers, body: cuerpo ? JSON.stringify(cuerpo) : undefined, redirect: 'manual' });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    let json = null; try { json = await r.json(); } catch {}
    return { status: r.status, json, headers: r.headers, setCookie: set };
  };
}

const sufijo = Date.now().toString(36);
const ficha = { categoria: 'camas-cuna', etapa: 'recien-nacido', titulo: 'Guía de prueba ' + sufijo, producto: 'Cuna de prueba', precio: 350.5, edad: '0 a 12 meses', descripcion: 'Descripción de prueba con más de diez caracteres.' };

(async () => {
  const A = cliente(), B = cliente(), anon = cliente();
  console.log('Servidor probado: ' + BASE + '\n');

  console.log('1. Salud, HTTPS y cabeceras');
  const salud = await anon('GET', '/api/salud');
  verificar('GET /api/salud responde 200 (servicio y base de datos vivos)', salud.status === 200, salud.status);
  verificar('Cabecera Content-Security-Policy presente', !!salud.headers.get('content-security-policy'));
  if (BASE.startsWith('https://') || process.env.EXPECT_PROD === '1') {
    verificar('Cabecera Strict-Transport-Security (HSTS) presente en producción', !!salud.headers.get('strict-transport-security'));
  }

  console.log('\n2. Datos vacíos y lectura pública');
  const lista = await anon('GET', '/api/fichas');
  verificar('GET /api/fichas es público (200) y devuelve arreglo', lista.status === 200 && Array.isArray(lista.json.data));
  const vacia = await anon('GET', '/api/fichas?q=zzzz-no-existe-' + sufijo);
  verificar('Búsqueda sin resultados -> 200 con 0 guías (no error)', vacia.status === 200 && vacia.json.total === 0);
  const noExiste = await anon('GET', '/api/fichas/2000000000');
  verificar('Guía inexistente -> 404', noExiste.status === 404);
  const idRaro = await anon('GET', '/api/fichas/abc');
  verificar('Id no numérico -> 404 (no 500)', idRaro.status === 404);

  console.log('\n3. Sin sesión (401)');
  verificar('GET /api/fichas/mias sin sesión -> 401', (await anon('GET', '/api/fichas/mias')).status === 401);
  verificar('POST /api/fichas sin sesión -> 401', (await anon('POST', '/api/fichas', ficha)).status === 401);
  verificar('GET /api/contacto sin sesión -> 401', (await anon('GET', '/api/contacto')).status === 401);

  console.log('\n4. Registro, duplicado y login');
  const emailA = `prueba.a.${sufijo}@correo.com`, emailB = `prueba.b.${sufijo}@correo.com`, clave = 'Clave-segura-123';
  const regA = await A('POST', '/api/auth/register', { nombre: 'Asesora A', email: emailA, password: clave });
  verificar('Registro válido -> 201', regA.status === 201, JSON.stringify(regA.json));
  verificar('La respuesta NO incluye la contraseña ni su hash', !JSON.stringify(regA.json).includes('password'));
  const dup = await anon('POST', '/api/auth/register', { nombre: 'Otra', email: emailA.toUpperCase(), password: clave });
  verificar('Correo duplicado (aunque en mayúsculas) -> 409', dup.status === 409, dup.status);
  const corto = await anon('POST', '/api/auth/register', { nombre: 'X', email: 'no-es-correo', password: '1' });
  verificar('Datos inválidos -> 400', corto.status === 400);
  const mala = await anon('POST', '/api/auth/login', { email: emailA, password: 'incorrecta-123' });
  verificar('Contraseña incorrecta -> 401', mala.status === 401);
  const loginA = await A('POST', '/api/auth/login', { email: emailA, password: clave });
  verificar('Login correcto -> 200', loginA.status === 200);
  verificar('Cookie de sesión con HttpOnly', /httponly/i.test(loginA.setCookie || ''), loginA.setCookie);
  verificar('Cookie de sesión con SameSite=Lax', /samesite=lax/i.test(loginA.setCookie || ''));
  if (process.env.EXPECT_PROD === '1' || BASE.startsWith('https://')) {
    verificar('Cookie de sesión con flag Secure en producción', /;\s*secure/i.test(loginA.setCookie || ''), loginA.setCookie);
  }
  verificar('GET /api/auth/sesion confirma la sesión', (await A('GET', '/api/auth/sesion')).json?.data?.autenticado === true);

  console.log('\n5. CRUD completo con sesión');
  const mias0 = await A('GET', '/api/fichas/mias');
  verificar('Panel de usuaria nueva: 200 y 0 guías (estado vacío)', mias0.status === 200 && mias0.json.total === 0);
  const inval = await A('POST', '/api/fichas', { ...ficha, precio: -5 });
  verificar('Crear con precio negativo -> 400', inval.status === 400);
  const inval2 = await A('POST', '/api/fichas', { ...ficha, categoria: 'no-existe' });
  verificar('Crear con categoría inexistente -> 400', inval2.status === 400);
  for (const [nombre, cambio] of [
    ['Precio 9999999998.9 (demasiado alto)', { precio: 9999999998.9 }],
    ['Precio 0.5 (menor que el mínimo S/ 1)', { precio: 0.5 }],
    ['Edad "67" sin unidad', { edad: '67' }],
    ['Edad "67 años" (más de 12 años)', { edad: '67 años' }],
    ['Edad con rango al revés "5 a 2 años"', { edad: '5 a 2 años' }]
  ]) {
    const r = await A('POST', '/api/fichas', { ...ficha, ...cambio });
    verificar(nombre + ' -> 400', r.status === 400, r.status + ' ' + (r.json?.message || ''));
  }
  const crea = await A('POST', '/api/fichas', ficha);
  verificar('Crear guía -> 201', crea.status === 201, JSON.stringify(crea.json));
  const id = crea.json?.data?.id;
  verificar('La guía creada recibe un id', Number.isInteger(id));
  const una = await anon('GET', '/api/fichas/' + id);
  verificar('GET /api/fichas/:id público -> 200 con el mismo título', una.status === 200 && una.json.data.titulo === ficha.titulo);
  const edita = await A('PUT', '/api/fichas/' + id, { ...ficha, precio: 399.9, titulo: 'Guía editada ' + sufijo });
  verificar('Editar guía propia -> 200 y precio actualizado', edita.status === 200 && edita.json.data.precio === 399.9);

  console.log('\n6. Permisos entre usuarias (403)');
  await B('POST', '/api/auth/register', { nombre: 'Asesora B', email: emailB, password: clave });
  await B('POST', '/api/auth/login', { email: emailB, password: clave });
  verificar('B no puede editar la guía de A -> 403', (await B('PUT', '/api/fichas/' + id, ficha)).status === 403);
  verificar('B no puede eliminar la guía de A -> 403', (await B('DELETE', '/api/fichas/' + id)).status === 403);
  verificar('B no ve la guía de A en su panel', (await B('GET', '/api/fichas/mias')).json.total === 0);

  console.log('\n7. Seguridad de entrada');
  const sqli = await anon('GET', '/api/fichas?q=' + encodeURIComponent("'; DROP TABLE fichas;--"));
  verificar("Intento de inyección SQL en la búsqueda -> 200 sin resultados y sin error", sqli.status === 200 && sqli.json?.total === 0,
    `status=${sqli.status} total=${sqli.json?.total} mensaje=${sqli.json?.message ?? ''}`);
  verificar('La tabla fichas sigue existiendo después del intento', (await anon('GET', '/api/fichas')).status === 200);

  console.log('\n8. Eliminar y cerrar sesión');
  verificar('Eliminar guía propia -> 200', (await A('DELETE', '/api/fichas/' + id)).status === 200);
  verificar('La guía eliminada ya no existe -> 404', (await anon('GET', '/api/fichas/' + id)).status === 404);
  verificar('Logout -> 200', (await A('POST', '/api/auth/logout')).status === 200);
  verificar('Tras el logout, /mias -> 401', (await A('GET', '/api/fichas/mias')).status === 401);

  console.log('\n9. Páginas');
  for (const p of ['/', '/guias.html', '/login.html', '/panel.html']) {
    const r = await fetch(BASE + p, { redirect: 'manual' });
    verificar('Página ' + p + ' -> 200', r.status === 200, r.status);
  }
  verificar('Página inexistente -> 404', (await fetch(BASE + '/no-existe')).status === 404);
  verificar('La página Nosotros ya no existe -> 404', (await fetch(BASE + '/nosotros.html')).status === 404);

  console.log(`\nResultado: ${ok} correctas, ${fallos} con fallas`);
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.error('La prueba no pudo ejecutarse:', e.message); process.exit(2); });
