import * as THREE from 'three';

/* Extras de Navidad 3D. No modifica main.js. */
(function () {
  'use strict';

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('nvx_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('nvx_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  /* ---------- Datos de los creditos (editar aqui) ---------- */
  var PROTAGONISTAS = [{ nombre: 'Cristian', edad: 22 }, { nombre: 'Leidy', edad: 31 }];
  // Fecha en que empezo la relacion: año, mes (0 = enero, 7 = agosto), dia
  var INICIO = new Date(2026, 7, 24, 0, 0, 0, 0);

  var REGALOS = [
    'Un abrazo largo, de esos que arreglan el día.',
    'Un cupón válido por una noche de películas y chocolate caliente.',
    'Una promesa: este diciembre vamos a reírnos mucho.',
    'Un deseo: que todo lo que sueñas encuentre su camino.',
    'Un cupón válido por tu canción favorita, la que tú quieras.',
    'Una estrella para ti: brilla incluso cuando no lo notas.',
    'Un recordatorio: eres el mejor regalo de este año.',
    'Un cupón válido por una cena preparada con cariño.',
    'Una pregunta: ¿cuál es tu recuerdo favorito de esta Navidad?',
    'Un secreto: la luz del árbol brilla más cuando estás cerca.'
  ];

  /* ---------- Limpieza de emojis en la interfaz ---------- */
  function esEmoji(cp) {
    return (cp >= 0x1F000 && cp <= 0x1FAFF) || (cp >= 0x2600 && cp <= 0x27BF) || (cp >= 0x2B00 && cp <= 0x2BFF) || cp === 0xFE0F || cp === 0x200D;
  }
  function sinEmoji(s) {
    var out = '';
    for (var ch of s) { if (!esEmoji(ch.codePointAt(0))) out += ch; }
    return out;
  }
  function limpiarNodo(n) {
    if (n.nodeType === 3) {
      var t = sinEmoji(n.nodeValue);
      if (t !== n.nodeValue) n.nodeValue = t;
    } else if (n.nodeType === 1 && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE' && n.tagName !== 'CANVAS') {
      for (var c = n.firstChild; c; c = c.nextSibling) limpiarNodo(c);
    }
  }
  function vigilarEmojis() {
    limpiarNodo(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') limpiarNodo(m.target);
        else m.addedNodes.forEach(limpiarNodo);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- Estilos de los creditos (efecto Star Wars) ---------- */
  function estilosCreditos() {
    var s = document.createElement('style');
    s.textContent =
      '.nvx-sw{position:fixed;inset:0;z-index:95;background:radial-gradient(ellipse at 50% 100%,#0a1230 0%,#02040b 70%);overflow:hidden;color:#ffd36b;font-family:Franklin Gothic Medium,Arial Narrow,Arial,sans-serif}' +
      '.nvx-sw-stars{position:absolute;top:0;left:0;width:1px;height:1px}' +
      '.nvx-sw-persp{position:absolute;left:0;right:0;top:0;bottom:64px;perspective:430px;overflow:hidden;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 30%,#000 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 30%,#000 100%)}' +
      '.nvx-sw-plano{position:absolute;top:0;bottom:0;left:50%;width:min(700px,94vw);transform-origin:50% 100%;transform:translateX(-50%) rotateX(28deg)}' +
      '.nvx-sw-texto{position:absolute;left:0;right:0;top:0;text-align:center;font-size:clamp(20px,3.3vw,34px);line-height:1.55;font-weight:700;text-shadow:1px 1px 0 #b8860b,2px 2px 0 #9a7000,3px 3px 0 #6b4d00,4px 5px 8px rgba(0,0,0,.75);animation:nvx-crawl var(--dur,120s) linear infinite}' +
      '.nvx-sw-pausa .nvx-sw-texto{animation-play-state:paused}' +
      '@keyframes nvx-crawl{from{transform:translateY(var(--ini,600px))}to{transform:translateY(var(--fin,-3000px))}}' +
      '.nvx-sw-texto p{margin:0 0 1.1em}' +
      '.nvx-sw-peq{font-size:.8em;letter-spacing:.3em}' +
      '.nvx-sw-sec{margin-top:2em!important;font-size:.85em;letter-spacing:.35em;color:#fff4dc}' +
      '.nvx-sw-h1{font:700 2.6em Georgia,serif;letter-spacing:.06em;text-transform:uppercase}' +
      '.nvx-sw-grande{font-size:1.15em;color:#ffe9b0}' +
      '.nvx-sw-ctrl{position:absolute;top:12px;right:12px;display:flex;gap:8px;z-index:3}' +
      '.nvx-sw-ctrl button{background:rgba(0,0,0,.55);color:#ffd36b;border:1px solid rgba(255,211,107,.6);border-radius:10px;padding:8px 14px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}' +
      '.nvx-sw-ctrl button:hover{background:rgba(255,211,107,.2)}' +
      '.nvx-sw-hud{position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:center;justify-content:center;gap:12px;background:linear-gradient(to top,rgba(0,0,0,.92),rgba(0,0,0,.45));border-top:1px solid rgba(255,211,107,.35);font:700 clamp(12px,2.2vw,18px) Franklin Gothic Medium,Arial,sans-serif;letter-spacing:.08em;color:#ffe9b0;font-variant-numeric:tabular-nums;text-align:center;padding:0 10px}' +
      '.nvx-sw-hud-et{color:#ffd36b;font-size:.7em;letter-spacing:.3em}';
    document.head.appendChild(s);
  }

  /* ---------- Confeti, estrellas y ventanas ---------- */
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

  var modalEl = null, focoPrevio = null;
  function cerrarModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
      if (focoPrevio && focoPrevio.focus) { focoPrevio.focus(); focoPrevio = null; }
    }
  }
  function atraparFoco(cont, e) {
    if (e.key !== 'Tab') return;
    var f = cont.querySelectorAll('button,a[href],input,textarea,[tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function modal(titulo, nodo) {
    var prev = focoPrevio || document.activeElement;
    cerrarModal();
    focoPrevio = prev;
    modalEl = el('div', 'nvx-modal');
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    var box = el('div', 'nvx-caja');
    var x = el('button', 'nvx-x', 'Cerrar'); x.onclick = cerrarModal;
    box.appendChild(x); box.appendChild(el('h2', '', titulo)); box.appendChild(nodo);
    modalEl.appendChild(box);
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) cerrarModal(); });
    modalEl.addEventListener('keydown', function (e) { atraparFoco(box, e); });
    document.body.appendChild(modalEl);
    x.focus();
  }

  function abrirRegalo() {
    var n = store.get('regalos', 0) + 1; store.set('regalos', n);
    var d = el('div');
    d.appendChild(el('p', 'nvx-texto', REGALOS[Math.floor(Math.random() * REGALOS.length)]));
    d.appendChild(el('p', 'nvx-peq', 'Regalos abiertos: ' + n));
    var b = el('button', 'nvx-btn', 'Abrir otro regalo'); b.onclick = abrirRegalo; d.appendChild(b);
    modal('Regalo sorpresa', d); confeti(160); if (window.NavidadSonidos) window.NavidadSonidos.confeti();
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
      lista.push(v); store.set('deseos', lista.slice(-50)); t.value = ''; pintar(); estrellaFugaz(); confeti(40); if (window.NavidadSonidos) window.NavidadSonidos.destello();
    };
    pintar(); d.appendChild(t); d.appendChild(b); d.appendChild(ul);
    modal('Pide un deseo', d);
  }

  function cuentaTexto() {
    if (window.NavidadCuenta) return window.NavidadCuenta(false);
    var n = new Date(), y = n.getFullYear();
    if (n.getMonth() === 11 && n.getDate() === 24) return '¡Hoy es Nochebuena!';
    if (n.getMonth() === 11 && n.getDate() === 25) return '¡Feliz Navidad!';
    var obj = new Date(y, 11, 24);
    if (n >= new Date(y, 11, 26)) obj = new Date(y + 1, 11, 24);
    var s = Math.floor((obj - n) / 1000);
    var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    return 'Navidad: ' + dd + 'd ' + hh + 'h ' + mm + 'm ' + ss + 's';
  }

  /* ---------- Creditos: texto que sube en 3D, con contador en vivo ---------- */
  var nf = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nf4 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  function pad(n, l) { return String(n).padStart(l || 2, '0'); }
  var DIA = 864e5;

  function diferencia(ini, ahora) {
    if (ahora < ini) return { m: 0, d: 0, h: 0, mi: 0, s: 0, ms: 0 };
    var m = (ahora.getFullYear() - ini.getFullYear()) * 12 + (ahora.getMonth() - ini.getMonth());
    var ref = new Date(ini.getFullYear(), ini.getMonth() + m, ini.getDate(), 0, 0, 0, 0);
    if (ref > ahora) { m--; ref = new Date(ini.getFullYear(), ini.getMonth() + m, ini.getDate(), 0, 0, 0, 0); }
    var r = ahora - ref;
    return { m: m, d: Math.floor(r / DIA), h: Math.floor(r % DIA / 36e5), mi: Math.floor(r % 36e5 / 6e4), s: Math.floor(r % 6e4 / 1e3), ms: r % 1e3 };
  }
  function textoTiempo(df) {
    return df.m + (df.m === 1 ? ' mes  ' : ' meses  ') + df.d + (df.d === 1 ? ' día  ' : ' días  ') + pad(df.h) + ' h  ' + pad(df.mi) + ' min  ' + pad(df.s) + ' s  ' + pad(df.ms, 3) + ' ms';
  }
  var cacheSab = { dia: -1, n: 0 };
  function sabados(T, ahora) {
    var dias = Math.floor(T / DIA);
    if (cacheSab.dia !== dias) {
      var n = 0;
      for (var i = 0; i <= dias; i++) {
        var f = new Date(INICIO.getFullYear(), INICIO.getMonth(), INICIO.getDate() + i);
        if (f.getDay() === 6 && f <= ahora) n++;
      }
      cacheSab = { dia: dias, n: n };
    }
    return cacheSab.n;
  }
  function proximoMes(ahora) {
    var c = new Date(ahora.getFullYear(), ahora.getMonth(), INICIO.getDate());
    if (c <= ahora) c = new Date(ahora.getFullYear(), ahora.getMonth() + 1, INICIO.getDate());
    return c;
  }
  function proximoAniv(ahora) {
    var y = INICIO.getFullYear() + 1, c = new Date(y, INICIO.getMonth(), INICIO.getDate());
    while (c <= ahora) { y++; c = new Date(y, INICIO.getMonth(), INICIO.getDate()); }
    return c;
  }
  function fechaLarga(f) { return f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function diasHasta(f, ahora) { return Math.max(0, Math.ceil((f - ahora) / DIA)); }

  var CURIOSIDADES = [
    function (T) { return 'La Tierra giró sobre su propio eje ' + nf4.format(T / 86164090.5) + ' veces desde que empezaron.'; },
    function (T) { return 'Dieron ' + nf4.format(T / (365.256363 * DIA)) + ' de vuelta alrededor del Sol: unos ' + nf.format(T / 1000 * 29.78) + ' km recorridos juntos por el espacio.'; },
    function (T) { return 'Solo por girar con la Tierra, en Bogotá se han movido unos ' + nf.format(T / 36e5 * 1668) + ' km (cerca de 1.668 km por hora).'; },
    function (T) { return 'Junto al Sistema Solar viajaron unos ' + nf.format(T / 1000 * 230) + ' km por la Vía Láctea (cerca de 230 km por segundo).'; },
    function (T) { return 'A 900 km/h, la velocidad de un avión comercial, habrían dado ' + nf2.format(T / 36e5 * 900 / 40075) + ' vueltas a la Tierra.'; },
    function (T) { return 'La Luna completó ' + nf4.format(T / (29.530588 * DIA)) + ' ciclos de luna nueva a luna nueva.'; },
    function (T) { return 'Sus corazones han latido unas ' + nf.format(T / 6e4 * 70 * 2) + ' veces entre los dos (70 por minuto cada uno).'; },
    function (T) { return 'En ese tiempo bombearon unos ' + nf.format(T / 6e4 * 5 * 2) + ' litros de sangre entre los dos (5 litros por minuto cada uno).'; },
    function (T) { return 'Han respirado cerca de ' + nf.format(T / 6e4 * 16 * 2) + ' veces compartiendo el mismo aire.'; },
    function (T) { return 'Han parpadeado unas ' + nf.format(T / 6e4 * 17 * 2) + ' veces, a veces mirándose.'; },
    function (T) { return 'Han dado unos ' + nf.format(T / DIA * 7000 * 2) + ' pasos entre los dos (7.000 al día cada uno).'; },
    function (T) { return 'Cada uno ha dormido unas ' + nf.format(T / 36e5 / 3) + ' horas (8 por noche) y soñado durante unas ' + nf.format(T / 36e5 / 12) + '.'; },
    function (T) { var m = T / (30.44 * DIA); return 'El cabello les creció unos ' + nf2.format(m * 1.25) + ' cm y las uñas unos ' + nf2.format(m * 3.5) + ' mm.'; },
    function (T) { return 'Si cada uno hubiera tomado dos tazas de chocolate caliente al día, serían ' + nf.format(T / DIA * 4) + ' tazas.'; },
    function (T, ah) { return 'Han visto ' + nf.format(Math.floor(T / DIA)) + ' amaneceres y ' + nf.format(sabados(T, ah)) + ' sábados juntos.'; },
    function (T) { return 'Han vivido ' + nf2.format(T / (7 * DIA)) + ' semanas juntos, el ' + nf2.format(T / (365.25 * DIA) * 100) + ' % de un año.'; },
    function (T) { return 'Equivale a ' + nf.format(T / 21e4) + ' canciones de tres minutos y medio.'; },
    function (T) { return 'En total: ' + nf.format(T / DIA) + ' días, ' + nf.format(T / 36e5) + ' horas, ' + nf.format(T / 6e4) + ' minutos o ' + nf.format(T / 1000) + ' segundos.'; },
    function (T, ah) {
      var y = ah.getFullYear(), n = new Date(y, 11, 25);
      if (ah.getMonth() === 11 && ah.getDate() === 25) return 'Hoy es Navidad. Feliz Navidad.';
      if (ah >= new Date(y, 11, 26)) n = new Date(y + 1, 11, 25);
      return 'Faltan ' + diasHasta(n, ah) + ' días para la Navidad (25 de diciembre).';
    },
    function (T, ah) { return 'Faltan ' + diasHasta(new Date(ah.getFullYear() + 1, 0, 1), ah) + ' días para recibir el Año Nuevo.'; },
    function (T, ah) {
      var p = proximoMes(ah), r = p - ah;
      return 'Su próximo mesiversario es el ' + p.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }) + ': faltan ' + Math.floor(r / DIA) + ' d, ' + Math.floor(r % DIA / 36e5) + ' h, ' + Math.floor(r % 36e5 / 6e4) + ' min y ' + Math.floor(r % 6e4 / 1e3) + ' s.';
    },
    function (T, ah) {
      var a = proximoAniv(ah), n = a.getFullYear() - INICIO.getFullYear(), pct = Math.min(100, T / (a - INICIO) * 100);
      return 'Faltan ' + diasHasta(a, ah) + ' días para ' + (n === 1 ? 'su primer aniversario' : 'su aniversario número ' + n) + ' (' + fechaLarga(a) + '). Van ' + nf2.format(pct) + ' % del camino.';
    }
  ];

  function abrirCreditos() {
    cerrarModal();
    var ov = el('div', 'nvx-sw');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');

    var estrellas = el('div', 'nvx-sw-stars'), sh = [];
    for (var i = 0; i < 160; i++) {
      sh.push((Math.random() * 100).toFixed(2) + 'vw ' + (Math.random() * 100).toFixed(2) + 'vh 0 ' + (Math.random() < 0.2 ? 1 : 0) + 'px rgba(255,255,255,' + (0.3 + Math.random() * 0.7).toFixed(2) + ')');
    }
    estrellas.style.boxShadow = sh.join(',');
    ov.appendChild(estrellas);

    var ctrl = el('div', 'nvx-sw-ctrl');
    var bPausa = el('button', '', 'Pausa'), bRei = el('button', '', 'Reiniciar'), bCer = el('button', '', 'Cerrar');
    ctrl.appendChild(bPausa); ctrl.appendChild(bRei); ctrl.appendChild(bCer);
    ov.appendChild(ctrl);

    var persp = el('div', 'nvx-sw-persp'), plano = el('div', 'nvx-sw-plano'), texto = el('div', 'nvx-sw-texto');
    function linea(cls, txt) { var p = el('p', cls, txt); texto.appendChild(p); return p; }
    linea('nvx-sw-peq', 'UNA NOCHE DE NAVIDAD');
    linea('nvx-sw-peq', 'Y UNA HISTORIA DE AMOR');
    linea('nvx-sw-sec', 'PROTAGONISTAS');
    linea('nvx-sw-h1', PROTAGONISTAS.map(function (p) { return p.nombre; }).join(' y '));
    PROTAGONISTAS.forEach(function (p) { linea('', p.nombre + ', ' + p.edad + ' años'); });
    linea('nvx-sw-sec', 'JUNTOS DESDE');
    linea('', fechaLarga(INICIO));
    linea('nvx-sw-sec', 'TIEMPO JUNTOS');
    var lineaTiempo = linea('nvx-sw-grande', '');
    linea('', 'Calculado con la fecha y hora de tu equipo.');
    linea('nvx-sw-sec', 'CURIOSIDADES');
    var items = CURIOSIDADES.map(function () { return linea('', ''); });
    linea('nvx-sw-sec', 'FIN');
    linea('', 'Feliz Navidad para ustedes.');
    linea('', ' ');
    plano.appendChild(texto); persp.appendChild(plano); ov.appendChild(persp);

    var hud = el('div', 'nvx-sw-hud'), hudTxt = el('span');
    hud.appendChild(el('span', 'nvx-sw-hud-et', 'JUNTOS HACE')); hud.appendChild(hudTxt);
    ov.appendChild(hud);

    var prevCred = focoPrevio || document.activeElement;
    cerrarModal();
    focoPrevio = prevCred;
    ov.addEventListener('keydown', function (e) { atraparFoco(ctrl, e); });
    document.body.appendChild(ov);
    modalEl = ov;
    bCer.focus();

    var ph = plano.clientHeight, ch = texto.scrollHeight;
    texto.style.setProperty('--ini', ph + 'px');
    texto.style.setProperty('--fin', (-ch) + 'px');
    texto.style.setProperty('--dur', ((ph + ch) / 38) + 's');

    bCer.onclick = cerrarModal;
    bPausa.onclick = function () { ov.classList.toggle('nvx-sw-pausa'); bPausa.textContent = ov.classList.contains('nvx-sw-pausa') ? 'Continuar' : 'Pausa'; };
    bRei.onclick = function () { texto.style.animation = 'none'; void texto.offsetWidth; texto.style.animation = ''; };

    var fr = 0;
    function tic() {
      if (!document.body.contains(ov)) return;
      var ahora = new Date(), T = Math.max(0, ahora - INICIO), t = textoTiempo(diferencia(INICIO, ahora));
      hudTxt.textContent = t;
      if (fr++ % 3 === 0) {
        lineaTiempo.textContent = t;
        for (var k = 0; k < CURIOSIDADES.length; k++) items[k].textContent = CURIOSIDADES[k](T, ahora);
      }
      requestAnimationFrame(tic);
    }
    tic();
  }

  /* ---------- Escena 3D ---------- */
  var escena = null, camara = null, animar = [];

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, o) { var s = 0, a = 0.5, f = 1, t = 0; for (var i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); t += a; f *= 2; a *= 0.5; } return s / t; }
  var AWAY = new THREE.Vector3(-19, 0, -27).normalize();
  function polar(d, deg) { var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return new THREE.Vector3((AWAY.x * c - AWAY.z * s) * d, 0, (AWAY.x * s + AWAY.z * c) * d); }
  var PANT = polar(52, 0), HOUSE = polar(54, 120), MSG = polar(44, -120), DANCE = polar(26, -150);
  function groundY(x, z) {
    var r = Math.hypot(x, z);
    var k = THREE.MathUtils.smoothstep(r, 9, 30);
    var hd = Math.hypot(x - HOUSE.x, z - HOUSE.z);
    k *= THREE.MathUtils.smoothstep(hd, 17, 30);
    return ((fbm(x * 0.045 + 100, z * 0.045 + 100, 4) - 0.45) * 7 + (fbm(x * 0.35, z * 0.35, 3) - 0.5) * 0.35) * k + (fbm(x * 1.7, z * 1.7, 2) - 0.5) * 0.05 * (hd < 17 ? 0 : 1);
  }

  function enganchar(scene) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    m.frustumCulled = false;
    m.onBeforeRender = function (r, s, c) {
      camara = c;
      var t = performance.now() / 1000;
      animar.slice().forEach(function (f) { f(t); });
    };
    scene.add(m);
  }

  var bastonCache = null;
  function baston() {
    if (bastonCache) return bastonCache;
    var cc = document.createElement('canvas'); cc.width = 64; cc.height = 256;
    var c2 = cc.getContext('2d'); c2.fillStyle = '#f8f8f8'; c2.fillRect(0, 0, 64, 256); c2.fillStyle = '#c1121f';
    for (var k = -64; k < 320; k += 48) { c2.beginPath(); c2.moveTo(0, k); c2.lineTo(64, k + 30); c2.lineTo(64, k + 54); c2.lineTo(0, k + 24); c2.fill(); }
    var ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1, 4);
    var cp = new THREE.CurvePath();
    cp.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.0, 0)));
    cp.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(0, 1.45, 0), new THREE.Vector3(0.5, 1.45, 0), new THREE.Vector3(0.5, 1.0, 0)));
    bastonCache = { geo: new THREE.TubeGeometry(cp, 40, 0.07, 10), mat: new THREE.MeshStandardMaterial({ map: ct, roughness: 0.3 }) };
    return bastonCache;
  }

  function decorar(scene) {
    var g = new THREE.Group(); g.name = 'nvx-decoracion'; scene.add(g);
    var Y = 0.05;
    var M = function (c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o || {})); };

    var rug = new THREE.Mesh(new THREE.CircleGeometry(3.0, 64), M(0x8f1d22, { roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.y = Y; rug.receiveShadow = true; g.add(rug);
    var aro1 = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.05, 8, 96), M(0xf4f4f6, { roughness: 0.6 }));
    aro1.rotation.x = Math.PI / 2; aro1.position.y = Y + 0.02; g.add(aro1);
    var aro2 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.07, 8, 96), M(0xffc84a, { metalness: 0.8, roughness: 0.3 }));
    aro2.rotation.x = Math.PI / 2; aro2.position.y = Y + 0.03; g.add(aro2);

    var bt = baston();
    for (var i = 0; i < 8; i++) {
      var a = (i + 0.5) / 8 * Math.PI * 2;
      var cane = new THREE.Mesh(bt.geo, bt.mat);
      cane.position.set(Math.cos(a) * 2.35, Y, Math.sin(a) * 2.35);
      cane.rotation.y = -a; cane.castShadow = true; g.add(cane);
    }

    var petalGeo = new THREE.SphereGeometry(1, 10, 8);
    var petalMats = [M(0xb3121b, { roughness: 0.6 }), M(0xd62832, { roughness: 0.6 })];
    var leafMat = M(0x1f6a30, { roughness: 0.8 });
    var centerMat = M(0xffc84a, { metalness: 0.4, roughness: 0.4 });
    for (var j = 0; j < 6; j++) {
      var aj = j / 6 * Math.PI * 2;
      var fl = new THREE.Group();
      fl.position.set(Math.cos(aj) * 1.95, Y + 0.05, Math.sin(aj) * 1.95);
      for (var l = 0; l < 6; l++) {
        var lf = new THREE.Mesh(petalGeo, leafMat); lf.scale.set(0.3, 0.03, 0.12);
        var al = l / 6 * Math.PI * 2 + 0.3;
        lf.position.set(Math.cos(al) * 0.3, 0, Math.sin(al) * 0.3); lf.rotation.y = -al; fl.add(lf);
      }
      for (var layer = 0; layer < 2; layer++) {
        for (var p = 0; p < 6; p++) {
          var ap = p / 6 * Math.PI * 2 + layer * 0.5;
          var pt = new THREE.Mesh(petalGeo, petalMats[layer]);
          pt.scale.set(0.22 - layer * 0.04, 0.03, 0.09 - layer * 0.015);
          pt.position.set(Math.cos(ap) * (0.2 - layer * 0.05), 0.06 + layer * 0.04, Math.sin(ap) * (0.2 - layer * 0.05));
          pt.rotation.y = -ap; pt.rotation.z = 0.2; fl.add(pt);
        }
      }
      var cen = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), centerMat); cen.position.y = 0.14; fl.add(cen);
      g.add(fl);
    }

    var NB = 40;
    var bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NB);
    bulbs.frustumCulled = false;
    var d0 = new THREE.Object3D();
    for (var b = 0; b < NB; b++) {
      var ab = b / NB * Math.PI * 2;
      d0.position.set(Math.cos(ab) * 2.7, Y + 0.12, Math.sin(ab) * 2.7); d0.updateMatrix(); bulbs.setMatrixAt(b, d0.matrix);
    }
    var cols = [new THREE.Color(2.2, 0.3, 0.3), new THREE.Color(2.2, 1.7, 0.4), new THREE.Color(0.4, 2, 0.6), new THREE.Color(2, 2, 2)];
    for (var q = 0; q < NB; q++) bulbs.setColorAt(q, cols[q % 4]);
    g.add(bulbs);
    var tmp = new THREE.Color();
    animar.push(function (t) {
      var s = Math.floor(t * 3);
      for (var u = 0; u < NB; u++) { tmp.copy(cols[(u + s) % 4]).multiplyScalar((u + s) % 3 === 0 ? 1 : 0.3); bulbs.setColorAt(u, tmp); }
      bulbs.instanceColor.needsUpdate = true;
    });
  }

  /* Decora los espacios vacios del escenario: arboles pequenos, farolas, gruesos de nieve, regalos, munecos y caminos de luces */
  function decorarEspacios(scene) {
    var rnd = mulberry32(20261232);
    var Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(), E = new THREE.Euler();
    function setM(im, i, x, y, z, sx, sy, sz, ry) { Q.setFromEuler(E.set(0, ry || 0, 0)); Mx.compose(Pv.set(x, y, z), Q, Sv.set(sx, sy, sz)); im.setMatrixAt(i, Mx); }
    function MS(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {})); }
    function inst(geo, mat, n) { var im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; scene.add(im); return im; }
    var PAL = [new THREE.Color(2.2, 0.3, 0.3), new THREE.Color(2.2, 1.7, 0.4), new THREE.Color(0.4, 2, 0.6), new THREE.Color(2, 2, 2), new THREE.Color(0.4, 0.8, 2.2)];

    var puntos = [], caminos = [], luces = [];
    var prohibidas = [[0, 0, 19], [PANT.x, PANT.z, 26], [HOUSE.x, HOUSE.z, 22], [MSG.x, MSG.z, 11], [DANCE.x, DANCE.z, 11]];
    function libre(x, z, sep) {
      if (Math.hypot(x, z) > 66) return false;
      var i;
      for (i = 0; i < prohibidas.length; i++) if (Math.hypot(x - prohibidas[i][0], z - prohibidas[i][1]) < prohibidas[i][2]) return false;
      for (i = 0; i < caminos.length; i++) if (Math.hypot(x - caminos[i].x, z - caminos[i].z) < 3) return false;
      for (i = 0; i < puntos.length; i++) if (Math.hypot(x - puntos[i].x, z - puntos[i].z) < sep) return false;
      return true;
    }
    function colocar(n, sep) {
      var out = [], tries = 0;
      while (out.length < n && tries < n * 80) {
        tries++;
        var a = rnd() * Math.PI * 2, r = 14 + rnd() * 52, x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (libre(x, z, sep)) { var p = { x: x, z: z, y: groundY(x, z) }; puntos.push(p); out.push(p); }
      }
      return out;
    }

    // Caminos de luces desde el centro hacia cada punto de interes
    function camino(dest, fin) {
      var len = Math.hypot(dest.x, dest.z), dx = dest.x / len, dz = dest.z / len, px = -dz, pz = dx;
      for (var r = 12; r < fin; r += 2.4) {
        for (var s = -1; s <= 1; s += 2) {
          var x = dx * r + px * s * 1.2, z = dz * r + pz * s * 1.2;
          luces.push({ x: x, z: z, y: groundY(x, z), k: luces.length }); caminos.push({ x: x, z: z });
        }
      }
    }
    camino(PANT, 26); camino(HOUSE, 31); camino(MSG, 33); camino(DANCE, 17);
    if (luces.length) {
      var lb = inst(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), luces.length);
      luces.forEach(function (p, i) { setM(lb, i, p.x, p.y + 0.15, p.z, 1, 1, 1, 0); lb.setColorAt(i, PAL[i % 5]); });
      animar.push(function (t) {
        var s = Math.floor(t * 4);
        for (var i = 0; i < luces.length; i++) lb.setColorAt(i, PAL[(luces[i].k + s) % 5]);
        lb.instanceColor.needsUpdate = true;
      });
    }

    // Arboles navidenos pequenos con adornos
    var ar = colocar(34, 7), NT = ar.length;
    if (NT) {
      var verde = MS(0x1f6a30, { emissive: 0x0a2a10, emissiveIntensity: 0.5 });
      var tiers = [[1.25, 1.6, 0.9], [0.95, 1.5, 1.7], [0.65, 1.4, 2.45]];
      var tronco = inst(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 6), MS(0x4a3220), NT);
      var tm = tiers.map(function (t) { return inst(new THREE.ConeGeometry(t[0], t[1], 10), verde, NT); });
      var nieve = inst(new THREE.ConeGeometry(0.42, 0.6, 10), MS(0xf2f6ff, { roughness: 0.95 }), NT);
      var estr = inst(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 0.5), fog: false }), NT);
      var NO = 7, orn = inst(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NT * NO);
      ar.forEach(function (p, i) {
        var s = 0.9 + rnd() * 0.9, ry = rnd() * 6.28;
        setM(tronco, i, p.x, p.y + 0.35 * s, p.z, s, s, s, ry);
        tiers.forEach(function (t, k) { setM(tm[k], i, p.x, p.y + (t[2] + t[1] / 2) * s, p.z, s, s, s, ry); });
        setM(nieve, i, p.x, p.y + 3.55 * s, p.z, s, s, s, ry);
        setM(estr, i, p.x, p.y + 3.98 * s, p.z, s, s, s, ry);
        for (var j = 0; j < NO; j++) {
          var t = tiers[j % 3], fr = 0.25 + rnd() * 0.5, ang = rnd() * 6.28, rr = t[0] * (1 - fr) * 1.02;
          setM(orn, i * NO + j, p.x + Math.cos(ang) * rr * s, p.y + (t[2] + fr * t[1]) * s, p.z + Math.sin(ang) * rr * s, s, s, s, 0);
          orn.setColorAt(i * NO + j, PAL[Math.floor(rnd() * 5)]);
        }
      });
    }

    // Farolas con halo
    var fa = colocar(16, 12), NF = fa.length;
    if (NF) {
      var poste = inst(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 6), MS(0x23252c, { metalness: 0.5 }), NF);
      var foco = inst(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2), fog: false }), NF);
      var tapa = inst(new THREE.ConeGeometry(0.32, 0.25, 8), MS(0x23252c), NF);
      var hc = document.createElement('canvas'); hc.width = hc.height = 64;
      var hx = hc.getContext('2d'), hg = hx.createRadialGradient(32, 32, 0, 32, 32, 32);
      hg.addColorStop(0, 'rgba(255,255,255,1)'); hg.addColorStop(0.35, 'rgba(255,255,255,.35)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64);
      var halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), color: 0xffcc88, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      fa.forEach(function (p, i) {
        setM(poste, i, p.x, p.y + 1.2, p.z, 1, 1, 1, 0);
        setM(foco, i, p.x, p.y + 2.5, p.z, 1, 1, 1, 0);
        setM(tapa, i, p.x, p.y + 2.85, p.z, 1, 1, 1, 0);
        var sp = new THREE.Sprite(halo); sp.scale.set(3.2, 3.2, 1); sp.position.set(p.x, p.y + 2.5, p.z); scene.add(sp);
      });
    }

    // Montones de nieve y rocas
    var ro = colocar(26, 4), NR = ro.length;
    if (NR) {
      var rocas = inst(new THREE.IcosahedronGeometry(1, 0), MS(0xdfe8ff, { roughness: 1 }), NR);
      ro.forEach(function (p, i) { var a = 0.5 + rnd() * 1.1; setM(rocas, i, p.x, p.y + a * 0.12, p.z, a, a * 0.6, a * (0.8 + rnd() * 0.5), rnd() * 6.28); });
    }

    // Grupos de regalos
    var gr = colocar(10, 8), NG = gr.length * 3;
    if (NG) {
      var caja = inst(new THREE.BoxGeometry(1, 1, 1), MS(0xffffff, { roughness: 0.5 }), NG);
      var ribA = inst(new THREE.BoxGeometry(1, 1, 1), MS(0xffc84a, { metalness: 0.6, roughness: 0.3 }), NG);
      var ribB = inst(new THREE.BoxGeometry(1, 1, 1), MS(0xffc84a, { metalness: 0.6, roughness: 0.3 }), NG);
      var lazo = inst(new THREE.SphereGeometry(1, 8, 6), MS(0xffc84a, { metalness: 0.6, roughness: 0.3 }), NG);
      var cc = [0xc1121f, 0x1f7a3a, 0x2f7de1, 0xf2f2f2, 0x6a1b9a, 0xd4a017], col = new THREE.Color(), n = 0;
      gr.forEach(function (p) {
        for (var k = 0; k < 3; k++) {
          var w = 0.6 + rnd() * 0.6, h = 0.5 + rnd() * 0.6, d = 0.6 + rnd() * 0.6, a = rnd() * 6.28, ox = Math.cos(a) * 0.9, oz = Math.sin(a) * 0.9, ry = rnd() * 6.28;
          var y = groundY(p.x + ox, p.z + oz);
          setM(caja, n, p.x + ox, y + h / 2, p.z + oz, w, h, d, ry); caja.setColorAt(n, col.setHex(cc[Math.floor(rnd() * cc.length)]));
          setM(ribA, n, p.x + ox, y + h / 2, p.z + oz, w * 1.04, h * 1.04, d * 0.2, ry);
          setM(ribB, n, p.x + ox, y + h / 2, p.z + oz, w * 0.2, h * 1.04, d * 1.04, ry);
          setM(lazo, n, p.x + ox, y + h + 0.05, p.z + oz, Math.min(w, d) * 0.22, 0.1, Math.min(w, d) * 0.22, ry);
          n++;
        }
      });
    }

    // Munecos de nieve (copias del existente) y bastones gigantes
    var base = window.__muneco;
    if (base) {
      colocar(5, 10).forEach(function (p) {
        var c = base.clone(true);
        c.position.set(p.x, p.y, p.z); c.scale.setScalar(base.scale.x * (0.55 + rnd() * 0.3)); c.lookAt(0, p.y, 0); scene.add(c);
      });
    }
    var bt = baston();
    colocar(10, 7).forEach(function (p) {
      var m = new THREE.Mesh(bt.geo, bt.mat), s = 2.2 * (0.8 + rnd() * 0.5);
      m.position.set(p.x, p.y, p.z); m.scale.setScalar(s); m.rotation.y = rnd() * 6.28; scene.add(m);
    });
  }


  function b64e(t) { return btoa(unescape(encodeURIComponent(t))); }
  function abrirCrearEnlace() {
    var d = el('div');
    var pDesc = el('p', 'nvx-peq', 'Crea un enlace personalizado con tu dedicatoria para compartir por WhatsApp:');
    var lblP = el('label', '', 'Para:'); lblP.style.cssText = 'display:block;margin:8px 0;font-size:13px;color:#cfd8ee';
    var inpP = el('input'); inpP.type = 'text'; inpP.maxLength = 40; inpP.placeholder = 'Nombre de quien recibe (opcional)';
    inpP.style.cssText = 'display:block;width:100%;margin-top:4px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:#14204a;color:#fff;font:inherit';
    lblP.appendChild(inpP);

    var lblD = el('label', '', 'De:'); lblD.style.cssText = 'display:block;margin:8px 0;font-size:13px;color:#cfd8ee';
    var inpD = el('input'); inpD.type = 'text'; inpD.maxLength = 40; inpD.placeholder = 'Tu nombre (opcional)';
    inpD.style.cssText = inpP.style.cssText;
    lblD.appendChild(inpD);

    var lblM = el('label', '', 'Mensaje navideño:'); lblM.style.cssText = 'display:block;margin:8px 0;font-size:13px;color:#cfd8ee';
    var txtM = el('textarea', 'nvx-area'); txtM.rows = 3; txtM.maxLength = 280; txtM.placeholder = 'Escribe tu mensaje especial de Navidad...';
    lblM.appendChild(txtM);

    var out = el('input'); out.type = 'text'; out.readOnly = true; out.placeholder = 'Aquí aparecerá tu enlace...';
    out.style.cssText = 'display:block;width:100%;margin:10px 0 6px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,211,107,.4);background:rgba(0,0,0,.35);color:#ffd36b;font-size:12px';

    var estado = el('p', 'nvx-peq', '');
    var bGen = el('button', 'nvx-btn', 'Generar y copiar enlace');
    bGen.onclick = function () {
      var m = txtM.value.trim();
      if (!m) { estado.textContent = 'Escribe un mensaje primero.'; txtM.focus(); return; }
      var payload = { m: m };
      if (inpP.value.trim()) payload.p = inpP.value.trim();
      if (inpD.value.trim()) payload.d = inpD.value.trim();
      var base = location.href.split('#')[0];
      var link = base + '#m=' + b64e(JSON.stringify(payload));
      out.value = link;
      out.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          estado.textContent = '¡Enlace copiado! Ya puedes pegarlo en WhatsApp.';
        }).catch(function () {
          estado.textContent = 'Enlace listo. Cópialo desde el recuadro de arriba.';
        });
      } else {
        try { document.execCommand('copy'); estado.textContent = '¡Enlace copiado!'; } catch (e) { estado.textContent = 'Enlace listo para copiar.'; }
      }
      if (window.NavidadSonidos) window.NavidadSonidos.clic();
    };

    d.appendChild(pDesc); d.appendChild(lblP); d.appendChild(lblD); d.appendChild(lblM); d.appendChild(bGen); d.appendChild(out); d.appendChild(estado);
    modal('Crear enlace dedicado', d);
  }

  function abrirCompartirQR() {
    var d = el('div'); d.style.textAlign = 'center';
    var img = document.createElement('img');
    img.src = 'img/qr.svg'; img.alt = 'Código QR de Navidad 3D'; img.width = 190; img.height = 190;
    img.style.cssText = 'border-radius:12px;margin:6px auto 10px;display:block;max-width:65%';
    var p = el('p', 'nvx-peq', 'Escanea el código con la cámara o comparte el enlace:');
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px';
    var bCrear = el('button', 'nvx-btn', 'Dedicar enlace'); bCrear.onclick = abrirCrearEnlace;
    var bCop = el('button', 'nvx-btn', 'Copiar enlace actual');
    bCop.onclick = function () {
      var u = location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { p.textContent = '¡Enlace copiado al portapapeles!'; });
      if (window.NavidadSonidos) window.NavidadSonidos.clic();
    };
    row.appendChild(bCrear); row.appendChild(bCop);
    d.appendChild(img); d.appendChild(p); d.appendChild(row);
    modal('Compartir Navidad 3D', d);
  }

  function abrirAyudaRapida() {
    var d = el('div');
    var ul = el('ul', 'nvx-lista');
    [
      'Decora el árbol eligiendo adornos y haciendo clic sobre él.',
      'Toca la casa iluminada para abrirla y armar el pesebre.',
      'Usa los botones 1 a 5 (o las teclas 1-5) para volar entre zonas.',
      'Toca el monumento de mensajes o los bailarines para descubrir sorpresas.',
      'Doble clic en el paisaje lanza confeti; tecla H oculta la interfaz; Espacio pausa la rotación.'
    ].forEach(function (t) { ul.appendChild(el('li', '', t)); });
    d.appendChild(ul);
    modal('Guía rápida y atajos', d);
  }

  function bailarines(scene) {
    function chispas(p) {
      var N = 36, pos = new Float32Array(N * 3), vel = [];
      for (var i = 0; i < N; i++) {
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        vel.push({ x: (Math.random() - 0.5) * 3, y: Math.random() * 3 + 1, z: (Math.random() - 0.5) * 3 });
      }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({ size: 0.25, color: 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
      var t0 = performance.now(), last = t0;
      var f = function () {
        var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        var life = (now - t0) / 1200;
        if (life >= 1) { scene.remove(pts); geo.dispose(); mat.dispose(); var ix = animar.indexOf(f); if (ix >= 0) animar.splice(ix, 1); return; }
        for (var i = 0; i < N; i++) {
          vel[i].y -= 4 * dt;
          pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
        }
        geo.attributes.position.needsUpdate = true; mat.opacity = 1 - life;
      };
      animar.push(f);
    }

    document.addEventListener('nv:bailarines-clic', function (e) {
      if (e.detail && e.detail.point) chispas(e.detail.point);
    });
  }

  function esperarEscena() {
    var t = setInterval(function () {
      var m = window.__muneco;
      if (m && m.parent) {
        clearInterval(t);
        escena = m.parent;
        enganchar(escena); decorar(escena);
        try { decorarEspacios(escena); } catch (e) { console.warn('Decoracion de espacios:', e); }
        bailarines(escena);
      }
    }, 300);
  }

  /* ---------- Panel ---------- */
  function iniciar() {
    estilosCreditos();
    var p = el('div'); p.id = 'nvx-panel'; p.hidden = true;
    var c = el('div', 'nvx-cuenta'); p.appendChild(c);
    [
      ['regalo', 'Regalo sorpresa'],
      ['deseo', 'Pedir un deseo'],
      ['enlace', 'Dedicar mensaje'],
      ['qr', 'Compartir / QR'],
      ['creditos', 'Créditos'],
      ['ayuda', 'Ayuda']
    ].forEach(function (a) {
      var b = el('button', 'nvx-b', a[1]); b.dataset.acc = a[0]; p.appendChild(b);
    });
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var acc = b.dataset.acc;
      if (acc === 'regalo') abrirRegalo();
      else if (acc === 'deseo') deseo();
      else if (acc === 'enlace') abrirCrearEnlace();
      else if (acc === 'qr') abrirCompartirQR();
      else if (acc === 'creditos') abrirCreditos();
      else if (acc === 'ayuda') abrirAyudaRapida();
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
    vigilarEmojis();
    esperarEscena();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
