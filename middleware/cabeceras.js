// Cabeceras de seguridad. La más importante es Content-Security-Policy (CSP):
// solo se ejecutan scripts que vienen de este mismo servidor, así que aunque alguien
// lograra inyectar un <script> o un onerror="..." en la página, el navegador lo bloquearía.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

const produccion = process.env.NODE_ENV === 'production';

module.exports = (req, res, next) => {
  // Lab 09: HSTS le dice al navegador "este sitio solo por HTTPS" durante 6 meses.
  // Solo en producción: en localhost (HTTP) bloquearía el sitio.
  if (produccion) res.set('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  next();
};
