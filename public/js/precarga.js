// Pinta el menú y el pie de página desde la copia guardada (localStorage) ANTES del primer dibujo.
// Sin esto, cada página nueva arrancaba con el menú vacío y aparecía después de pedir los datos al servidor
// (un "salto" visible al cambiar de pestaña). layout.js lo vuelve a generar y solo lo reemplaza si cambió.
// Se incluye dos veces en cada página: justo después de #cabecera y justo después de #pie.
(function () {
  try {
    const g = JSON.parse(localStorage.getItem('pp_layout'));
    if (!g || g.v !== 2) return;
    const c = document.getElementById('cabecera');
    const p = document.getElementById('pie');
    if (c && !c.firstChild && g.cabecera) {
      c.innerHTML = g.cabecera;
      c.dataset.precargado = '1';
      const pagina = location.pathname.split('/').pop() || 'index.html';
      c.querySelectorAll('[data-actual]').forEach((a) => {
        if (a.dataset.actual === pagina) a.setAttribute('aria-current', 'page');
      });
    }
    if (p && !p.firstChild && g.pie) p.innerHTML = g.pie;
  } catch (e) { /* sin almacenamiento: layout.js lo dibuja igual */ }
})();