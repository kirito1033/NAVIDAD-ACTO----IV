(function () {
  'use strict';
  var RUTA = 'musica/', EXT = /\.(mp3|ogg|wav|m4a|aac|flac)$/i;
  var AUTOINICIO = true, VOL_INICIAL = 0.5;

  var lista = [], idx = 0, audio = new Audio(), arrastrando = false, pausaVideo = null, fallos = 0, ui = {};
  audio.preload = 'metadata';

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('nvm_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('nvm_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  var IC = {
    play: '<path fill="currentColor" d="M8 5v14l11-7z"/>',
    pausa: '<path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/>',
    prev: '<path fill="currentColor" d="M6 6h2v12H6zM9.5 12 18 18V6z"/>',
    next: '<path fill="currentColor" d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/>',
    nota: '<path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/>',
    bajar: '<path fill="currentColor" d="M7 10l5 5 5-5z"/>',
    vol: '<path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zM16 8a5 5 0 0 1 0 8V8z"/>'
  };
  function svg(p, s) { s = s || 20; return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + p + '</svg>'; }

  function tituloDe(f) {
    if (f.titulo) return String(f.titulo);
    var n = f.src.split('/').pop().replace(EXT, '');
    try { n = decodeURIComponent(n); } catch (e) {}
    return n.replace(/[_-]+/g, ' ').trim() || 'Canción';
  }
  function urlDe(f) { return RUTA + encodeURI(f.src); }
  function fmt(s) { if (!isFinite(s)) return '0:00'; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function estilos() {
    var s = document.createElement('style');
    s.textContent =
      '#nvm{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:80;width:min(94vw,440px);box-sizing:border-box;padding:10px 12px;border-radius:16px;background:rgba(8,14,36,.88);border:1px solid rgba(255,211,107,.45);color:#ffe9b0;font:13px "Trebuchet MS",Arial,sans-serif;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 8px 28px rgba(0,0,0,.45)}' +
      '#nvm button{background:none;border:0;color:inherit;cursor:pointer;padding:6px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center}' +
      '#nvm button:hover{background:rgba(255,211,107,.18)}' +
      '#nvm .nvm-fila{display:flex;align-items:center;gap:6px}' +
      '#nvm .nvm-titulo{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;letter-spacing:.03em}' +
      '#nvm .nvm-play{background:#ffd36b!important;color:#1a1a2e!important;width:36px;height:36px;border-radius:50%!important}' +
      '#nvm .nvm-tiempo{font-variant-numeric:tabular-nums;font-size:11px;opacity:.85;min-width:34px;text-align:center}' +
      '#nvm input[type=range]{flex:1;min-width:0;accent-color:#ffd36b;height:4px;cursor:pointer}' +
      '#nvm .nvm-vol{width:70px;flex:none!important}' +
      '#nvm .nvm-fila+.nvm-fila{margin-top:6px}' +
      '#nvm.nvm-min{width:auto;padding:6px;border-radius:999px}' +
      '#nvm.nvm-min .nvm-extra{display:none}' +
      '#nvm .nvm-mini{display:none}' +
      '#nvm.nvm-min .nvm-mini{display:inline-flex}' +
      '#nvm.nvm-min .nvm-ctrl{display:none}';
    document.head.appendChild(s);
  }

  function construir() {
    var d = document.createElement('div'); d.id = 'nvm'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Reproductor de música');
    d.innerHTML =
      '<div class="nvm-fila nvm-ctrl nvm-extra">' +
        '<span aria-hidden="true">' + svg(IC.nota, 18) + '</span>' +
        '<div class="nvm-titulo" id="nvm-titulo">Música</div>' +
        '<button type="button" id="nvm-min" aria-label="Minimizar reproductor">' + svg(IC.bajar, 18) + '</button>' +
      '</div>' +
      '<div class="nvm-fila nvm-extra">' +
        '<span class="nvm-tiempo" id="nvm-t1">0:00</span>' +
        '<input type="range" id="nvm-prog" min="0" max="1000" value="0" aria-label="Progreso">' +
        '<span class="nvm-tiempo" id="nvm-t2">0:00</span>' +
      '</div>' +
      '<div class="nvm-fila nvm-ctrl">' +
        '<button type="button" id="nvm-prev" aria-label="Anterior">' + svg(IC.prev) + '</button>' +
        '<button type="button" id="nvm-play" class="nvm-play" aria-label="Reproducir">' + svg(IC.play) + '</button>' +
        '<button type="button" id="nvm-next" aria-label="Siguiente">' + svg(IC.next) + '</button>' +
        '<span style="flex:1"></span>' +
        '<span aria-hidden="true">' + svg(IC.vol, 18) + '</span>' +
        '<input type="range" id="nvm-vol" class="nvm-vol" min="0" max="1" step="0.05" aria-label="Volumen">' +
      '</div>' +
      '<button type="button" id="nvm-abrir" class="nvm-mini" aria-label="Abrir reproductor">' + svg(IC.nota, 22) + '</button>';
    document.body.appendChild(d);
    ['titulo', 'min', 't1', 't2', 'prog', 'prev', 'play', 'next', 'vol', 'abrir'].forEach(function (k) { ui[k] = d.querySelector('#nvm-' + k); });
    ui.raiz = d;
    if (store.get('min', false)) d.classList.add('nvm-min');
    ui.vol.value = store.get('vol', VOL_INICIAL); audio.volume = parseFloat(ui.vol.value);
  }

  function pintarPlay() {
    var on = !audio.paused;
    ui.play.innerHTML = svg(on ? IC.pausa : IC.play);
    ui.play.setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
  }

  function cargarPista(i, reproducir) {
    idx = (i + lista.length) % lista.length;
    var f = lista[idx];
    audio.src = urlDe(f);
    ui.titulo.textContent = (idx + 1) + '/' + lista.length + '  ' + tituloDe(f);
    ui.prog.value = 0; ui.t1.textContent = '0:00'; ui.t2.textContent = '0:00';
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: tituloDe(f), artist: 'Navidad 3D' });
    if (reproducir) audio.play().catch(function () {});
  }

  function alternar() {
    if (audio.paused) { store.set('pausado', false); audio.play().catch(function () {}); }
    else { store.set('pausado', true); audio.pause(); }
  }
  function siguiente() { cargarPista(idx + 1, true); }
  function anterior() { if (audio.currentTime > 3) audio.currentTime = 0; else cargarPista(idx - 1, true); }

  function eventos() {
    ui.play.onclick = alternar; ui.next.onclick = siguiente; ui.prev.onclick = anterior;
    ui.min.onclick = function () { ui.raiz.classList.add('nvm-min'); store.set('min', true); };
    ui.abrir.onclick = function () { ui.raiz.classList.remove('nvm-min'); store.set('min', false); };
    ui.vol.oninput = function () { audio.volume = parseFloat(ui.vol.value); store.set('vol', audio.volume); };
    ui.prog.oninput = function () { arrastrando = true; if (audio.duration) ui.t1.textContent = fmt(audio.duration * ui.prog.value / 1000); };
    ui.prog.onchange = function () { if (audio.duration) audio.currentTime = audio.duration * ui.prog.value / 1000; arrastrando = false; };
    audio.addEventListener('timeupdate', function () {
      if (arrastrando) return;
      ui.t1.textContent = fmt(audio.currentTime);
      if (audio.duration) ui.prog.value = Math.round(audio.currentTime / audio.duration * 1000);
    });
    audio.addEventListener('loadedmetadata', function () { fallos = 0; ui.t2.textContent = fmt(audio.duration); });
    audio.addEventListener('play', pintarPlay); audio.addEventListener('pause', pintarPlay);
    audio.addEventListener('ended', function () { if (lista.length === 1) { audio.currentTime = 0; audio.play().catch(function () {}); } else siguiente(); });
    audio.addEventListener('error', function () {
      if (++fallos < lista.length) siguiente();
      else ui.titulo.textContent = 'No se pudo cargar la música. Revisa musica/musica.json';
    });

    // Si un video con sonido empieza a sonar, la musica se pausa y vuelve al terminar
    document.addEventListener('play', function (e) {
      var v = e.target;
      if (v && v.tagName === 'VIDEO' && !v.muted && v.volume > 0 && !audio.paused) { pausaVideo = v; audio.pause(); }
    }, true);
    function reanudar(e) { if (pausaVideo && e.target === pausaVideo) { pausaVideo = null; if (!store.get('pausado', false)) audio.play().catch(function () {}); } }
    document.addEventListener('pause', reanudar, true);
    document.addEventListener('ended', reanudar, true);

    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', alternar);
      navigator.mediaSession.setActionHandler('pause', alternar);
      navigator.mediaSession.setActionHandler('previoustrack', anterior);
      navigator.mediaSession.setActionHandler('nexttrack', siguiente);
    }

    // Inicio automatico: tras tocar "Entrar a la Navidad" (o el primer toque si la portada ya no esta)
    if (AUTOINICIO) {
      var arrancar = function (e) {
        if (document.getElementById('intro') && !(e.target.closest && e.target.closest('#nv-entrar'))) return;
        document.removeEventListener('pointerdown', arrancar, true);
        if (!store.get('pausado', false) && audio.paused) audio.play().catch(function () {});
      };
      document.addEventListener('pointerdown', arrancar, true);
    }
  }

  function iniciar() {
    fetch(RUTA + 'musica.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (d) {
        lista = (Array.isArray(d) ? d : [])
          .map(function (x) { return typeof x === 'string' ? { src: x } : x; })
          .filter(function (x) { return x && typeof x.src === 'string' && EXT.test(x.src) && !/^(https?:)?\/\//.test(x.src); });
        if (!lista.length) { console.info('Música: agrega mp3 en musica/ y escribe sus nombres en musica/musica.json'); return; }
        estilos(); construir(); eventos(); cargarPista(0, false); pintarPlay();
      });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();