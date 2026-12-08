/* Extras interactivos de Navidad 3D. No modifica main.js. */
(function () {
  'use strict';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('nvx_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('nvx_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var REGALOS = [
    'Un abrazo largo, de esos que arreglan el dia.',
    'Un cupon valido por una noche de peliculas y chocolate caliente.',
    'Una promesa: este diciembre vamos a reirnos mucho.',
    'Un deseo: que todo lo que sueñas encuentre su camino.',
    'Un cupon valido por tu cancion favorita, la que tu quieras.',
    'Una estrella para ti: brilla incluso cuando no lo notas.',
    'Un recordatorio: eres mi mejor regalo de este año.',
    'Un cupon valido por una cena preparada con cariño.',
    'Una pregunta: cual es tu recuerdo favorito de esta Navidad?',
    'Un secreto: la luz del arbol brilla mas cuando estas cerca.'
  ];
  var ADVIENTO = [
    'Dia 1: empieza la cuenta regresiva, enciende una luz.', 'Dia 2: escribe una cosa por la que estas agradecido.',
    'Dia 3: manda un mensaje bonito a alguien.', 'Dia 4: escucha un villancico completo.',
    'Dia 5: toma algo caliente y respira hondo.', 'Dia 6: recuerda tu mejor Navidad.',
    'Dia 7: hoy toca sonreir sin motivo.', 'Dia 8: ayuda a alguien con algo pequeño.',
    'Dia 9: dibuja un adorno y cuelgalo.', 'Dia 10: cuenta un chiste malo de Navidad.',
    'Dia 11: ordena un rincon con musica navideña.', 'Dia 12: abraza a alguien que quieres.',
    'Dia 13: escribe una carta que no enviaras.', 'Dia 14: mira las estrellas un minuto.',
    'Dia 15: prepara una galleta o un dulce.', 'Dia 16: llama a alguien que extrañas.',
    'Dia 17: comparte una foto de un buen recuerdo.', 'Dia 18: haz una lista de deseos para el año nuevo.',
    'Dia 19: baila una cancion entera.', 'Dia 20: envuelve un regalo con cuidado.',
    'Dia 21: la noche mas larga, enciende una vela.', 'Dia 22: perdona algo pequeño.',
    'Dia 23: prepara todo para mañana.', 'Dia 24: Nochebuena. Que esta noche brille contigo.'
  ];

  var cv = null, cx = null, parts = [], raf = 0;
  function confeti(n) {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'nvx-confeti'; document.body.appendChild(cv); cx = cv.getContext('2d'); }
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    var cols = ['#ffd36b', '#c1121f', '#0b5d2a', '#ffffff', '#7fb8ff'];
    for (var i = 0; i < n; i++) {
      parts.push({ x: window.innerWidth / 2 + (Math.random() - 0.5) * 200, y: window.innerHeight * 0.6, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 14 - 4, r: 3 + Math.random() * 4, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, life: 0 });
    }
    if (!raf) raf = requestAnimationFrame(paso);
  }
  function paso() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { return p.y < cv.height + 20 && p.life < 260; });
    parts.forEach(function (p) {
      p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life++;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); cx.restore();
    });
    raf = parts.length ? requestAnimationFrame(paso) : 0;
  }

  function estrellaFugaz() {
    for (var i = 0; i < 3; i++) {
      (function (i) {
        var s = document.createElement('div');
        s.className = 'nvx-estrella';
        s.style.top = (5 + Math.random() * 30) + '%';
        s.style.left = (30 + Math.random() * 60) + '%';
        s.style.animationDelay = (i * 0.35) + 's';
        document.body.appendChild(s);
        setTimeout(function () { s.remove(); }, 2200 + i * 350);
      })(i);
    }
  }

  var modalEl = null;
  function cerrarModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
  function modal(titulo, nodo) {
    cerrarModal();
    modalEl = document.createElement('div');
    modalEl.className = 'nvx-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    var box = document.createElement('div'); box.className = 'nvx-caja';
    var x = document.createElement('button'); x.className = 'nvx-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = cerrarModal;
    var h = document.createElement('h2'); h.textContent = titulo;
    box.appendChild(x); box.appendChild(h); box.appendChild(nodo);
    modalEl.appendChild(box);
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) cerrarModal(); });
    document.body.appendChild(modalEl);
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  function abrirRegalo() {
    var n = store.get('regalos', 0) + 1; store.set('regalos', n);
    var d = el('div');
    d.appendChild(el('p', 'nvx-texto', REGALOS[Math.floor(Math.random() * REGALOS.length)]));
    d.appendChild(el('p', 'nvx-peq', 'Regalos abiertos: ' + n));
    var b = el('button', 'nvx-btn', 'Abrir otro regalo'); b.onclick = abrirRegalo; d.appendChild(b);
    modal('Regalo sorpresa', d); confeti(160);
  }

  function adviento() {
    var abiertos = store.get('adviento', []);
    var hoy = new Date();
    var todo = /adviento=todo/.test(location.search);
    var g = el('div', 'nvx-grid');
    for (var d = 1; d <= 24; d++) {
      (function (d) {
        var b = el('button', 'nvx-dia', String(d));
        var libre = todo || (hoy.getMonth() === 11 && hoy.getDate() >= d);
        if (abiertos.indexOf(d) >= 0) b.classList.add('abierto');
        if (!libre) { b.disabled = true; b.title = 'Aun no es el ' + d + ' de diciembre'; }
        b.onclick = function () {
          if (abiertos.indexOf(d) < 0) { abiertos.push(d); store.set('adviento', abiertos); }
          var c = el('div');
          c.appendChild(el('p', 'nvx-texto', ADVIENTO[d - 1]));
          var v = el('button', 'nvx-btn', 'Volver al calendario'); v.onclick = adviento; c.appendChild(v);
          modal('Dia ' + d, c); confeti(60);
        };
        g.appendChild(b);
      })(d);
    }
    var c = el('div'); c.appendChild(g);
    c.appendChild(el('p', 'nvx-peq', 'Abiertos: ' + abiertos.length + ' de 24. Cada casilla se abre desde su dia de diciembre.'));
    modal('Calendario de adviento', c);
  }

  function deseo() {
    var lista = store.get('deseos', []);
    var d = el('div');
    var t = el('textarea', 'nvx-area'); t.maxLength = 140; t.rows = 3; t.placeholder = 'Escribe tu deseo de Navidad...';
    var b = el('button', 'nvx-btn', 'Lanzar a las estrellas');
    var ul = el('ul', 'nvx-lista');
    function pintar() {
      ul.textContent = '';
      lista.slice(-5).reverse().forEach(function (x) { ul.appendChild(el('li', '', x)); });
    }
    b.onclick = function () {
      var v = t.value.trim(); if (!v) return;
      lista.push(v); store.set('deseos', lista.slice(-50)); t.value = ''; pintar(); estrellaFugaz(); confeti(40);
    };
    pintar(); d.appendChild(t); d.appendChild(b); d.appendChild(ul);
    modal('Pide un deseo', d);
  }

  var MEL = [[329.63, 1], [329.63, 1], [329.63, 2], [329.63, 1], [329.63, 1], [329.63, 2], [329.63, 1], [392, 1], [261.63, 1.5], [293.66, 0.5], [329.63, 4],
    [349.23, 1], [349.23, 1], [349.23, 1.5], [349.23, 0.5], [349.23, 1], [329.63, 1], [329.63, 1], [329.63, 0.5], [329.63, 0.5], [329.63, 1], [293.66, 1], [293.66, 1], [329.63, 1], [293.66, 2], [392, 2]];
  var ac = null, sonando = false, idx = 0, timer = 0;
  function nota() {
    if (!sonando) return;
    var f = MEL[idx][0], dur = MEL[idx][1] * 0.26, t = ac.currentTime;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
    idx = (idx + 1) % MEL.length;
    timer = setTimeout(nota, dur * 1000 + (idx === 0 ? 900 : 0));
  }
  function musica(btn) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) ac = new AC();
    sonando = !sonando;
    if (sonando) { ac.resume(); nota(); } else { clearTimeout(timer); }
    btn.textContent = sonando ? '🔇 Pausar musica' : '🎵 Musica';
  }

  function cuentaTexto() {
    var n = new Date(), y = n.getFullYear();
    if (n.getMonth() === 11 && n.getDate() === 25) return 'Feliz Navidad! 🎄';
    var obj = new Date(y, 11, 25);
    if (n >= new Date(y, 11, 26)) obj = new Date(y + 1, 11, 25);
    var s = Math.floor((obj - n) / 1000);
    var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    return 'Faltan ' + dd + 'd ' + hh + 'h ' + mm + 'm ' + ss + 's';
  }

  function iniciar() {
    var p = el('div'); p.id = 'nvx-panel'; p.hidden = true;
    var c = el('div', 'nvx-cuenta'); p.appendChild(c);
    [['regalo', '🎁 Regalo sorpresa'], ['adviento', '📅 Adviento'], ['deseo', '🌠 Pedir deseo'], ['musica', '🎵 Musica']].forEach(function (a) {
      var b = el('button', 'nvx-b', a[1]); b.dataset.acc = a[0]; p.appendChild(b);
    });
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = b.dataset.acc;
      if (a === 'regalo') abrirRegalo(); else if (a === 'adviento') adviento(); else if (a === 'deseo') deseo(); else if (a === 'musica') musica(b);
    });
    document.body.appendChild(p);
    function tic() { c.textContent = cuentaTexto(); }
    tic(); setInterval(tic, 1000);
    var esp = setInterval(function () {
      if (!document.getElementById('intro')) { p.hidden = false; clearInterval(esp); }
    }, 400);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarModal(); });
    document.addEventListener('dblclick', function (e) {
      if (e.target && e.target.tagName === 'CANVAS' && e.target.id !== 'nvx-confeti') confeti(80);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
