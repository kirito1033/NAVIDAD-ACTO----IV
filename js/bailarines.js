import * as THREE from 'three';

// Caras recortadas de la foto (176x176). Se pegan sobre la cara de cada personaje 3D.
const CARA_ELLA = 'data:image/jpeg;base64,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';
const CARA_EL = 'data:image/jpeg;base64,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';

const mat = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, o));
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const SKIN = 0xd9a07a;
const UP = new THREE.Vector3(0, 1, 0);

// ---------- Cara dibujada (la foto solo se usa como referencia del tono de piel) ----------
function texturaCabeza(src, base, tipo) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), ella = tipo === 'ella';
  const info = { color: new THREE.Color(base), mats: [] };
  info.tex = new THREE.CanvasTexture(c); info.tex.colorSpace = THREE.SRGBColorSpace; info.tex.anisotropy = 8;
  const hex = (col, k = 1) => '#' + col.clone().multiplyScalar(k).getHexString();
  const pintar = () => {
    const sk = info.color, cx = 256, cy = 270;
    x.fillStyle = hex(sk); x.fillRect(0, 0, W, H);
    let g = x.createRadialGradient(cx, cy - 10, 10, cx, cy, 150);
    g.addColorStop(0, 'rgba(255,235,220,.22)'); g.addColorStop(1, 'rgba(0,0,0,.10)');
    x.fillStyle = g; x.fillRect(cx - 160, cy - 160, 320, 320);
    [-1, 1].forEach(s => {
      g = x.createRadialGradient(cx + s * 72, cy + 38, 2, cx + s * 72, cy + 38, 34);
      g.addColorStop(0, 'rgba(225,100,100,.30)'); g.addColorStop(1, 'rgba(225,100,100,0)');
      x.fillStyle = g; x.fillRect(cx + s * 72 - 40, cy + 38 - 40, 80, 80);
    });
    const cejas = ella ? '#2a1a14' : '#25170f';
    [-1, 1].forEach(s => {
      const ex = cx + s * 50, ey = cy - 6;
      x.fillStyle = 'rgba(120,70,60,.18)'; x.beginPath(); x.ellipse(ex, ey - 4, 24, 13, 0, 0, 7); x.fill();
      x.fillStyle = '#fbf7f3'; x.beginPath(); x.ellipse(ex, ey, 18, 10.5, 0, 0, 7); x.fill();
      const ir = x.createRadialGradient(ex, ey, 1, ex, ey, 9);
      ir.addColorStop(0, '#2a160c'); ir.addColorStop(.55, '#5a3a22'); ir.addColorStop(1, '#2b1a10');
      x.fillStyle = ir; x.beginPath(); x.arc(ex, ey, 8.5, 0, 7); x.fill();
      x.fillStyle = '#050505'; x.beginPath(); x.arc(ex, ey, 4, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(ex - 3, ey - 3, 2.2, 0, 7); x.fill();
      x.strokeStyle = '#2a1a14'; x.lineWidth = ella ? 3.4 : 2.6; x.lineCap = 'round';
      x.beginPath(); x.moveTo(ex - 19, ey + 1); x.quadraticCurveTo(ex, ey - 15, ex + 19, ey + 1); x.stroke();
      if (ella) { x.lineWidth = 2; for (let i = 0; i < 4; i++) { const t = -14 + i * 9; x.beginPath(); x.moveTo(ex + s * t * .6, ey - 9 + Math.abs(t) * .1); x.lineTo(ex + s * (t * .6 + 4), ey - 15); x.stroke(); } }
      x.strokeStyle = 'rgba(120,70,60,.35)'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(ex - 15, ey + 10); x.quadraticCurveTo(ex, ey + 14, ex + 15, ey + 10); x.stroke();
      x.strokeStyle = cejas; x.lineWidth = ella ? 5 : 8; x.lineCap = 'round';
      x.beginPath(); x.moveTo(ex - s * 22, ey - 24); x.quadraticCurveTo(ex, ey - 36, ex + s * 22, ey - 25); x.stroke();
    });
    x.strokeStyle = 'rgba(110,60,45,.5)'; x.lineWidth = 2.4; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx - 5, cy + 4); x.quadraticCurveTo(cx - 9, cy + 26, cx - 13, cy + 40); x.stroke();
    x.beginPath(); x.moveTo(cx - 13, cy + 42); x.quadraticCurveTo(cx, cy + 50, cx + 13, cy + 42); x.stroke();
    x.fillStyle = 'rgba(70,30,25,.55)';
    [-1, 1].forEach(s => { x.beginPath(); x.ellipse(cx + s * 7, cy + 43, 3.2, 2.2, 0, 0, 7); x.fill(); });
    const my = cy + 72;
    x.fillStyle = ella ? '#c4585f' : '#b8695a';
    x.beginPath(); x.moveTo(cx - 28, my); x.quadraticCurveTo(cx - 10, my - 9, cx, my - 5); x.quadraticCurveTo(cx + 10, my - 9, cx + 28, my);
    x.quadraticCurveTo(cx, my + 24, cx - 28, my); x.fill();
    x.fillStyle = ella ? '#d9737a' : '#c9796a';
    x.beginPath(); x.moveTo(cx - 24, my + 2); x.quadraticCurveTo(cx, my + 20, cx + 24, my + 2); x.quadraticCurveTo(cx, my + 8, cx - 24, my + 2); x.fill();
    x.strokeStyle = '#6a2d2d'; x.lineWidth = 2.2;
    x.beginPath(); x.moveTo(cx - 29, my); x.quadraticCurveTo(cx, my + 9, cx + 29, my); x.stroke();
    x.strokeStyle = 'rgba(110,60,45,.35)'; x.lineWidth = 2;
    [-1, 1].forEach(s => { x.beginPath(); x.moveTo(cx + s * 34, my - 6); x.quadraticCurveTo(cx + s * 38, my, cx + s * 33, my + 6); x.stroke(); });
    info.tex.needsUpdate = true;
  };
  pintar();
  const img = new Image();
  img.onload = () => {
    const s = document.createElement('canvas'); s.width = s.height = 16;
    const sx = s.getContext('2d'); sx.drawImage(img, 0, 0, 16, 16);
    const d = sx.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0;
    for (let j = 7; j < 13; j++) for (let i = 4; i < 12; i++) { const k = (j * 16 + i) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
    info.color.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
    info.mats.forEach(m => m.color.copy(info.color));
    pintar();
  };
  img.src = src;
  return info;
}

function cabeza(g, tipo, cara) {
  const R = .145, head = new THREE.Group(); head.position.y = 1.69; head.scale.set(1, 1.1, 1); g.add(head);
  head.add(mesh(new THREE.SphereGeometry(R, 48, 36), new THREE.MeshStandardMaterial({ map: cara.tex, roughness: .68 })));
  [-1, 1].forEach(s => {
    const m = mat(cara.color, .7); cara.mats.push(m);
    const e = mesh(new THREE.SphereGeometry(.03, 10, 8), m, s * R * .98, -.005, -.01); e.scale.set(.5, 1, .8); head.add(e);
  });
  { const mn = mat(cara.color, .7); cara.mats.push(mn);
    const nz = mesh(new THREE.SphereGeometry(.021, 14, 12), mn, 0, -.012, R * .985); nz.scale.set(1, 1.15, 1.05); head.add(nz); }
  if (tipo === 'ella') {
    const Rb = R * 1.1;
    head.add(mesh(new THREE.SphereGeometry(Rb, 28, 18, 0, Math.PI * 2, 0, 1.0), mat(0xc9a56e, .95)));
    const ring = mesh(new THREE.TorusGeometry(Rb * Math.sin(1.0), .02, 8, 28), mat(0xb8935a, .95), 0, Rb * Math.cos(1.0), 0);
    ring.rotation.x = Math.PI / 2; head.add(ring);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI / 2 + (i - 3) * .42, th = .58 + (i % 2) * .08;
      const f = mesh(new THREE.SphereGeometry(.026, 8, 6), mat(0xffffff, .9));
      f.position.set(Math.cos(a) * Math.sin(th) * Rb * 1.02, Math.cos(th) * Rb * 1.02, Math.sin(a) * Math.sin(th) * Rb * 1.02);
      f.scale.set(1, 1, .5); f.lookAt(f.position.clone().multiplyScalar(2)); head.add(f);
    }
    const hair = mat(0x1a1210, .85);
    head.add(mesh(new THREE.SphereGeometry(R * 1.07, 24, 18, Math.PI / 2 + .85, Math.PI * 2 - 1.7, 0, 2.3), hair, 0, -.005, -.005));
    [-1, 1].forEach(s => { const m = mesh(new THREE.CapsuleGeometry(.04, .3, 6, 10), hair, s * .13, -.19, -.01); m.rotation.z = s * .06; head.add(m); });
    const cola = mesh(new THREE.CapsuleGeometry(.075, .45, 6, 12), hair, 0, -.25, -.1); head.add(cola);
    head.userData.cola = cola;
  } else {
    const hair = mat(0x2a1b14, .9);
    head.add(mesh(new THREE.SphereGeometry(R * 1.06, 26, 18, 0, Math.PI * 2, 0, 1.12), hair, 0, .004, -.006));
    const fl = mesh(new THREE.SphereGeometry(R * 1.04, 20, 14, Math.PI / 2 - .6, 1.2, .78, .3), hair); fl.position.set(0, 0, .004); head.add(fl);
  }
  return head;
}

function persona(tipo, cara) {
  const g = new THREE.Group(), ella = tipo === 'ella';
  const pants = mat(ella ? 0x35353f : 0x2b3045, .85), top = mat(ella ? 0x9a6a3c : 0x86b9ea, ella ? .95 : .9);
  const shoe = mat(0x15151a, .6);
  const legs = [];
  [-1, 1].forEach(s => {
    const hip = new THREE.Group(); hip.position.set(s * .085, .88, 0);
    hip.add(mesh(new THREE.CapsuleGeometry(.08, .3, 6, 10), pants, 0, -.21, 0));
    const knee = new THREE.Group(); knee.position.y = -.42; hip.add(knee);
    knee.add(mesh(new THREE.CapsuleGeometry(.065, .32, 6, 10), pants, 0, -.2, 0));
    knee.add(mesh(new THREE.BoxGeometry(.12, .07, .26), shoe, 0, -.4, .05));
    g.add(hip); legs.push({ hip, knee });
  });
  const torso = mesh(new THREE.CapsuleGeometry(.17, .34, 8, 14), top, 0, 1.17, 0); torso.scale.z = .72; g.add(torso);
  [-1, 1].forEach(s => g.add(mesh(new THREE.SphereGeometry(.075, 12, 10), top, s * .19, 1.38, 0)));
  const mCuello = mat(cara.color, .7); cara.mats.push(mCuello);
  g.add(mesh(new THREE.CylinderGeometry(.05, .06, .12, 10), mCuello, 0, 1.53, 0));
  let falda = null;
  if (!ella) {
    const hood = mesh(new THREE.TorusGeometry(.115, .05, 10, 20), top, 0, 1.49, -.02); hood.rotation.x = Math.PI / 2 - .25; g.add(hood);
    [-1, 1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(.008, .008, .22, 5), mat(0xffffff), s * .045, 1.36, .115)));
    g.add(mesh(new THREE.BoxGeometry(.27, .36, .11), mat(0x15151a, .8), 0, 1.15, -.17));
  } else {
    const col = mesh(new THREE.TorusGeometry(.14, .035, 8, 20), mat(0x8a5a30, .95), 0, 1.47, 0); col.rotation.x = Math.PI / 2; g.add(col);
    const pts = [[.17, 0], [.21, -.1], [.27, -.22], [.29, -.28]].map(a => new THREE.Vector2(a[0], a[1]));
    falda = mesh(new THREE.LatheGeometry(pts, 28), mat(0x7d5530, .95, { side: THREE.DoubleSide }), 0, .98, 0);
    g.add(falda);
  }
  const head = cabeza(g, tipo, cara);
  return { g, legs, head, falda };
}

// Brazo con IK de 2 huesos (hombro-codo-mano)
const _d = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3(), _hv = new THREE.Vector3();
function crearBrazo(parent, manga, piel, L1 = .29, L2 = .29) {
  const cil = () => new THREE.CylinderGeometry(.045, .04, 1, 10);
  const up = mesh(cil(), manga), lo = mesh(cil(), manga);
  const codo = mesh(new THREE.SphereGeometry(.045, 10, 8), manga);
  const mano = mesh(new THREE.SphereGeometry(.052, 12, 10), piel);
  parent.add(up, lo, codo, mano);
  const colocar = (m, a, b) => {
    _d.subVectors(b, a); const L = _d.length();
    m.position.lerpVectors(a, b, .5); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(L || 1)); m.scale.set(1, Math.max(L, .001), 1);
  };
  return {
    update(S, T, hint) {
      _d.subVectors(T, S); let d = _d.length(); _d.divideScalar(d || 1);
      d = Math.min(Math.max(d, .15), L1 + L2 - .005);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      _hv.copy(hint).addScaledVector(_d, -hint.dot(_d)).normalize();
      _e.copy(S).addScaledVector(_d, a).addScaledVector(_hv, hh);
      _h.copy(S).addScaledVector(_d, d);
      colocar(up, S, _e); colocar(lo, _e, _h);
      codo.position.copy(_e); mano.position.copy(_h);
    }
  };
}

// Pareja que baila vals y recorre libremente el paisaje, esquivando arboles y obstaculos
export function crearBailarines({ scene, groundY, pos, centro = { x: 0, z: 0 }, limite = 66, obstaculos = [{ x: 0, z: 0, r: 22 }] }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);

  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  const gx = gc.getContext('2d'), gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gg.addColorStop(0, 'rgba(255,205,130,.55)'); gg.addColorStop(1, 'rgba(255,205,130,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
  const glow = mesh(new THREE.CircleGeometry(5.5, 40), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, .15, 0);
  glow.rotation.x = -Math.PI / 2; root.add(glow);
  const luz = new THREE.PointLight(0xffc680, 22, 18, 2); luz.position.set(0, 4.5, 0); root.add(luz);

  const cEl = texturaCabeza(CARA_EL, SKIN, 'el'), cElla = texturaCabeza(CARA_ELLA, SKIN, 'ella');
  const lean = new THREE.Group(); root.add(lean);
  const P = new THREE.Group(); P.scale.setScalar(1.9); lean.add(P);
  const Bg = new THREE.Group(); P.add(Bg);
  const el = persona('el', cEl), ella = persona('ella', cElla);
  el.g.position.x = -.2; el.g.rotation.y = Math.PI / 2;
  ella.g.position.x = .2; ella.g.rotation.y = -Math.PI / 2;
  el.head.rotation.y = -.6; ella.head.rotation.y = .6;
  Bg.add(el.g, ella.g);

  const mAzul = mat(0x86b9ea, .9), mCafe = mat(0x9a6a3c, .95);
  const pielEl = mat(cEl.color, .7), pielElla = mat(cElla.color, .7); cEl.mats.push(pielEl); cElla.mats.push(pielElla);
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const brazos = [
    { b: crearBrazo(Bg, mAzul, pielEl),   S: V(-.2, 1.4, .19),  T: V(0, 1.52, .58),   H: V(-.2, -1, .2) },
    { b: crearBrazo(Bg, mCafe, pielElla), S: V(.2, 1.4, .19),   T: V(0, 1.52, .58),   H: V(.2, -1, .2) },
    { b: crearBrazo(Bg, mAzul, pielEl),   S: V(-.2, 1.4, -.19), T: V(.3, 1.26, -.1),  H: V(0, -.3, -1) },
    { b: crearBrazo(Bg, mCafe, pielElla), S: V(.2, 1.4, -.19),  T: V(-.17, 1.5, -.1), H: V(.3, 0, -1) }
  ];
  const T = new THREE.Vector3();

  let px = pos.x, pz = pos.z, ang = Math.atan2(pz - centro.z, px - centro.x) + Math.PI / 2, spin = 0;
  const empujar = () => {
    obstaculos.forEach(o => { const dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz) || 1, m = o.r + 4; if (d < m) { px = o.x + dx / d * m; pz = o.z + dz / d * m; } });
    const dx = px - centro.x, dz = pz - centro.z, d = Math.hypot(dx, dz);
    if (d > limite) { px = centro.x + dx / d * limite; pz = centro.z + dz / d * limite; }
  };
  empujar();
  root.position.set(px, groundY(px, pz), pz);

  const hitBox = mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 12), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, 2.1, 0);
  root.add(hitBox);
  return {
    root,
    tocado(ray) {
      if (!root.visible) return null;
      const h = ray.intersectObject(hitBox, false)[0];
      return h ? h.point : null;
    },
    setModo(m) { root.visible = (m === 'scene'); },
    update(dt, t) {
      if (!root.visible) return;
      dt = Math.min(dt, .05);
      const w = t * 4.2;

      ang += (Math.sin(t * .23) * .5 + Math.sin(t * .51 + 2) * .3) * dt * .9;
      let fx = 0, fz = 0;
      obstaculos.forEach(o => {
        const dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz) || 1, zona = o.r + 14;
        if (d < zona) { const k = (zona - d) / 14; fx += dx / d * k * 2; fz += dz / d * k * 2; }
      });
      const bx = px - centro.x, bz = pz - centro.z, db = Math.hypot(bx, bz) || 1, ini = limite - 14;
      if (db > ini) { const k = (db - ini) / 14; fx -= bx / db * k * 2; fz -= bz / db * k * 2; }
      const fm = Math.hypot(fx, fz), cx = Math.cos(ang), cz = Math.sin(ang);
      const vx = cx + fx - cz * .3 * fm, vz = cz + fz + cx * .3 * fm;
      let diff = Math.atan2(vz, vx) - ang; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const giro = (.7 + 2 * Math.min(1, fm)) * dt;
      ang += Math.max(-giro, Math.min(giro, diff));

      const vel = 1.7 * (1 + .25 * Math.sin(w * .5));
      px += Math.cos(ang) * vel * dt; pz += Math.sin(ang) * vel * dt;
      empujar();
      const gy = groundY(px, pz);
      root.position.x = px; root.position.z = pz;
      root.position.y += (gy - root.position.y) * Math.min(1, dt * 8);

      spin += dt * 2.1;
      P.rotation.y = spin;
      lean.rotation.z = Math.sin(t * 1.1) * .04; lean.rotation.x = Math.sin(t * .9) * .035;
      Bg.position.y = Math.abs(Math.sin(w * .5)) * .045;

      [el, ella].forEach((p, pi) => {
        const sg = pi ? -1 : 1;
        p.legs.forEach((l, i) => {
          const ph = w + i * Math.PI;
          l.hip.rotation.x = Math.sin(ph) * .42 * sg;
          l.knee.rotation.x = Math.max(0, Math.sin(ph + .8)) * .7;
        });
        p.head.rotation.x = Math.sin(w * .5 + pi) * .04;
      });
      if (ella.falda) { ella.falda.rotation.y = Math.sin(w) * .15; const k = 1 + .06 * Math.sin(w * 2); ella.falda.scale.set(k, 1, k); }
      if (ella.head.userData.cola) ella.head.userData.cola.rotation.x = Math.sin(w * .5) * .15;

      const b = Math.sin(w * .5) * .012;
      brazos.forEach(a => { T.copy(a.T); T.y += b; a.b.update(a.S, T, a.H); });
      glow.material.opacity = .85 + Math.sin(t * 2) * .1;
    }
  };
}

// Luces de hadas sutiles en el borde interior del circulo de arboles
export function crearLucesCirculo({ scene, groundY, centro, radio, n = 170 }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const geo = new THREE.SphereGeometry(.17, 8, 6);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n); im.frustumCulled = false; root.add(im);
  const d = new THREE.Object3D(), cols = [new THREE.Color(1.5, 1.2, .7), new THREE.Color(1.5, .5, .4), new THREE.Color(.6, 1.4, .7), new THREE.Color(1.5, 1.4, 1.2)], tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = radio - 3, x = centro.x + Math.cos(a) * r, z = centro.z + Math.sin(a) * r;
    d.position.set(x, groundY(x, z) + 4.2 + Math.sin(a * 11) * .7, z); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  }
  const hitBox = mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 12), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, 2.1, 0);
  root.add(hitBox);
  return {
    root,
    tocado(ray) {
      if (!root.visible) return null;
      const h = ray.intersectObject(hitBox, false)[0];
      return h ? h.point : null;
    },
    setModo(m) { root.visible = (m === 'scene'); },
    update(dt, t) {
      if (!root.visible) return;
      for (let i = 0; i < n; i++) { tmp.copy(cols[i % 4]).multiplyScalar(.25 + .5 * (.5 + .5 * Math.sin(t * 1.3 + i * 2.1))); im.setColorAt(i, tmp); }
      im.instanceColor.needsUpdate = true;
    }
  };
}