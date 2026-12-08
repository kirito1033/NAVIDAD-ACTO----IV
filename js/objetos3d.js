import * as THREE from 'three';

const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeBack = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const bounce = x => { x = clamp01(x); const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
const seg = (t, a, b) => clamp01((t - a) / (b - a));

const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .5, metalness: 0 }, o));
const GOLD = () => M(0xffc84a, { metalness: .9, roughness: .25 });
const put = (p, m) => { p.add(m); return m; };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

function starShape(R, r, n = 5) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  sh.closePath(); return sh;
}
function starMesh(R, r, depth, mat) {
  const g = new THREE.ExtrudeGeometry(starShape(R, r), { depth, bevelEnabled: true, bevelThickness: depth * .35, bevelSize: R * .06, bevelSegments: 3 });
  g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, mat);
}
function bow(mat, k = 1) {
  const g = new THREE.Group();
  [-1, 1].forEach(s => { const l = mesh(new THREE.TorusGeometry(.22 * k, .07 * k, 10, 24), mat, s * .24 * k, 0, 0); l.scale.set(1, 1.2, .6); l.rotation.z = s * -.9; g.add(l); });
  g.add(mesh(new THREE.SphereGeometry(.12 * k, 14, 12), mat)); return g;
}

/* 12 objetos; cada uno devuelve { g: grupo, update(t) } con su propia animación */
const B = [];

B[0] = () => { // Regalo
  const g = new THREE.Group(), red = M(0xc1121f, { roughness: .35 }), rib = GOLD();
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(new THREE.BoxGeometry(1.5, 1.1, 1.5), red, 0, .55, 0));
  body.add(mesh(new THREE.BoxGeometry(.28, 1.12, 1.54), rib, 0, .55, 0));
  body.add(mesh(new THREE.BoxGeometry(1.54, 1.12, .28), rib, 0, .55, 0));
  const lid = new THREE.Group(); lid.position.y = 1.25; g.add(lid);
  lid.add(mesh(new THREE.BoxGeometry(1.65, .3, 1.65), red));
  lid.add(mesh(new THREE.BoxGeometry(.3, .32, 1.68), rib));
  lid.add(mesh(new THREE.BoxGeometry(1.68, .32, .3), rib));
  const b = bow(rib, 1.3); b.position.y = .3; lid.add(b);
  const star = starMesh(.55, .24, .2, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1.2, metalness: .5, roughness: .3 }));
  star.scale.setScalar(0); g.add(star);
  g.position.y = -.2;
  return { g, update(t) {
    const sh = seg(t, 0, .7), op = easeOut(seg(t, .7, 1.7));
    body.rotation.z = Math.sin(t * 45) * .06 * sh * (1 - seg(t, .65, .7));
    lid.position.y = 1.25 + op * 2.6; lid.rotation.z = op * .9; lid.rotation.x = op * .5; lid.visible = op < .98;
    const ps = easeBack(seg(t, .8, 1.8));
    star.scale.setScalar(Math.max(.001, ps)); star.position.y = 1.2 + easeOut(seg(t, .8, 2)) * 1.4 + Math.sin(t * 2) * .05 * ps;
    star.rotation.y = t * 2.2;
  } };
};

B[1] = () => { // Campana
  const g = new THREE.Group(), gold = GOLD(); gold.side = THREE.DoubleSide;
  const piv = new THREE.Group(); piv.position.y = 3; g.add(piv);
  const pts = [[0, 0], [.18, -.05], [.3, -.3], [.45, -.8], [.7, -1.35], [1, -1.75], [1.08, -1.85], [.95, -1.9], [.8, -1.82]].map(a => new THREE.Vector2(a[0], a[1]));
  const bell = mesh(new THREE.LatheGeometry(pts, 40), gold); bell.position.y = -.2; piv.add(bell);
  piv.add(mesh(new THREE.TorusGeometry(.2, .05, 10, 20), gold, 0, .1, 0));
  const cl = new THREE.Group(); cl.position.y = -2.0; piv.add(cl); cl.add(mesh(new THREE.SphereGeometry(.2, 16, 12), gold, 0, -.1, 0));
  const b = bow(M(0xc1121f, { roughness: .4 }), 1.6); b.position.y = -.1; piv.add(b);
  g.position.y = -.9;
  return { g, update(t) {
    const k = easeOut(seg(t, 0, .4));
    piv.rotation.z = (.95 * Math.exp(-t * .28) + .1) * Math.sin(t * 5.2) * k;
    cl.rotation.z = -piv.rotation.z * 1.6;
  } };
};

B[2] = () => { // Estrella
  const g = new THREE.Group();
  const mat = M(0xffd34a, { emissive: 0xffa200, emissiveIntensity: .8, metalness: .6, roughness: .25 });
  const s = starMesh(1.5, .65, .5, mat); g.add(s); g.position.y = .9;
  return { g, update(t) {
    const p = easeBack(seg(t, 0, 1.4)); s.scale.setScalar(Math.max(.001, p));
    s.rotation.y = (1 - easeOut(seg(t, 0, 1.6))) * Math.PI * 6 + (t > 1.6 ? Math.sin(t) * .5 : 0);
    s.rotation.z = Math.sin(t * .8) * .12; mat.emissiveIntensity = .8 + Math.sin(t * 4) * .3;
  } };
};

B[3] = () => { // Carta
  const g = new THREE.Group();
  const paper = mesh(new THREE.BoxGeometry(1.8, 1.2, .03), M(0xffffff, { roughness: .8 }), 0, .9, .02); g.add(paper);
  g.add(mesh(new THREE.BoxGeometry(2.4, 1.6, .2), M(0xf3e3c0, { roughness: .8 }), 0, .9, 0));
  g.add(mesh(new THREE.BoxGeometry(2.4, 1.6, .06), M(0xe6d2a6, { roughness: .8 }), 0, .9, .13));
  const piv = new THREE.Group(); piv.position.set(0, 1.7, .16); g.add(piv);
  const sh = new THREE.Shape(); sh.moveTo(-1.2, 0); sh.lineTo(1.2, 0); sh.lineTo(0, -1); sh.closePath();
  piv.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: false }), M(0xd9c08a, { roughness: .8 })));
  const seal = mesh(new THREE.CylinderGeometry(.22, .22, .06, 20), M(0xb3121b, { roughness: .3 }), 0, -.85, .06); seal.rotation.x = Math.PI / 2; piv.add(seal);
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .06), new THREE.MeshBasicMaterial({ color: 0xb3121b })); hl.position.set(0, .15, .04); paper.add(hl);
  g.rotation.x = -.15; g.position.y = -.3;
  return { g, update(t) {
    const o = easeOut(seg(t, .3, 1.1)); piv.rotation.x = -o * Math.PI * .95; piv.position.z = .16 - o * .03;
    seal.visible = o < .15;
    const up = easeOut(seg(t, 1, 1.9)); paper.position.y = .9 + up * 1.1; paper.position.z = .02 + up * .2;
    g.rotation.y = Math.sin(t * .9) * .25 * seg(t, 1.2, 2);
  } };
};

B[4] = () => { // Árbol
  const g = new THREE.Group(); g.position.y = -.9;
  g.add(mesh(new THREE.CylinderGeometry(.25, .32, .7, 12), M(0x6b4423), 0, .35, 0));
  const layers = [];
  [[1.5, 1.5, .6], [1.2, 1.4, 1.35], [.9, 1.3, 2.05]].forEach(([r, h, y]) => {
    const geo = new THREE.ConeGeometry(r, h, 24); geo.translate(0, h / 2, 0);
    const m = mesh(geo, M(0x1f7a3a, { roughness: .8 }), 0, y, 0); g.add(m); layers.push(m);
  });
  const star = starMesh(.38, .17, .12, M(0xffd34a, { emissive: 0xffa200, emissiveIntensity: 1, metalness: .6 })); star.position.y = 3.55; star.scale.setScalar(0); g.add(star);
  const cols = [0xc1121f, 0xffc23b, 0x2f7de1, 0xff6ab0, 0xf4f4f8], balls = [];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, y = .9 + (i / 16) * 2.2, r = (1.45 - (y - .6) * .42) * .9;
    const b = mesh(new THREE.SphereGeometry(.1, 12, 10), M(cols[i % 5], { metalness: .5, roughness: .2 }), Math.cos(a) * r, y, Math.sin(a) * r);
    b.scale.setScalar(0); g.add(b); balls.push(b);
  }
  return { g, update(t) {
    layers.forEach((m, i) => { const p = easeBack(seg(t, i * .3, i * .3 + .6)); m.scale.set(p, p, p); });
    balls.forEach((b, i) => b.scale.setScalar(easeBack(seg(t, 1.1 + i * .05, 1.4 + i * .05))));
    star.scale.setScalar(easeBack(seg(t, 1.9, 2.4))); star.rotation.y = t * 2;
    g.rotation.y = t * .5;
  } };
};

B[5] = () => { // Muñeco de nieve
  const g = new THREE.Group(), w = M(0xf4f8ff, { roughness: .9 }), blk = M(0x111114, { roughness: .6 });
  const parts = [];
  [[.85, .85], [.62, 2.0], [.45, 2.95]].forEach(([r, y], i) => { const s = mesh(new THREE.SphereGeometry(r, 28, 20), w, 0, y, 0); g.add(s); parts.push([s, y, i]); });
  const top = new THREE.Group(); g.add(top);
  const nose = mesh(new THREE.ConeGeometry(.07, .5, 12), M(0xff7a1a), 0, 2.93, .5); nose.rotation.x = Math.PI / 2; top.add(nose);
  [-.15, .15].forEach(x => top.add(mesh(new THREE.SphereGeometry(.05, 10, 8), blk, x, 3.05, .4)));
  top.add(mesh(new THREE.CylinderGeometry(.5, .5, .06, 24), blk, 0, 3.3, 0));
  top.add(mesh(new THREE.CylinderGeometry(.3, .3, .5, 24), blk, 0, 3.58, 0));
  top.add(mesh(new THREE.CylinderGeometry(.31, .31, .1, 24), M(0xc1121f), 0, 3.38, 0));
  const sc = mesh(new THREE.TorusGeometry(.45, .09, 10, 28), M(0xc1121f), 0, 2.5, 0); sc.rotation.x = Math.PI / 2 + .1; top.add(sc);
  for (let i = 0; i < 3; i++) top.add(mesh(new THREE.SphereGeometry(.06, 8, 8), blk, 0, 2.2 - i * .3, .6 - i * .03));
  [-1, 1].forEach(s => { const a = mesh(new THREE.CylinderGeometry(.03, .04, 1.2, 6), M(0x5a3a1a), s * .95, 2.2, 0); a.rotation.z = s * -1; g.add(a); });
  g.scale.setScalar(.75); g.position.y = -1.3;
  return { g, update(t) {
    const a = bounce(seg(t, 0, .8)), b = bounce(seg(t, .5, 1.2)), c = bounce(seg(t, 1, 1.6));
    parts[0][0].position.y = parts[0][1] + (1 - a) * 5; parts[1][0].position.y = parts[1][1] + (1 - b) * 5; parts[2][0].position.y = parts[2][1] + (1 - c) * 5;
    top.position.y = (1 - c) * 5; top.visible = t > .3;
    parts[1][0].visible = t > .4; parts[2][0].visible = t > .9;
    g.rotation.z = Math.sin(t * 3) * .05 * seg(t, 1.6, 2); g.rotation.y = Math.sin(t * .8) * .4;
  } };
};

B[6] = () => { // Media
  const g = new THREE.Group(), red = M(0xc1121f, { roughness: .8 }), wh = M(0xf8f8f8, { roughness: .95 });
  const piv = new THREE.Group(); piv.position.y = 3; g.add(piv);
  piv.add(mesh(new THREE.CylinderGeometry(.5, .5, 1.8, 24), red, 0, -1, 0));
  const foot = mesh(new THREE.CapsuleGeometry(.5, .9, 8, 20), red, .5, -2.1, 0); foot.rotation.z = Math.PI / 2; piv.add(foot);
  piv.add(mesh(new THREE.CylinderGeometry(.58, .58, .45, 24), wh, 0, -.1, 0));
  put(piv, mesh(new THREE.SphereGeometry(.52, 16, 12), wh, 1.1, -2.1, 0)).scale.set(.8, 1, 1);
  piv.add(mesh(new THREE.TorusGeometry(.14, .03, 8, 16), GOLD(), 0, .25, 0));
  const gifts = [];
  [[-.15, 0xffc23b], [.12, 0x2f7de1], [0, 0x1f9d4a]].forEach(([x, c]) => {
    const b = mesh(new THREE.BoxGeometry(.35, .35, .35), M(c, { roughness: .4 }), x, .2, 0); b.scale.setScalar(0); piv.add(b); gifts.push(b);
  });
  const star = starMesh(.3, .13, .1, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1 })); star.scale.setScalar(0); piv.add(star);
  g.position.y = -1.4;
  return { g, update(t) {
    piv.rotation.z = (.7 * Math.exp(-t * .25) + .06) * Math.sin(t * 4.2) * easeOut(seg(t, 0, .3));
    gifts.forEach((b, i) => { const p = easeBack(seg(t, .6 + i * .25, 1.1 + i * .25)); b.scale.setScalar(Math.max(.001, p)); b.position.y = .2 + p * (.5 + i * .12); b.rotation.y = t * 2 + i; });
    const sp = easeBack(seg(t, 1.5, 2)); star.scale.setScalar(Math.max(.001, sp)); star.position.set(.05, 1.4 + Math.sin(t * 3) * .05, 0); star.rotation.y = t * 2;
  } };
};

B[7] = () => { // Vela
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.35, .15, 32), GOLD(), 0, .08, 0));
  const hol = M(0x1f7a3a, { roughness: .6 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(.28, 10, 8), hol, Math.cos(a) * .8, .3, Math.sin(a) * .8); l.scale.set(1.4, .25, .7); l.rotation.y = -a; g.add(l); }
  for (let i = 0; i < 6; i++) { const a = i * 1.1; g.add(mesh(new THREE.SphereGeometry(.09, 10, 8), M(0xc1121f, { roughness: .2 }), Math.cos(a) * .55, .38, Math.sin(a) * .55)); }
  g.add(mesh(new THREE.CylinderGeometry(.4, .42, 2.2, 28), M(0xfff1d6, { roughness: .6 }), 0, 1.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(.015, .015, .25, 6), M(0x222222), 0, 2.45, 0));
  const flame = mesh(new THREE.SphereGeometry(.2, 16, 14), new THREE.MeshBasicMaterial({ color: 0xffb347 }), 0, 2.75, 0); flame.scale.set(.7, 1.5, .7); g.add(flame);
  const core = mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), 0, 2.65, 0); core.scale.set(.7, 1.4, .7); g.add(core);
  g.position.y = -1.4;
  return { g, update(t) {
    const r = easeOut(seg(t, 0, .9)); g.position.y = -1.4 - (1 - r) * 3; g.rotation.y = (1 - r) * 3;
    const f = Math.max(.001, easeBack(seg(t, 1, 1.6))), fl = 1 + Math.sin(t * 17) * .08 + Math.sin(t * 29) * .06;
    flame.scale.set(.7 * f * fl, 1.5 * f * fl, .7 * f * fl); core.scale.set(.7 * f, 1.4 * f * fl, .7 * f);
    flame.position.x = Math.sin(t * 9) * .02 * f;
  } };
};

B[8] = () => { // Bastón de caramelo
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#f8f8f8'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#c1121f';
  for (let i = -64; i < 320; i += 48) { x.beginPath(); x.moveTo(0, i); x.lineTo(64, i + 30); x.lineTo(64, i + 54); x.lineTo(0, i + 24); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 4);
  const cp = new THREE.CurvePath();
  cp.add(new THREE.LineCurve3(new THREE.Vector3(0, -1.6, 0), new THREE.Vector3(0, 1, 0)));
  cp.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 2.1, 0), new THREE.Vector3(1.4, 2.1, 0), new THREE.Vector3(1.4, 1, 0)));
  const cane = mesh(new THREE.TubeGeometry(cp, 80, .25, 16), new THREE.MeshPhysicalMaterial({ map: tex, roughness: .2, clearcoat: 1 }));
  const g = new THREE.Group(); g.add(cane); cane.position.x = -.7; g.position.y = -.1;
  put(g, mesh(new THREE.TorusGeometry(.3, .06, 8, 24), M(0x1f9d4a), -.7, 2.2, 0)).rotation.x = 1.2;
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.5)); g.scale.setScalar(.2 + .8 * p);
    g.rotation.y = (1 - p) * Math.PI * 4 + (t > 1.5 ? (t - 1.5) * .8 : 0); g.rotation.z = (1 - p) * .8 + .12;
  } };
};

B[9] = () => { // Copo de nieve
  const g = new THREE.Group(), ice = M(0xcfe9ff, { emissive: 0x5aa8ff, emissiveIntensity: .45, roughness: .2, metalness: .2 });
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; g.add(arm);
    arm.add(mesh(new THREE.BoxGeometry(.16, 2, .14), ice, 0, 1, 0));
    [.8, 1.4].forEach((y, k) => [-1, 1].forEach(s => { const b = mesh(new THREE.BoxGeometry(.1, .75 - k * .25, .1), ice, s * .26, y + .1, 0); b.rotation.z = s * -.8; arm.add(b); }));
  }
  put(g, mesh(new THREE.CylinderGeometry(.3, .3, .16, 6), ice)).rotation.x = Math.PI / 2;
  g.position.y = .9; g.scale.setScalar(.85);
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.6)); g.position.y = .9 + (1 - p) * 4; g.scale.setScalar(.85 * (.3 + .7 * p));
    g.rotation.z = (1 - p) * Math.PI * 4 + t * .35; g.rotation.y = Math.sin(t * 1.4) * .6;
  } };
};

B[10] = () => { // Bola navideña
  const g = new THREE.Group(), gold = GOLD();
  const piv = new THREE.Group(); piv.position.y = 3.2; g.add(piv);
  piv.add(mesh(new THREE.CylinderGeometry(.01, .01, 1.2, 6), M(0xdddddd, { metalness: 1, roughness: .2 }), 0, -.6, 0));
  piv.add(mesh(new THREE.SphereGeometry(1, 48, 36), new THREE.MeshPhysicalMaterial({ color: 0xc1121f, metalness: .35, roughness: .08, clearcoat: 1 }), 0, -2.3, 0));
  piv.add(mesh(new THREE.CylinderGeometry(.25, .35, .3, 20), gold, 0, -1.2, 0));
  const band = mesh(new THREE.TorusGeometry(1.01, .05, 10, 64), gold, 0, -2.3, 0); band.rotation.x = Math.PI / 2; piv.add(band);
  [-.45, .45].forEach(y => { const b = mesh(new THREE.TorusGeometry(Math.sqrt(1 - y * y) * 1.005, .025, 8, 64), M(0xffffff, { metalness: .7, roughness: .3 }), 0, -2.3 + y, 0); b.rotation.x = Math.PI / 2; piv.add(b); });
  g.position.y = -.7;
  return { g, update(t) {
    const k = easeOut(seg(t, 0, .4));
    piv.rotation.z = (.7 * Math.exp(-t * .22) + .08) * Math.sin(t * 3.6) * k; piv.rotation.y = t * 1.2;
    piv.scale.setScalar(.2 + .8 * easeBack(seg(t, 0, .8)));
  } };
};

B[11] = () => { // Gorro de Santa
  const g = new THREE.Group(), red = M(0xc1121f, { roughness: .85 }), wh = M(0xffffff, { roughness: 1 });
  red.side = THREE.DoubleSide;
  const hat = new THREE.Group(); g.add(hat);
  hat.add(mesh(new THREE.ConeGeometry(1.1, 2.4, 32, 1, true), red, 0, 1.4, 0));
  const rim = mesh(new THREE.TorusGeometry(1.1, .3, 16, 40), wh, 0, .2, 0); rim.rotation.x = Math.PI / 2; hat.add(rim);
  const tip = new THREE.Group(); tip.position.set(0, 2.55, 0); hat.add(tip);
  tip.add(mesh(new THREE.SphereGeometry(.38, 20, 16), wh, .1, -.1, 0));
  hat.rotation.z = .18; g.position.y = -.9;
  return { g, update(t) {
    const d = bounce(seg(t, 0, 1.1)); hat.position.y = (1 - d) * 5; hat.rotation.y = (1 - easeOut(seg(t, 0, 1.2))) * Math.PI * 2;
    tip.rotation.z = Math.sin(t * 6) * .35 * Math.exp(-Math.max(0, t - 1) * .9) * seg(t, .9, 1);
    g.rotation.y = t > 1.3 ? Math.sin((t - 1.3) * .9) * .6 : 0;
  } };
};

export const CONSTRUCTORES = B;
