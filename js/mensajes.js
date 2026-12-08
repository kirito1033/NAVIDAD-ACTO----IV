(function () {
  // Mensaje personalizado recibido por enlace (#m=...): se muestra en la pantalla de inicio.
  function $(id) { return document.getElementById(id); }
  function b64d(t) { return decodeURIComponent(escape(atob(t))); }
  try {
    var h = location.hash.match(/#m=(.+)$/);
    if (!h) return;
    var r = JSON.parse(b64d(h[1]));
    var tit = $('nv-tit2'), cuerpo = $('nv-msg'), etq = $('nv-etq'), fin = document.querySelector('.nv-final');
    if (r.m && cuerpo) {
      etq.textContent = r.p ? 'PARA ' + r.p.toUpperCase() : 'PARA TI';
      tit.textContent = 'Tienes un mensaje de Navidad';
      cuerpo.innerHTML = '';
      var p = document.createElement('p'); p.textContent = r.m; cuerpo.appendChild(p);
      if (fin && r.d) fin.textContent = 'CON CARIÑO, ' + r.d.toUpperCase();
      var tar = $('nv-tarjeta'); if (tar) tar.hidden = false;
    }
  } catch (e) {}
})();
