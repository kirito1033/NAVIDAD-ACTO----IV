import * as THREE from 'three';

/* Extras de Navidad 3D. No modifica main.js. */
(function () {
  'use strict';

  // Guarda en memoria y en localStorage: si el navegador bloquea el almacenamiento, el contador sigue funcionando mientras la pagina este abierta
  var mem = {};
  var store = {
    get: function (k, d) {
      if (k in mem) return mem[k];
      try { var v = localStorage.getItem('nvx_' + k); if (v !== null) { mem[k] = JSON.parse(v); return mem[k]; } } catch (e) {}
      return d;
    },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('nvx_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  /* ---------- Datos de los creditos (editar aqui) ---------- */
  var PROTAGONISTAS = [{ nombre: 'Cristian', edad: 22 }, { nombre: 'Leidy', edad: 31 }];
  // Fecha en que empezo la relacion: año, mes (0 = enero, 7 = agosto), dia
  var INICIO = new Date(2026, 7, 24, 0, 0, 0, 0);

 var CUPONES = [
    { t: 'Abracito con advertencia', d: 'Nivel oso polar. No me hago responsable si te quedas sin aire por exceso de cariño.' },
    { t: 'El control remoto es tuyo', d: 'Tú eliges qué vemos.' },
    { t: 'Caminata y terapia de chisme', d: 'Caminamos sin prisa y escucho todas tus teorías, dramas y actualizaciones con total atención.' },
    { t: 'Jefa suprema por un día', d: 'Hoy mandas tú. Yo solo digo "sí, señora"' },
    { t: 'Las 47 fotos reglamentarias', d: 'nos tomamos 47 fotos desde distintos ángulos hasta que una te guste y borramos las otras 46.' },
    { t: 'Antojo patrocinado', d: 'Lo que se te antoje.' },
    { t: 'Carta "Ganaste la discusión"', d: 'Úsalo en cualquier discusión tonta. Ganas automáticamente sin derecho a réplica.' },
    { t: 'Mimos en modo avión', d: 'Diez minutos de cariño en modo avión. Sin celulares, sin notificaciones, solo nosotros.' },
    { t: 'Pide un deseo (sin abusar)', d: 'Pídeme algo y haré lo posible por cumplirlo' },
    { t: 'Botón de "te amo"', d: 'Canjeable en días pesados, aburridos o simplemente cuando te dé la gana.' }
  ];
  var regaloAlCerrar = null, regaloDisparar = null;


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
      '.nvx-sw-texto{position:absolute;left:0;right:0;top:0;text-align:center;font-size:clamp(20px,3.3vw,34px);line-height:1.55;font-weight:700;text-shadow:1px 1px 0 #b8860b,2px 2px 0 #9a7000,3px 3px 0 #6b4d00,4px 5px 8px rgba(0,0,0,.75);animation:nvx-crawl var(--dur,120s) linear 1 forwards}' +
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
    if (regaloAlCerrar) { var fnr = regaloAlCerrar; regaloAlCerrar = null; fnr(); }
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

  var contCup = null;
  function actualizarContCup() {
    if (!contCup) return;
    var v = store.get('cupones_vistos', []);
    contCup.textContent = 'Cupones descubiertos: ' + v.length + ' de ' + CUPONES.length;
  }

  function elegirCupon() {
    var vistos = store.get('cupones_vistos', []).slice(), libres = [];
    if (vistos.length >= CUPONES.length) vistos = [];
    CUPONES.forEach(function (c, i) { if (vistos.indexOf(i) < 0) libres.push(i); });
    var k = libres[Math.floor(Math.random() * libres.length)];
    vistos.push(k); store.set('cupones_vistos', vistos);
    return { c: CUPONES[k], n: vistos.length, total: CUPONES.length };
  }

  function mostrarCupon() {
    var abiertos = store.get('regalos', 0) + 1; store.set('regalos', abiertos);
    var r = elegirCupon(), c = r.c, completo = r.n >= r.total;
    actualizarContCup();
    var d = el('div');

    var escena = el('div', 'nvx-cup-escena');
    var tilt = el('div', 'nvx-cup-tilt');
    var card = el('div', 'nvx-cupon');
    var top = el('div', 'nvx-cup-top');
    var et = el('div', 'nvx-cup-et nvx-cup-r', 'CUPÓN DE SANTA'); et.style.setProperty('--d', '.55s');
    var tit = el('div', 'nvx-cup-t nvx-cup-r', c.t); tit.style.setProperty('--d', '.7s');
    top.appendChild(et); top.appendChild(tit);
    var bajo = el('div', 'nvx-cup-bajo');
    var desc = el('div', 'nvx-cup-d nvx-cup-r', c.d); desc.style.setProperty('--d', '.95s');
    var pie = el('div', 'nvx-cup-pie');
    var num = el('div', 'nvx-cup-n nvx-cup-r', 'Válido para canjear cuando quieras  ·  N.º ' + pad(abiertos, 3)); num.style.setProperty('--d', '1.15s');
    var sello = el('div', 'nvx-cup-sello'); sello.appendChild(el('span', '', 'VÁLIDO')); sello.appendChild(el('small', '', 'SIEMPRE'));
    pie.appendChild(num); pie.appendChild(sello);
    bajo.appendChild(desc); bajo.appendChild(pie);
    card.appendChild(top); card.appendChild(bajo);
    tilt.appendChild(card); escena.appendChild(tilt);

    for (var i = 0; i < 12; i++) {
      var ch = el('i', 'nvx-cup-chi'), sz = 8 + Math.random() * 10;
      ch.style.left = (4 + Math.random() * 92) + '%'; ch.style.top = (10 + Math.random() * 80) + '%';
      ch.style.width = ch.style.height = sz + 'px';
      ch.style.animationDelay = (0.8 + Math.random() * 2.2) + 's'; ch.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      escena.appendChild(ch);
    }
    escena.addEventListener('pointermove', function (e) {
      var b = escena.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      tilt.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg'); tilt.style.setProperty('--ry', (x * 18).toFixed(1) + 'deg');
    });
    escena.addEventListener('pointerleave', function () { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); });
    d.appendChild(escena);

    var cont = el('div', 'nvx-cup-cuenta');
    var linea = el('div', 'nvx-cup-cnt');
    linea.appendChild(document.createTextNode('Cupón '));
    linea.appendChild(el('b', 'nvx-cup-num', String(r.n)));
    linea.appendChild(document.createTextNode(' de ' + r.total + ' descubiertos'));
    var pts = el('div', 'nvx-cup-pts');
    for (var j = 0; j < r.total; j++) {
      var pt = el('span', 'nvx-cup-pt' + (j < r.n ? ' on' : '') + (j === r.n - 1 ? ' act' : ''));
      pt.style.setProperty('--d', (1.2 + j * 0.03) + 's'); pts.appendChild(pt);
    }
    cont.appendChild(linea); cont.appendChild(pts);
    if (completo) cont.appendChild(el('div', 'nvx-cup-fin', '¡Descubriste los ' + r.total + ' cupones! Si pides otro, empieza una nueva vuelta.'));
    d.appendChild(cont);
    d.appendChild(el('p', 'nvx-peq', 'Cupones abiertos: ' + abiertos));
    var b = el('button', 'nvx-btn', 'Pedir otro cupón');
    b.onclick = function () { cerrarModal(); setTimeout(abrirRegalo, 400); };
    d.appendChild(b);
    modal('Un cupón de Santa', d);
    confeti(160); if (window.NavidadSonidos) window.NavidadSonidos.confeti();
    if (completo) setTimeout(function () { confeti(240); }, 900);
  }

  var regaloCerrarTapa = function () {};
  function abrirRegalo() { if (regaloDisparar) regaloDisparar(); }

  function estilosRegalo() {
    var s = document.createElement('style');
    var hueco = 'radial-gradient(circle 11px at 0 132px,#0000 98%,#000),radial-gradient(circle 11px at 100% 132px,#0000 98%,#000)';
    s.textContent =
      '.nvx-cup-escena{position:relative;perspective:900px;margin:8px auto 10px;width:min(340px,86vw)}' +
      '.nvx-cup-tilt{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .15s ease-out;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55))}' +
      '.nvx-cupon{position:relative;width:100%;box-sizing:border-box;border-radius:14px;overflow:hidden;color:#3b1d00;text-align:center;background:linear-gradient(160deg,#fff1c9,#ffd36b 60%,#f3b43f);' +
        '-webkit-mask-image:' + hueco + ';-webkit-mask-composite:source-in;mask-image:' + hueco + ';mask-composite:intersect;' +
        'animation:nvx-cup-sube 1.05s cubic-bezier(.22,1,.36,1) both}' +
      '.nvx-cupon::before{content:"";position:absolute;inset:6px;border:1.5px dashed rgba(143,29,34,.45);border-radius:10px;pointer-events:none}' +
      '.nvx-cupon::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.7) 50%,transparent 62%);transform:translateX(-130%);animation:nvx-cup-brillo 4.5s ease-in-out 1.3s infinite}' +
      '.nvx-cup-top{height:132px;box-sizing:border-box;padding:22px 22px 14px;display:flex;flex-direction:column;justify-content:center;gap:8px;background:linear-gradient(135deg,#7d1219,#c1121f 60%,#9d0f1a);border-bottom:2px dashed rgba(255,244,220,.6)}' +
      '.nvx-cup-et{font-size:11px;letter-spacing:.35em;color:#ffd36b;font-weight:700}' +
      '.nvx-cup-t{font:700 22px/1.15 Georgia,serif;color:#fff4dc;text-shadow:0 2px 6px rgba(0,0,0,.4)}' +
      '.nvx-cup-bajo{padding:16px 22px;display:flex;flex-direction:column;gap:12px}' +
      '.nvx-cup-d{font-size:15px;line-height:1.45}' +
      '.nvx-cup-pie{position:relative;min-height:70px;display:flex;align-items:flex-end;justify-content:space-between;gap:10px;border-top:1px dashed #8f1d22;padding-top:8px}' +
      '.nvx-cup-n{font-size:11px;letter-spacing:.1em;color:#6b4d00;text-align:left;max-width:60%}' +
      '.nvx-cup-sello{width:70px;height:70px;border-radius:50%;border:3px double #8f1d22;color:#8f1d22;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;letter-spacing:.1em;transform:rotate(-14deg);animation:nvx-cup-sello .6s cubic-bezier(.3,1.6,.5,1) 1.6s both}' +
      '.nvx-cup-sello span{font-size:13px}.nvx-cup-sello small{font-size:8px;letter-spacing:.2em}' +
      '.nvx-cup-r{opacity:0;animation:nvx-cup-r .6s ease-out var(--d,.6s) forwards}' +
      '.nvx-cup-chi{position:absolute;pointer-events:none;background:#ffe9b0;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);opacity:0;animation:nvx-cup-chi 2s ease-out infinite}' +
      '.nvx-cup-cuenta{text-align:center;margin:6px 0 8px;color:#ffe9b0}' +
      '.nvx-cup-cnt{font-size:14px;letter-spacing:.05em}' +
      '.nvx-cup-num{display:inline-block;font-size:20px;color:#ffd36b;animation:nvx-cup-bump .6s ease-out 1.3s both}' +
      '.nvx-cup-pts{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:8px auto 2px;max-width:260px}' +
      '.nvx-cup-pt{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.2)}' +
      '.nvx-cup-pt.on{background:#ffd36b;animation:nvx-cup-pt .4s ease-out var(--d,1.2s) both}' +
      '.nvx-cup-pt.act{background:#fff;box-shadow:0 0 8px 2px rgba(255,211,107,.9);animation:nvx-cup-pt .4s ease-out var(--d,1.2s) both,nvx-cup-pulso 1.4s ease-in-out 2s infinite}' +
      '.nvx-cup-fin{margin-top:8px;font-size:13px;color:#ffd36b;animation:nvx-cup-r .6s ease-out 2s both}' +
      '.nvx-cup-cont{font-size:12px;letter-spacing:.06em;color:#ffd36b;text-align:center;margin:2px 0 6px;opacity:.9}' +
      '@keyframes nvx-cup-sube{0%{opacity:0;transform:translateY(150px) scale(.35) rotateX(65deg)}55%{opacity:1;transform:translateY(-14px) scale(1.06) rotateX(-6deg)}78%{transform:translateY(4px) scale(.98) rotateX(2deg)}100%{opacity:1;transform:none}}' +
      '@keyframes nvx-cup-brillo{0%{transform:translateX(-130%)}28%,100%{transform:translateX(130%)}}' +
      '@keyframes nvx-cup-r{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
      '@keyframes nvx-cup-sello{0%{opacity:0;transform:scale(2.6) rotate(-40deg)}100%{opacity:.92;transform:scale(1) rotate(-14deg)}}' +
      '@keyframes nvx-cup-chi{0%{opacity:0;transform:translateY(8px) scale(.4)}30%{opacity:1}100%{opacity:0;transform:translateY(-34px) scale(1.1) rotate(60deg)}}' +
      '@keyframes nvx-cup-bump{0%{transform:scale(.4)}60%{transform:scale(1.5)}100%{transform:scale(1)}}' +
      '@keyframes nvx-cup-pt{from{opacity:0;transform:scale(0)}to{opacity:1;transform:scale(1)}}' +
      '@keyframes nvx-cup-pulso{0%,100%{transform:scale(1)}50%{transform:scale(1.5)}}' +
      '@media (prefers-reduced-motion:reduce){.nvx-cupon,.nvx-cupon::after,.nvx-cup-r,.nvx-cup-sello,.nvx-cup-num,.nvx-cup-pt,.nvx-cup-fin{animation:none!important;opacity:1!important}.nvx-cup-chi{animation:none!important;opacity:0!important}}';
    document.head.appendChild(s);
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
    function (T) { return 'La Tierra ha girado sobre su eje ' + nf4.format(T / 86164090.5) + ' veces desde que empezamos.'; },
    function (T) { return 'Hemos dado ' + nf4.format(T / (365.256363 * DIA)) + ' de vuelta alrededor del Sol: unos ' + nf.format(T / 1000 * 29.78) + ' km recorridos juntos por el espacio.'; },
    function (T) { return 'Solo por girar con la Tierra, en Bogotá nos hemos movido unos ' + nf.format(T / 36e5 * 1668) + ' km (cerca de 1.668 km por hora).'; },
    function (T) { return 'Junto al Sistema Solar hemos viajado unos ' + nf.format(T / 1000 * 230) + ' km por la Vía Láctea (cerca de 230 km por segundo).'; },
    function (T) { return 'A 900 km/h, la velocidad de un avión comercial, habríamos dado ' + nf2.format(T / 36e5 * 900 / 40075) + ' vueltas a la Tierra.'; },
    function (T) { return 'La Luna ha completado ' + nf4.format(T / (29.530588 * DIA)) + ' ciclos de luna nueva a luna nueva desde que te conocí.'; },
    function (T) { return 'Nuestros corazones han latido unas ' + nf.format(T / 6e4 * 70 * 2) + ' veces entre los dos (70 por minuto cada uno).'; },
    function (T) { return 'En ese tiempo hemos bombeado unos ' + nf.format(T / 6e4 * 5 * 2) + ' litros de sangre entre los dos (5 litros por minuto cada uno).'; },
    function (T) { return 'Hemos respirado cerca de ' + nf.format(T / 6e4 * 16 * 2) + ' veces compartiendo el mismo aire.'; },
    function (T) { return 'Hemos parpadeado unas ' + nf.format(T / 6e4 * 17 * 2) + ' veces, y muchas de ellas fueron mirándonos.'; },
    function (T) { return 'Hemos dado unos ' + nf.format(T / DIA * 7000 * 2) + ' pasos entre los dos (7.000 al día cada uno).'; },
    function (T) { return 'Cada uno ha dormido unas ' + nf.format(T / 36e5 / 3) + ' horas (8 por noche) y soñado durante unas ' + nf.format(T / 36e5 / 12) + '. Ojalá en alguna de ellas hayas soñado conmigo.'; },
    function (T) { var m = T / (30.44 * DIA); return 'Desde que te conocí me ha crecido el cabello unos ' + nf2.format(m * 1.25) + ' cm y las uñas unos ' + nf2.format(m * 3.5) + ' mm.'; },
    function (T) { return 'Si cada uno hubiera tomado dos tazas de chocolate caliente al día, serían ' + nf.format(T / DIA * 4) + ' tazas. Con gusto me tomaría todas contigo.'; },
    function (T, ah) { return 'He visto ' + nf.format(Math.floor(T / DIA)) + ' amaneceres desde que te conocí, y hemos compartido ' + nf.format(sabados(T, ah)) + ' sábados.'; },
    function (T) { return 'Llevamos ' + nf2.format(T / (7 * DIA)) + ' semanas juntos, el ' + nf2.format(T / (365.25 * DIA) * 100) + ' % de un año.'; },
    function (T) { return 'Eso equivale a ' + nf.format(T / 21e4) + ' canciones de tres minutos y medio, y quisiera escuchar muchas más a tu lado.'; },
    function (T) { return 'En total: ' + nf.format(T / DIA) + ' días, ' + nf.format(T / 36e5) + ' horas, ' + nf.format(T / 6e4) + ' minutos o ' + nf.format(T / 1000) + ' segundos de tenerte en mi vida.'; },
    function (T, ah) {
      var y = ah.getFullYear(), n = new Date(y, 11, 25);
      if (ah.getMonth() === 11 && ah.getDate() === 25) return 'Hoy es Navidad, y la estoy pasando contigo. Feliz Navidad.';
      if (ah >= new Date(y, 11, 26)) n = new Date(y + 1, 11, 25);
      return 'Faltan ' + diasHasta(n, ah) + ' días para la Navidad (25 de diciembre) y quiero vivirla contigo.';
    },
    function (T, ah) { return 'Faltan ' + diasHasta(new Date(ah.getFullYear() + 1, 0, 1), ah) + ' días para recibir el Año Nuevo, y quiero recibirlo a tu lado.'; },
    function (T, ah) {
      var p = proximoMes(ah), r = p - ah;
      return 'Nuestro próximo mesiversario es el ' + p.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }) + ': faltan ' + Math.floor(r / DIA) + ' d, ' + Math.floor(r % DIA / 36e5) + ' h, ' + Math.floor(r % 36e5 / 6e4) + ' min y ' + Math.floor(r % 6e4 / 1e3) + ' s.';
    },
    function (T) { return 'La luz del Sol tarda unos 8 minutos en llegar a la Tierra; en ' + nf.format(T / 6e4 / 8) + ' viajes así, mi cariño por ti no ha dejado de crecer.'; },
    function (T) { return 'Un rayo de luz podría dar la vuelta a la Tierra 7,5 veces en un segundo; en el tiempo que llevamos juntos habría dado ' + nf.format(T / 1000 * 7.5) + ' vueltas.'; },
    function (T) { return 'Hemos compartido unas ' + nf.format(T / DIA * 3) + ' comidas (tres al día), y las mejores son las que hacemos juntos.'; },
    function (T) { return 'Un pulpo tiene tres corazones; con los dos nuestros, juntos sumamos más latidos que cualquier pulpo: unos ' + nf.format(T / 6e4 * 70 * 2) + '.'; },
    function (T) { return 'Si cada día me hubieras regalado una sonrisa, serían ' + nf.format(Math.floor(T / DIA)) + ' sonrisas, y aun así me pareces poco.'; },
    function (T) { return 'En promedio una persona ríe unas 15 veces al día; contigo seguro han sido más de ' + nf.format(Math.floor(T / DIA) * 15) + ' risas.'; },
    function (T) { return 'La Estrella Polar está a unos 430 años luz; yo en cambio te tengo a un abrazo de distancia y cuento ' + nf.format(Math.floor(T / DIA)) + ' días a tu lado.'; },
    function (T) { return 'Los copos de nieve nunca son idénticos, igual que tú: en ' + nf.format(Math.floor(T / DIA)) + ' días no he conocido a nadie como tú.'; },
    function (T) { return 'En ' + nf.format(Math.floor(T / DIA)) + ' días nuestra historia lleva ' + nf.format(T / 1000) + ' segundos escritos, y quiero muchísimos más.'; },
    function (T) { return 'El primer árbol de Navidad con luces eléctricas se montó en 1882; yo le puse luces a este para que lo vieras brillar.'; },
    function (T, ah) { var fin = new Date(ah.getFullYear(), 11, 24, 23, 59, 59); if (ah > fin) fin = new Date(ah.getFullYear() + 1, 11, 24, 23, 59, 59); return 'Para llegar a la Nochebuena faltan ' + nf.format(Math.floor((fin - ah) / 36e5)) + ' horas; ojalá pueda pasarla a tu lado.'; },
    function (T, ah) {
      var a = proximoAniv(ah), n = a.getFullYear() - INICIO.getFullYear(), pct = Math.min(100, T / (a - INICIO) * 100);
      return 'Faltan ' + diasHasta(a, ah) + ' días para ' + (n === 1 ? 'nuestro primer aniversario' : 'nuestro aniversario número ' + n) + ' (' + fechaLarga(a) + '). Ya vamos ' + nf2.format(pct) + ' % del camino.';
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

    var yo = PROTAGONISTAS[0], tu = PROTAGONISTAS[1];
    var persp = el('div', 'nvx-sw-persp'), plano = el('div', 'nvx-sw-plano'), texto = el('div', 'nvx-sw-texto');
    function linea(cls, txt) { var p = el('p', cls, txt); texto.appendChild(p); return p; }

    linea('nvx-sw-peq', 'UNA NOCHE DE NAVIDAD');
    linea('nvx-sw-peq', 'Y LO QUE QUIERO DECIRTE');
    linea('nvx-sw-sec', 'PROTAGONISTAS');
    linea('nvx-sw-h1', yo.nombre + ' y ' + tu.nombre);
    linea('', 'Yo, ' + yo.nombre + ', de ' + yo.edad + ' años');
    linea('', 'Y tú, ' + tu.nombre + ', de ' + tu.edad + ' años');
    linea('nvx-sw-sec', 'DESDE QUE TE CONOCÍ');
    linea('', fechaLarga(INICIO));
    linea('', 'Ese día mi vida empezó a tener otro color.');

    linea('nvx-sw-sec', 'LO QUE QUIERO DECIRTE');
    linea('', tu.nombre + ', hice este pequeño mundo de luz para ti.');
    linea('', 'No sé decir con palabras lo mucho que me importas, así que lo escribí con código, nieve y estrellas.');
    linea('', 'Contigo aprendí que lo mejor de la Navidad no son los regalos, sino con quién quieres compartirla.');
    linea('', 'Gracias por tu paciencia, por tus risas y por quedarte a mi lado incluso en los días difíciles.');
    linea('', 'Esta Navidad solo deseo una cosa: seguir sumando días contigo.');
    linea('', 'Me encanta cómo haces que lo simple se vuelva especial: un mensaje tuyo, una risa, un "buenos días".');
    linea('', 'Contigo entendí que el hogar no siempre es un lugar; a veces es una persona.');
    linea('', 'Si pudiera pedirle un deseo a la primera estrella de esta noche, sería verte feliz todos los días.');
    linea('', 'Gracias por ser mi calma cuando todo se acelera y mi mejor motivo para sonreír.');
    linea('', 'Prometo cuidarte, escucharte y seguir eligiéndote cada día.');

    linea('nvx-sw-sec', 'TODO ESTE TIEMPO');
    var lineaTiempo = linea('nvx-sw-grande', '');
    linea('', 'Es el tiempo que llevamos juntos hasta el día de hoy.');
    linea('nvx-sw-sec', 'LO QUE HEMOS VIVIDO');
    var items = CURIOSIDADES.map(function () { return linea('', ''); });

    linea('nvx-sw-sec', 'FIN');
    linea('nvx-sw-grande', 'Feliz Navidad, ' + tu.nombre + '.');
    linea('', 'TE AMO.');
    linea('', ' ');
    plano.appendChild(texto); persp.appendChild(plano); ov.appendChild(persp);

    var hud = el('div', 'nvx-sw-hud'), hudTxt = el('span');
    hud.appendChild(el('span', 'nvx-sw-hud-et', 'LLEVAMOS JUNTOS')); hud.appendChild(hudTxt);
    ov.appendChild(hud);

    function pintar(completo) {
      var ahora = new Date(), T = Math.max(0, ahora - INICIO), t = textoTiempo(diferencia(INICIO, ahora));
      hudTxt.textContent = t;
      if (completo) {
        lineaTiempo.textContent = t;
        for (var k = 0; k < CURIOSIDADES.length; k++) items[k].textContent = CURIOSIDADES[k](T, ahora);
      }
    }
    pintar(true);

    var prevCred = focoPrevio || document.activeElement;
    cerrarModal();
    focoPrevio = prevCred;
    ov.addEventListener('keydown', function (e) { atraparFoco(ctrl, e); });
    document.body.appendChild(ov);
    modalEl = ov;
    bCer.focus();

    var ph = plano.clientHeight, ch = texto.scrollHeight;
    texto.style.setProperty('--ini', ph + 'px');
    texto.style.setProperty('--fin', (-(ch + ph * 0.35)) + 'px');
    texto.style.setProperty('--dur', ((ph + ch + ph * 0.35) / 34) + 's');

    bCer.onclick = cerrarModal;
    bPausa.onclick = function () { ov.classList.toggle('nvx-sw-pausa'); bPausa.textContent = ov.classList.contains('nvx-sw-pausa') ? 'Continuar' : 'Pausa'; };
    bRei.onclick = function () { texto.style.animation = 'none'; void texto.offsetWidth; texto.style.animation = ''; };

    var fr = 0;
    function tic() {
      if (!document.body.contains(ov)) return;
      pintar(fr++ % 3 === 0);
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
      'Toca a Santa Claus, el que da vueltas, para que te entregue un cupón.',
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

  /* ---------- Santa Claus: al tocarlo reparte un cupon ---------- */
  function crearSanta(scene) {
    var santas = [], rc = new THREE.Raycaster(), v2 = new THREE.Vector2(), wp = new THREE.Vector3(), ws = new THREE.Vector3();
    var ocupado = false, down = null, ultimoMov = 0, intentos = 0;

    var st = document.createElement('style');
    st.textContent =
      '.nvx-jo{position:fixed;z-index:90;transform:translate(-50%,-100%);pointer-events:none;padding:10px 16px;border-radius:16px;background:#fff4dc;color:#7d1219;font:700 18px Georgia,serif;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45);animation:nvx-jo .35s cubic-bezier(.3,1.6,.5,1) both}' +
      '.nvx-jo::after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#fff4dc}' +
      '@keyframes nvx-jo{from{opacity:0;scale:.3}to{opacity:1;scale:1}}';
    document.head.appendChild(st);

    // Santa se reconoce por la hebilla dorada de su cinturon (caja metalica de ~0.13 x 0.11 x 0.04)
    function buscar() {
      var hallados = [], tam = new THREE.Vector3();
      scene.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.parent) return;
        var m = o.material;
        if (!m || Array.isArray(m) || m.metalness !== 1 || !m.color || m.color.getHex() !== 0xffc84a) return;
        var gg = o.geometry;
        if (!gg.boundingBox) gg.computeBoundingBox();
        gg.boundingBox.getSize(tam);
        if (Math.abs(tam.x - 0.13) < 0.03 && Math.abs(tam.y - 0.11) < 0.03 && tam.z < 0.08 && hallados.indexOf(o.parent) < 0) hallados.push(o.parent);
      });
      if (hallados.length) return hallados;
      // Respaldo: entre los personajes con barba (malla instanciada de conos), Santa es el que tiene mas piezas
      var grupos = [];
      scene.traverse(function (o) {
        if (o.isInstancedMesh && o.geometry && o.geometry.type === 'ConeGeometry' && o.count >= 100 && o.parent && grupos.indexOf(o.parent) < 0) grupos.push(o.parent);
      });
      if (grupos.length) {
        var max = 0, min = 1e9;
        grupos.forEach(function (g) { max = Math.max(max, g.children.length); min = Math.min(min, g.children.length); });
        if (max > min) return grupos.filter(function (g) { return g.children.length === max; });
      }
      return [];
    }

    var hc = document.createElement('canvas'); hc.width = hc.height = 64;
    var hx = hc.getContext('2d'), hg = hx.createRadialGradient(32, 32, 0, 32, 32, 32);
    hg.addColorStop(0, 'rgba(255,255,255,1)'); hg.addColorStop(0.35, 'rgba(255,255,255,.35)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64);
    var haloTex = new THREE.CanvasTexture(hc);
    function marcar(g) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffd36b, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.position.set(0, 0.85, 0); sp.scale.set(2.2, 2.2, 1); sp.raycast = function () {}; g.add(sp);
      var zona = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      zona.position.set(0, 0.85, 0); g.add(zona);
      animar.push(function (t) { sp.material.opacity = ocupado ? 0.85 : 0.2 + 0.14 * Math.sin(t * 2.2); });
    }

    function grupoDe(o) { while (o) { if (santas.indexOf(o) >= 0) return o; o = o.parent; } return null; }
    function golpe(e) {
      var c = e.target;
      if (!camara || !santas.length || !c || c.tagName !== 'CANVAS' || c.id === 'nvx-confeti') return null;
      var r = c.getBoundingClientRect();
      v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      rc.setFromCamera(v2, camara);
      var h = rc.intersectObjects(santas, true);
      return h.length ? grupoDe(h[0].object) : null;
    }

    function chispas(p) {
      var N = 50, pos = new Float32Array(N * 3), vel = [];
      for (var i = 0; i < N; i++) {
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        vel.push({ x: (Math.random() - 0.5) * 4, y: Math.random() * 4 + 1, z: (Math.random() - 0.5) * 4 });
      }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({ size: 0.3, color: 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
      var t0 = performance.now(), last = t0;
      var f = function () {
        var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        var life = (now - t0) / 1400;
        if (life >= 1) { scene.remove(pts); geo.dispose(); mat.dispose(); var ix = animar.indexOf(f); if (ix >= 0) animar.splice(ix, 1); return; }
        for (var i = 0; i < N; i++) {
          vel[i].y -= 4 * dt;
          pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
        }
        geo.attributes.position.needsUpdate = true; mat.opacity = 1 - life;
      };
      animar.push(f);
    }

    function lanzar(g) {
      if (ocupado || modalEl) return;
      ocupado = true;
      g = g || santas[0] || null;
      var b = el('div', 'nvx-jo', '¡Jo, jo, jo! Tengo algo para ti');
      document.body.appendChild(b);
      if (g) { g.getWorldPosition(wp); g.getWorldScale(ws); chispas(new THREE.Vector3(wp.x, wp.y + 1.2 * ws.y, wp.z)); }
      if (window.NavidadSonidos) window.NavidadSonidos.destello();
      var f = function () {
        if (g && camara) {
          g.getWorldPosition(wp); g.getWorldScale(ws); wp.y += 1.95 * ws.y; wp.project(camara);
          if (wp.z < 1) { b.style.left = ((wp.x * 0.5 + 0.5) * window.innerWidth) + 'px'; b.style.top = ((-wp.y * 0.5 + 0.5) * window.innerHeight - 6) + 'px'; }
        } else { b.style.left = '50%'; b.style.top = '30%'; }
      };
      f(); animar.push(f);
      setTimeout(function () {
        b.remove(); var ix = animar.indexOf(f); if (ix >= 0) animar.splice(ix, 1);
        ocupado = false; mostrarCupon();
      }, 1500);
    }
    regaloDisparar = function () { lanzar(null); };

    window.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; }, true);
    window.addEventListener('pointerup', function (e) {
      if (!down) return;
      var mov = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
      if (mov >= 6) return;
      var g = golpe(e);
      if (g) lanzar(g);
    }, true);
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !santas.length) return;
      var now = performance.now(); if (now - ultimoMov < 90) return; ultimoMov = now;
      var c = e.target;
      if (!c || c.tagName !== 'CANVAS' || c.id === 'nvx-confeti') return;
      c.style.cursor = (!ocupado && golpe(e)) ? 'pointer' : '';
    }, true);

    function intentar() {
      var h = buscar();
      if (h.length) { santas = h; window.__santas = h; h.forEach(marcar); console.info('Santa Claus encontrado:', h.length); return true; }
      return false;
    }
    if (!intentar()) {
      var t = setInterval(function () {
        if (intentar()) clearInterval(t);
        else if (++intentos > 25) { clearInterval(t); console.warn('No se encontró a Santa Claus en la escena.'); }
      }, 1000);
    }
  }

  function esperarEscena() {
    var t = setInterval(function () {
      var m = window.__muneco;
      if (m && m.parent) {
        clearInterval(t);
        escena = m.parent;
        enganchar(escena); decorar(escena);
        try { decorarEspacios(escena); } catch (e) { console.warn('Decoracion de espacios:', e); }
        try { crearSanta(escena); } catch (e) { console.warn('Santa:', e); }
        bailarines(escena);
      }
    }, 300);
  }

  /* ---------- Panel ---------- */
  function iniciar() {
    estilosCreditos();
    estilosRegalo();
    var p = el('div'); p.id = 'nvx-panel'; p.hidden = true;
    var c = el('div', 'nvx-cuenta'); p.appendChild(c);
    contCup = el('div', 'nvx-cup-cont'); p.appendChild(contCup); actualizarContCup();
    [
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