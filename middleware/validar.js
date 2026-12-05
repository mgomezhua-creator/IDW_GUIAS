// Ayudas de validación compartidas por los controladores.
// Todo lo que llega en req.body es desconocido: puede ser un número, un objeto o un texto enorme.

// Devuelve el texto limpio si es un string con largo entre min y max; si no, null.
function texto(valor, min, max) {
  if (typeof valor !== 'string') return null;
  const limpio = valor.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (limpio.length < min || limpio.length > max) return null;
  return limpio;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function email(valor) {
  const t = texto(valor, 5, 120);
  return t && EMAIL.test(t) ? t.toLowerCase() : null;
}

// Límites del precio referencial, en soles. El mismo rango está en el formulario (min/max) y en la base (CHECK).
const PRECIO_MIN = 1;
const PRECIO_MAX = 10000;

// Acepta "12.5", 12.5 o "12,5"; rechaza NaN, Infinity y todo lo que esté fuera de [PRECIO_MIN, PRECIO_MAX].
function precio(valor, min = PRECIO_MIN, max = PRECIO_MAX) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  const n = Number(typeof valor === 'string' ? valor.replace(',', '.') : valor);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 100) / 100;
}

// Edad recomendada: texto corto que debe llevar al menos una edad CON unidad ("0 a 6 meses", "1 a 5 años").
// Un número suelto ("67") no sirve. Son productos para bebés y niños: máximo 12 años. Si es un rango, el inicio
// no puede ser mayor que el final. Los pesos ("hasta 9 kg") se aceptan, hasta 50 kg.
const UNIDAD_EDAD = /(\d+(?:[.,]\d+)?)\s*(meses|mes|años|año|anos|ano|kg)(?![a-zñ])/gi;
const RANGO_EDAD = /(\d+(?:[.,]\d+)?)\s*(meses|mes|años|año|anos|ano)?\s+a\s+(\d+(?:[.,]\d+)?)\s*(meses|mes|años|año|anos|ano)(?![a-zñ])/i;
const EDAD_MAX_MESES = 144; // 12 años
const aMeses = (n, unidad) => (unidad.toLowerCase().startsWith('mes') ? n : n * 12);

function edad(valor) {
  const t = texto(valor, 3, 40);
  if (!t) return null;
  let hayEdad = false;
  for (const m of t.matchAll(UNIDAD_EDAD)) {
    const n = Number(m[1].replace(',', '.'));
    const unidad = m[2].toLowerCase();
    if (unidad === 'kg') { if (n > 50) return null; continue; }
    hayEdad = true;
    if (aMeses(n, unidad) > EDAD_MAX_MESES) return null;
  }
  if (!hayEdad) return null;
  const r = t.match(RANGO_EDAD);
  if (r) {
    const fin = r[4];
    const inicio = aMeses(Number(r[1].replace(',', '.')), r[2] || fin);
    if (inicio > aMeses(Number(r[3].replace(',', '.')), fin)) return null;
  }
  return t;
}

// Un id válido es un entero positivo que cabe en una columna INTEGER de PostgreSQL.
// Si llega "abc" o 99999999999 se responde 404 sin molestar a la base de datos.
function idValido(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

module.exports = { texto, email, precio, edad, idValido, PRECIO_MIN, PRECIO_MAX };