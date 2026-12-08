import * as THREE from 'three';

/* Extras de Navidad 3D. No modifica main.js. */
(function () {
  'use strict';

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('nvx_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('nvx_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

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
  var FRASES = ['¡Feliz Navidad!', '¡Bailemos juntos!', '¡Qué bonita noche!', '¡Gracias por venir!', '¡Un baile para ti!'];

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

  var modalEl = null;
  function cerrarModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
  function modal(titulo, nodo) {
    cerrarModal();
    modalEl = el('div', 'nvx-modal');
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    var box = el('div', 'nvx-caja');
    var x = el('button', 'nvx-x', 'Cerrar'); x.onclick = cerrarModal;
    box.appendChild(x); box.appendChild(el('h2', '', titulo)); box.appendChild(nodo);
    modalEl.appendChild(box);
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) cerrarModal(); });
    document.body.appendChild(modalEl);
  }

  function abrirRegalo() {
    var n = store.get('regalos', 0) + 1; store.set('regalos', n);
    var d = el('div');
    d.appendChild(el('p', 'nvx-texto', REGALOS[Math.floor(Math.random() * REGALOS.length)]));
    d.appendChild(el('p', 'nvx-peq', 'Regalos abiertos: ' + n));
    var b = el('button', 'nvx-btn', 'Abrir otro regalo'); b.onclick = abrirRegalo; d.appendChild(b);
    modal('Regalo sorpresa', d); confeti(160);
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

  function cuentaTexto() {
    var n = new Date(), y = n.getFullYear();
    if (n.getMonth() === 11 && n.getDate() === 25) return 'Feliz Navidad';
    var obj = new Date(y, 11, 25);
    if (n >= new Date(y, 11, 26)) obj = new Date(y + 1, 11, 25);
    var s = Math.floor((obj - n) / 1000);
    var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    return 'Faltan ' + dd + 'd ' + hh + 'h ' + mm + 'm ' + ss + 's';
  }

  /* ---------- Escena 3D: decoración central e interacción con bailarines ---------- */
  var escena = null, camara = null, animar = [];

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

    var cc = document.createElement('canvas'); cc.width = 64; cc.height = 256;
    var c2 = cc.getContext('2d'); c2.fillStyle = '#f8f8f8'; c2.fillRect(0, 0, 64, 256); c2.fillStyle = '#c1121f';
    for (var k = -64; k < 320; k += 48) { c2.beginPath(); c2.moveTo(0, k); c2.lineTo(64, k + 30); c2.lineTo(64, k + 54); c2.lineTo(0, k + 24); c2.fill(); }
    var ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1, 4);
    var caneMat = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.3 });
    var cp = new THREE.CurvePath();
    cp.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.0, 0)));
    cp.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(0, 1.45, 0), new THREE.Vector3(0.5, 1.45, 0), new THREE.Vector3(0.5, 1.0, 0)));
    var caneGeo = new THREE.TubeGeometry(cp, 40, 0.07, 10);
    for (var i = 0; i < 8; i++) {
      var a = (i + 0.5) / 8 * Math.PI * 2;
      var cane = new THREE.Mesh(caneGeo, caneMat);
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

  function bailarines(scene) {
    var AWAY = new THREE.Vector3(-19, 0, -27).normalize();
    var ang = -150 * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang);
    var DANCE = new THREE.Vector3((AWAY.x * c - AWAY.z * s) * 26, 0, (AWAY.x * s + AWAY.z * c) * 26);
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), wp = new THREE.Vector3();

    function chispas(p) {
      var N = 36, pos = new Float32Array(N * 3), vel = [];
      for (var i = 0; i < N; i++) {
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        vel.push(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3 + 1, (Math.random() - 0.5) * 3));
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

    function burbuja(x, y) {
      var b = el('div', 'nvx-burbuja', FRASES[Math.floor(Math.random() * FRASES.length)]);
      b.style.left = x + 'px'; b.style.top = y + 'px';
      document.body.appendChild(b);
      setTimeout(function () { b.remove(); }, 1600);
    }

    function tocaBailarin(ev) {
      if (!camara) return null;
      var r = ev.target.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camara);
      var cand = [];
      scene.traverse(function (o) {
        if (o.isMesh && !o.isInstancedMesh && o.visible) {
          o.getWorldPosition(wp);
          var dx = wp.x - DANCE.x, dz = wp.z - DANCE.z;
          if (dx * dx + dz * dz < 49 && wp.y > 0.3) cand.push(o);
        }
      });
      var hits = ray.intersectObjects(cand, false);
      for (var i = 0; i < hits.length; i++) { if (hits[i].point.y > 0.2) return hits[i].point; }
      return null;
    }

    var down = null;
    document.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
    document.addEventListener('pointerup', function (e) {
      var d = down; down = null;
      if (!d || !e.target || e.target.tagName !== 'CANVAS' || e.target.id === 'nvx-confeti') return;
      if (Math.abs(e.clientX - d.x) > 6 || Math.abs(e.clientY - d.y) > 6 || Date.now() - d.t > 500) return;
      var p = tocaBailarin(e);
      if (!p) return;
      chispas(p); burbuja(e.clientX, e.clientY);
      var n = store.get('bailes', 0) + 1; store.set('bailes', n);
      if (n % 5 === 0) confeti(70);
    }, true);
  }

  function esperarEscena() {
    var t = setInterval(function () {
      var m = window.__muneco;
      if (m && m.parent) {
        clearInterval(t);
        escena = m.parent;
        enganchar(escena); decorar(escena); bailarines(escena);
      }
    }, 300);
  }

  /* ---------- Panel ---------- */
  function iniciar() {
    var p = el('div'); p.id = 'nvx-panel'; p.hidden = true;
    var c = el('div', 'nvx-cuenta'); p.appendChild(c);
    [['regalo', 'Regalo sorpresa'], ['deseo', 'Pedir un deseo']].forEach(function (a) {
      var b = el('button', 'nvx-b', a[1]); b.dataset.acc = a[0]; p.appendChild(b);
    });
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.acc === 'regalo') abrirRegalo(); else if (b.dataset.acc === 'deseo') deseo();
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
