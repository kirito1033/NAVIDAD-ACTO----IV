import * as THREE from 'three';
import { CONSTRUCTORES as B } from './objetos3d.js';

const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeBack = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const bounce = x => { x = clamp01(x); const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const sc = (m, k) => m.scale.setScalar(Math.max(.001, k));

const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .55, metalness: 0 }, o));
const GOLD = () => M(0xffc84a, { metalness: .9, roughness: .25 });
const put = (p, m) => { p.add(m); return m; };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const bright = c => new THREE.MeshBasicMaterial({ color: c });

function heartShape() {
  const sh = new THREE.Shape();
  sh.moveTo(0, -.5); sh.bezierCurveTo(-.1, -.38, -.55, -.1, -.55, .18); sh.bezierCurveTo(-.55, .45, -.2, .52, 0, .3);
  sh.bezierCurveTo(.2, .52, .55, .45, .55, .18); sh.bezierCurveTo(.55, -.1, .1, -.38, 0, -.5); return sh;
}
function heartMesh(k, mat) {
  const g = new THREE.ExtrudeGeometry(heartShape(), { depth: .25, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: 4 });
  g.translate(0, 0, -.125); g.scale(k, k, k); return new THREE.Mesh(g, mat);
}
function starMesh(R, r, depth, mat) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * .3, bevelSize: R * .05, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, mat);
}
function bell(k, mat) {
  const pts = [[0, 0], [.18, -.05], [.3, -.3], [.45, -.8], [.7, -1.35], [1, -1.75], [1.08, -1.85], [.95, -1.9], [.8, -1.82]].map(a => new THREE.Vector2(a[0] * k, a[1] * k));
  const m = mesh(new THREE.LatheGeometry(pts, 24), mat); return m;
}
function bow(mat, k = 1) {
  const g = new THREE.Group();
  [-1, 1].forEach(s => { const l = mesh(new THREE.TorusGeometry(.22 * k, .07 * k, 8, 20), mat, s * .24 * k, 0, 0); l.scale.set(1, 1.2, .6); l.rotation.z = s * -.9; g.add(l); });
  g.add(mesh(new THREE.SphereGeometry(.12 * k, 12, 10), mat)); return g;
}

B[12] = () => { // Reno: aparece y salta
  const g = new THREE.Group(), fur = M(0x8a5a2e, { roughness: .9 }), pale = M(0xe6d3b0, { roughness: .9 });
  const body = new THREE.Group(); g.add(body);
  const tor = mesh(new THREE.CapsuleGeometry(.55, 1, 8, 16), fur, 0, 1.5, 0); tor.rotation.z = Math.PI / 2; body.add(tor);
  body.add(mesh(new THREE.SphereGeometry(.5, 14, 10), pale, -.2, 1.25, 0));
  [[-.65, .3], [-.65, -.3], [.65, .3], [.65, -.3]].forEach(([x, z]) => body.add(mesh(new THREE.CylinderGeometry(.1, .08, 1.1, 8), fur, x, .6, z)));
  const neck = mesh(new THREE.CapsuleGeometry(.2, .6, 6, 12), fur, -1.0, 2.0, 0); neck.rotation.z = .6; body.add(neck);
  const head = new THREE.Group(); head.position.set(-1.35, 2.5, 0); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(.38, 16, 12), fur));
  head.add(mesh(new THREE.SphereGeometry(.22, 12, 10), pale, -.35, -.1, 0));
  const nose = mesh(new THREE.SphereGeometry(.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a0a, emissiveIntensity: .9 }), -.55, -.08, 0); head.add(nose);
  [-1, 1].forEach(s => {
    head.add(mesh(new THREE.SphereGeometry(.05, 8, 8), M(0x000000), -.28, .1, s * .18));
    const ear = mesh(new THREE.ConeGeometry(.1, .3, 8), fur, .05, .35, s * .3); ear.rotation.x = s * .9; head.add(ear);
    const cu = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .3, s * .15), new THREE.Vector3(.05, .65, s * .3), new THREE.Vector3(.0, .95, s * .5), new THREE.Vector3(-.15, 1.2, s * .5)]);
    head.add(mesh(new THREE.TubeGeometry(cu, 12, .035, 6), M(0xcdb99a)));
    const cu2 = new THREE.CatmullRomCurve3([new THREE.Vector3(.0, .75, s * .32), new THREE.Vector3(-.15, .9, s * .35), new THREE.Vector3(-.3, 1.0, s * .3)]);
    head.add(mesh(new THREE.TubeGeometry(cu2, 8, .025, 6), M(0xcdb99a)));
  });
  put(body, mesh(new THREE.ConeGeometry(.12, .3, 8), pale, 1.2, 1.6, 0)).rotation.z = -1.9;
  g.rotation.y = .5; g.position.y = -1.2;
  return { g, update(t) {
    const k = easeBack(seg(t, 0, .6)); sc(g, k);
    const j = Math.abs(Math.sin(t * 3.2)) * (1.1 * Math.exp(-Math.max(0, t - .6) * .5) + .15) * seg(t, .6, .7);
    body.position.y = j; body.rotation.z = Math.sin(t * 3.2) * .08 * seg(t, .6, .8);
    head.rotation.z = Math.sin(t * 3.2 + 1) * .25; g.rotation.y = .5 + Math.sin(t * .7) * .4;
  } };
};

B[13] = () => { // Corona: se arma hoja por hoja
  const g = new THREE.Group(), leaves = [], N = 28;
  const lm = M(0x1f7a3a, { roughness: .8 });
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, r = 1.3;
    const l = mesh(new THREE.SphereGeometry(.28, 10, 8), i % 2 ? lm : M(0x2a9a4a, { roughness: .8 }), Math.cos(a) * r, Math.sin(a) * r, (i % 3 - 1) * .08);
    l.scale.set(1.6, .6, .8); l.rotation.z = a + Math.PI / 2; g.add(l); leaves.push(l);
  }
  const berries = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2, b = mesh(new THREE.SphereGeometry(.09, 10, 8), M(0xc1121f, { roughness: .2 }), Math.cos(a) * 1.3, Math.sin(a) * 1.3, .2); b.scale.setScalar(.001); g.add(b); berries.push(b); }
  const bw = bow(M(0xc1121f, { roughness: .4 }), 1.4); bw.position.set(0, -1.25, .25); bw.scale.setScalar(.001); g.add(bw);
  g.position.y = 1.3;
  return { g, update(t) {
    leaves.forEach((l, i) => { const p = easeBack(seg(t, i * .035, i * .035 + .35)); sc(l, p); l.scale.set(1.6 * Math.max(.001, p), .6 * Math.max(.001, p), .8 * Math.max(.001, p)); });
    berries.forEach((b, i) => sc(b, easeBack(seg(t, 1.1 + i * .05, 1.4 + i * .05))));
    sc(bw, easeBack(seg(t, 1.6, 2.1)));
    g.rotation.y = Math.sin(t * .8) * .5; g.rotation.z = (1 - easeOut(seg(t, 0, 1.5))) * 2;
  } };
};

B[14] = () => { // Casita de jengibre: sube y cae el techo
  const g = new THREE.Group(), dough = M(0xa8642c, { roughness: .9 }), ice = M(0xffffff, { roughness: .6 });
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(new THREE.BoxGeometry(2.2, 1.4, 1.8), dough, 0, .7, 0));
  body.add(mesh(new THREE.BoxGeometry(.5, .9, .08), M(0x5a2e12), 0, .45, .93));
  [-.7, .7].forEach(x => body.add(mesh(new THREE.BoxGeometry(.4, .4, .06), bright(0xffe08a), x, .8, .93)));
  const roof = new THREE.Group(); roof.position.y = 1.4; g.add(roof);
  [-1, 1].forEach(s => { const p = mesh(new THREE.BoxGeometry(1.5, .12, 2.0), ice, s * .62, .45, 0); p.rotation.z = s * .65; roof.add(p); });
  const cs = [0xc1121f, 0x1f9d4a, 0xffc23b, 0x2f7de1], cand = [];
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; const c = mesh(new THREE.SphereGeometry(.09, 8, 8), M(cs[i % 4], { roughness: .3 }), s * (.4 + (i >> 1) * .2), .6 + (i >> 1) * -.03 + .15, -.6 + (i >> 1) * .6); c.scale.setScalar(.001); roof.add(c); cand.push(c); }
  const ch = mesh(new THREE.BoxGeometry(.3, .6, .3), M(0x8a3b2b), .6, 2.1, -.4); g.add(ch);
  g.position.y = -1.2;
  return { g, update(t) {
    const r = easeOut(seg(t, 0, .7)); body.scale.y = Math.max(.001, r); ch.visible = t > .7;
    roof.position.y = 1.4 + (1 - bounce(seg(t, .7, 1.4))) * 4; roof.visible = t > .7;
    cand.forEach((c, i) => sc(c, easeBack(seg(t, 1.4 + i * .1, 1.7 + i * .1))));
    g.rotation.y = .5 + Math.sin(t * .8) * .5;
  } };
};

B[15] = () => { // Galleta de jengibre: gira y saluda
  const g = new THREE.Group(), d = M(0xb8742f, { roughness: .9 }), ic = M(0xffffff, { roughness: .5 });
  const flat = m => { m.scale.z = .35; return m; };
  const body = new THREE.Group(); g.add(body);
  body.add(flat(mesh(new THREE.CapsuleGeometry(.5, .6, 8, 16), d, 0, 1.5, 0)));
  body.add(flat(mesh(new THREE.SphereGeometry(.55, 20, 16), d, 0, 2.55, 0)));
  [-1, 1].forEach(s => {
    const leg = flat(mesh(new THREE.CapsuleGeometry(.2, .6, 6, 12), d, s * .35, .5, 0)); leg.rotation.z = s * .12; body.add(leg);
  });
  const armL = new THREE.Group(); armL.position.set(-.55, 1.9, 0); body.add(armL);
  put(armL, flat(mesh(new THREE.CapsuleGeometry(.17, .7, 6, 12), d, -.45, 0, 0))).rotation.z = Math.PI / 2;
  const armR = new THREE.Group(); armR.position.set(.55, 1.9, 0); body.add(armR);
  const ar = flat(mesh(new THREE.CapsuleGeometry(.17, .7, 6, 12), d, .45, 0, 0)); ar.rotation.z = Math.PI / 2; armR.add(ar);
  [-.18, .18].forEach(x => body.add(mesh(new THREE.SphereGeometry(.06, 8, 8), M(0x222222), x, 2.65, .2)));
  const sm = mesh(new THREE.TorusGeometry(.2, .035, 6, 14, Math.PI), ic, 0, 2.45, .2); sm.rotation.z = Math.PI; body.add(sm);
  [1.7, 1.3, .9].forEach((y, i) => body.add(mesh(new THREE.SphereGeometry(.08, 10, 8), M([0xc1121f, 0x1f9d4a, 0x2f7de1][i], { roughness: .3 }), 0, y + .1, .18)));
  g.position.y = -.9;
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.2)); sc(g, .2 + .8 * p);
    g.rotation.y = (1 - p) * Math.PI * 4;
    const w = seg(t, 1.2, 1.4); armR.rotation.z = w * (.9 + Math.sin(t * 8) * .35);
    body.position.y = Math.abs(Math.sin(t * 4)) * .12 * w;
  } };
};

B[16] = () => { // Taza de chocolate caliente con vapor
  const g = new THREE.Group(), cup = M(0xf4f4f8, { roughness: .3 }); cup.side = THREE.DoubleSide;
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(new THREE.CylinderGeometry(1, .8, 1.3, 32, 1, true), cup, 0, .65, 0));
  body.add(mesh(new THREE.CylinderGeometry(.8, .8, .08, 32), cup, 0, .05, 0));
  body.add(mesh(new THREE.CylinderGeometry(.95, .95, .05, 32), M(0x4a2412, { roughness: .2 }), 0, 1.1, 0));
  const h = mesh(new THREE.TorusGeometry(.4, .09, 10, 24), cup, 1.05, .65, 0); body.add(h);
  body.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, .08, 32), M(0xc1121f, { roughness: .4 }), 0, -.03, 0));
  const mm = []; [[-.3, .2], [.25, -.2], [.1, .4]].forEach(([x, z], i) => { const m = mesh(new THREE.BoxGeometry(.32, .26, .32), M(0xffffff, { roughness: .9 }), x, 1.28, z); m.rotation.y = i; m.scale.setScalar(.001); body.add(m); mm.push(m); });
  const steam = []; for (let i = 0; i < 9; i++) { const s = mesh(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), 0, 1.4, 0); g.add(s); steam.push(s); }
  g.position.y = -1;
  return { g, update(t) {
    body.position.y = (1 - bounce(seg(t, 0, .9))) * 4; body.rotation.y = t * .5;
    mm.forEach((m, i) => sc(m, easeBack(seg(t, 1 + i * .15, 1.4 + i * .15))));
    steam.forEach((s, i) => { const u = ((t * .5 + i / 9) % 1), on = seg(t, 1.1, 1.6); s.position.set(Math.sin(u * 7 + i) * .3, 1.4 + u * 2.2, Math.cos(u * 5 + i) * .2); s.material.opacity = (1 - u) * .45 * on; sc(s, .4 + u * 1.3); });
  } };
};

B[17] = () => { // Trineo con regalos: llega deslizando
  const g = new THREE.Group(), red = M(0xc1121f, { roughness: .35 }), gold = GOLD();
  [-.6, .6].forEach(z => { const r = mesh(new THREE.BoxGeometry(3, .1, .1), gold, 0, .1, z); g.add(r); const c = mesh(new THREE.TorusGeometry(.4, .05, 8, 16, Math.PI), gold, 1.5, .5, z); c.rotation.z = -Math.PI / 2 + Math.PI; g.add(c); });
  g.add(mesh(new THREE.BoxGeometry(2.4, .15, 1.4), M(0x5a2d12), 0, .45, 0));
  g.add(mesh(new THREE.BoxGeometry(2.4, .7, .12), red, 0, .85, .7)); g.add(mesh(new THREE.BoxGeometry(2.4, .7, .12), red, 0, .85, -.7));
  g.add(mesh(new THREE.BoxGeometry(.12, 1.1, 1.4), red, -1.2, 1.0, 0));
  const gs = [];
  [[-.4, .45, 0xffc23b], [.3, .4, 0x2f7de1], [.0, .95, 0x1f9d4a]].forEach(([x, y, c], i) => { const b = mesh(new THREE.BoxGeometry(.7, .6, .7), M(c, { roughness: .4 }), x, .9 + (i === 2 ? .6 : 0), i === 1 ? .15 : -.1); g.add(b); b.add(mesh(new THREE.BoxGeometry(.72, .12, .72), M(0xffffff), 0, 0, 0)); gs.push(b); });
  g.rotation.y = -.5; g.position.y = -.9;
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.3)); g.position.x = -7 * (1 - p); g.rotation.z = Math.sin(t * 2) * .03 + (1 - p) * .1;
    g.rotation.y = -.5 + (1 - p) * .6 + Math.sin(t * .8) * .3;
    gs.forEach((b, i) => { b.position.y += 0; b.rotation.y = Math.sin(t * 3 + i) * .05 * seg(t, 1.3, 1.5); });
  } };
};

B[18] = () => { // Ángel: desciende y bate las alas
  const g = new THREE.Group(), wh = M(0xf6f2ea, { roughness: .7 });
  const pts = [[0, 0], [.5, .05], [.45, .5], [.3, 1.1], [.22, 1.5], [0, 1.55]].map(a => new THREE.Vector2(a[0], a[1]));
  const body = new THREE.Group(); g.add(body);
  wh.side = THREE.DoubleSide;
  body.add(mesh(new THREE.LatheGeometry(pts, 24), wh, 0, 0, 0));
  body.add(mesh(new THREE.SphereGeometry(.3, 16, 12), M(0xf0b79b), 0, 1.85, 0));
  body.add(mesh(new THREE.SphereGeometry(.32, 16, 12, 0, 6.28, 0, 1.5), M(0xe0b050), 0, 1.9, -.03));
  const halo = mesh(new THREE.TorusGeometry(.3, .035, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd36b }), 0, 2.35, 0); halo.rotation.x = Math.PI / 2; body.add(halo);
  [-1, 1].forEach(s => { const a = mesh(new THREE.CapsuleGeometry(.07, .5, 6, 10), wh, s * .45, 1.1, .1); a.rotation.z = s * -.7; a.rotation.x = -.6; body.add(a); });
  const wings = [];
  [-1, 1].forEach(s => {
    const w = new THREE.Group(); w.position.set(s * .15, 1.3, -.25); body.add(w);
    for (let i = 0; i < 4; i++) { const f = mesh(new THREE.SphereGeometry(.5, 12, 8), wh, s * (.5 + i * .25), .5 - i * .18, 0); f.scale.set(1.3, .35, .12); f.rotation.z = s * (.4 + i * .12); w.add(f); }
    wings.push([w, s]);
  });
  g.position.y = -1;
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.4)); g.position.y = -1 + (1 - p) * 5 + Math.sin(t * 2) * .15 * p; g.rotation.y = (1 - p) * 3 + Math.sin(t * .6) * .3;
    wings.forEach(([w, s]) => { w.rotation.y = s * (.5 + Math.sin(t * 6) * .35); });
    halo.scale.setScalar(1 + Math.sin(t * 4) * .06);
  } };
};

B[19] = () => { // Muérdago: cuelga y se balancea
  const g = new THREE.Group(), lv = M(0x3a8a3a, { roughness: .6 });
  const piv = new THREE.Group(); piv.position.y = 3.4; g.add(piv);
  piv.add(mesh(new THREE.CylinderGeometry(.03, .03, .8, 6), M(0x5a3a1a), 0, -.4, 0));
  for (let i = 0; i < 5; i++) [-1, 1].forEach(s => {
    const l = mesh(new THREE.SphereGeometry(.4, 12, 8), lv, s * .45, -.9 - i * .28, 0); l.scale.set(1.5, .35, .5); l.rotation.z = s * (.5 + i * .12); piv.add(l);
  });
  const berries = [];
  [[0, -.9], [-.15, -.8], [.15, -.82], [.08, -.7]].forEach(([x, y]) => { const b = mesh(new THREE.SphereGeometry(.13, 12, 10), M(0xffffff, { roughness: .2 }), x, y - .15, .2); b.scale.setScalar(.001); piv.add(b); berries.push(b); });
  const bw = bow(M(0xc1121f, { roughness: .4 }), 1.5); bw.position.y = -.1; piv.add(bw);
  g.position.y = -.4;
  return { g, update(t) {
    piv.rotation.z = (.75 * Math.exp(-t * .3) + .06) * Math.sin(t * 3.4) * easeOut(seg(t, 0, .3));
    sc(piv, .3 + .7 * easeBack(seg(t, 0, .7)));
    berries.forEach((b, i) => sc(b, easeBack(seg(t, .9 + i * .15, 1.3 + i * .15))));
  } };
};

B[20] = () => { // Luces: se encienden una por una
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(-2.6 + u * 5.2, 3 - Math.sin(u * Math.PI) * 1.6, 0)); }
  const cv = new THREE.CatmullRomCurve3(pts);
  g.add(mesh(new THREE.TubeGeometry(cv, 60, .03, 6), M(0x0b2a14)));
  [-2.6, 2.6].forEach(x => g.add(mesh(new THREE.CylinderGeometry(.05, .05, .4, 6), GOLD(), x, 3.05, 0)));
  const cols = [0xff3a3a, 0xffc04a, 0x4aa8ff, 0x59ff7a, 0xff6ad5], bulbs = [];
  for (let i = 0; i < 13; i++) {
    const p = cv.getPointAt((i + .5) / 13), b = mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: cols[i % 5] }), p.x, p.y - .18, 0);
    b.scale.set(.8, 1.2, .8); g.add(b); bulbs.push(b);
    g.add(mesh(new THREE.CylinderGeometry(.05, .06, .1, 6), M(0x111111), p.x, p.y - .03, 0));
  }
  g.position.y = -1.3;
  return { g, update(t) {
    bulbs.forEach((b, i) => { const on = easeBack(seg(t, i * .1, i * .1 + .25)); const tw = 1 + Math.sin(t * 5 + i) * .12 * seg(t, 1.5, 2); sc(b, on * tw); b.scale.y = Math.max(.001, on * tw * 1.4); b.scale.x = b.scale.z = Math.max(.001, on * tw * .9); });
    g.rotation.z = Math.sin(t * 1.2) * .03; g.rotation.y = Math.sin(t * .7) * .35;
  } };
};

B[21] = () => { // Globo de nieve: se agita y nieva dentro
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.5, 1.8, .7, 28), M(0xc1121f, { roughness: .4 }), 0, .35, 0));
  put(g, mesh(new THREE.TorusGeometry(1.5, .08, 8, 32), GOLD(), 0, .72, 0)).rotation.x = Math.PI / 2;
  const glass = mesh(new THREE.SphereGeometry(1.8, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: .22, roughness: .05, depthWrite: false, side: THREE.DoubleSide }), 0, 2.5, 0);
  const inner = new THREE.Group(); g.add(inner);
  inner.add(mesh(new THREE.CylinderGeometry(1.3, 1.4, .3, 24), M(0xf2f6ff, { roughness: .95 }), 0, .85, 0));
  [[1.0, 1.4, .95], [.8, 1.2, 1.5], [.6, 1.0, 2.0]].forEach(([r, h, y]) => { const geo = new THREE.ConeGeometry(r, h, 16); inner.add(mesh(geo, M(0x1f7a3a, { roughness: .8 }), 0, y + h / 2 - .15, 0)); });
  inner.add(mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd34a }), 0, 3.0, 0));
  const N = 70, pos = new Float32Array(N * 3), ph = [];
  for (let i = 0; i < N; i++) ph.push([Math.random() * 6.28, Math.random() * 1.4, Math.random() * 2]);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, depthWrite: false })); flakes.frustumCulled = false; inner.add(flakes);
  g.add(glass); g.position.y = -1.2;
  return { g, update(t) {
    const shake = seg(t, .2, 1.2);
    g.rotation.z = Math.sin(t * 24) * .22 * shake * (1 - seg(t, 1, 1.3)); g.rotation.x = Math.cos(t * 19) * .12 * shake * (1 - seg(t, 1, 1.3));
    g.rotation.y = t * .4; sc(g, .3 + .7 * easeBack(seg(t, 0, .5)));
    const sw = Math.max(0, 1 - seg(t, 1.2, 4));
    for (let i = 0; i < N; i++) {
      const [a, r, o] = ph[i], y = 3.6 - (((t + o * 3) * (.5 + o * .15)) % 2.6) - (1 - sw) * 0;
      const rad = Math.min(1.5, r + .2 + sw * .3) * Math.sqrt(Math.max(0, 1 - Math.pow((y - 2.5) / 1.8, 2))) ;
      pos[i * 3] = Math.cos(a + t * (1 + sw * 3)) * rad; pos[i * 3 + 1] = Math.max(1.1, y); pos[i * 3 + 2] = Math.sin(a + t * (1 + sw * 3)) * rad;
    }
    pg.attributes.position.needsUpdate = true;
  } };
};

B[22] = () => { // Cascabeles: tres campanitas que suenan en cadena
  const g = new THREE.Group(), gold = GOLD(); gold.side = THREE.DoubleSide;
  const rib = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 3.2, 0), new THREE.Vector3(0, 3.55, 0), new THREE.Vector3(1.6, 3.2, 0)]);
  g.add(mesh(new THREE.TubeGeometry(rib, 20, .08, 6), M(0xc1121f, { roughness: .4 })));
  const bs = [];
  [-1.2, 0, 1.2].forEach((x, i) => {
    const piv = new THREE.Group(); piv.position.set(x, 3.3 + (i === 1 ? .2 : 0), 0); g.add(piv);
    const b = bell(.55, gold); b.position.y = -.1; piv.add(b);
    piv.add(mesh(new THREE.SphereGeometry(.1, 10, 8), gold, 0, -1.15, 0));
    bs.push(piv);
  });
  const bw = bow(M(0xc1121f, { roughness: .4 }), 1.4); bw.position.set(0, 3.7, .05); g.add(bw);
  const holly = M(0x1f7a3a); [-.5, .5].forEach(s => { const l = mesh(new THREE.SphereGeometry(.3, 10, 8), holly, s * .5, 3.55, .1); l.scale.set(1.6, .4, .4); l.rotation.z = s * .5; g.add(l); });
  g.position.y = -1.6;
  return { g, update(t) {
    sc(g, .3 + .7 * easeBack(seg(t, 0, .6)));
    bs.forEach((p, i) => { const k = seg(t, .3 + i * .25, .6 + i * .25); p.rotation.z = Math.sin(t * 7 - i * 1.5) * (.55 * Math.exp(-Math.max(0, t - 1.4) * .15) + .1) * k; });
  } };
};

B[23] = () => { // Cometa: cruza el cielo y se queda orbitando
  const g = new THREE.Group();
  const head = starMesh(.5, .22, .2, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1.1, metalness: .4, roughness: .3 })); g.add(head);
  const N = 18, tr = [];
  for (let i = 0; i < N; i++) { const s = mesh(new THREE.SphereGeometry(.2, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd36b : 0xfff3b0, transparent: true, opacity: .8 }), 0, 0, 0); g.add(s); tr.push(s); }
  const P = (t) => {
    if (t < 1.5) { const u = easeOut(t / 1.5); return new THREE.Vector3(-5 + u * 5, 5 - u * 3.6, 0); }
    const a = (t - 1.5) * 1.6; return new THREE.Vector3(Math.sin(a) * .9, 1.4 + Math.cos(a) * .5, Math.cos(a) * .6);
  };
  g.position.y = 0;
  return { g, update(t) {
    const p = P(t); head.position.copy(p); head.rotation.y = t * 3; head.rotation.z = t * 2;
    tr.forEach((s, i) => { const q = P(Math.max(0, t - (i + 1) * .045)); s.position.copy(q); sc(s, 1 - i / N); s.material.opacity = .85 * (1 - i / N); });
  } };
};

B[24] = () => { // Luna creciente con estrellas
  const g = new THREE.Group();
  const R = 1.5, r = 1.25, d = .6, x0 = (d * d + R * R - r * r) / (2 * d), y0 = Math.sqrt(R * R - x0 * x0);
  const th0 = Math.atan2(y0, x0), ph0 = Math.atan2(-y0, x0 - d);
  const sh = new THREE.Shape(); const n = 40;
  for (let i = 0; i <= n; i++) { const a = th0 + (2 * Math.PI - 2 * th0) * i / n; const x = Math.cos(a) * R, y = Math.sin(a) * R; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const a1 = ph0 + 2 * Math.PI, a2 = -ph0;
  for (let i = 0; i <= n; i++) { const a = a1 + (a2 - a1) * i / n; sh.lineTo(d + Math.cos(a) * r, Math.sin(a) * r); }
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 3 }); geo.translate(0, 0, -.175);
  const mat = M(0xfff2b8, { emissive: 0xffe08a, emissiveIntensity: .6, roughness: .4 });
  const moon = new THREE.Mesh(geo, mat); moon.rotation.z = -.5; g.add(moon);
  const stars = [];
  [[1.5, 1.6, .3], [2.0, .2, .22], [1.2, -1.2, .26], [-.2, 2.0, .2]].forEach(([x, y, k]) => { const s = starMesh(k, k * .45, .08, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: .9 })); s.position.set(x, y, 0); g.add(s); stars.push(s); });
  g.position.y = .9;
  return { g, update(t) {
    const p = easeOut(seg(t, 0, 1.3)); g.position.y = .9 - (1 - p) * 4; moon.rotation.y = (1 - p) * Math.PI * 2 + Math.sin(t * .8) * .4;
    stars.forEach((s, i) => { sc(s, easeBack(seg(t, .8 + i * .2, 1.2 + i * .2)) * (1 + Math.sin(t * 4 + i) * .15)); s.rotation.z = t * (i % 2 ? 1 : -1); });
  } };
};

B[25] = () => { // Libro de cuentos: se abre y pasa las páginas
  const g = new THREE.Group(), cov = M(0x8f1d22, { roughness: .5 }), pg = M(0xfff4d6, { roughness: .9 });
  const W = 1.5, H = 2.1;
  const right = new THREE.Group(); g.add(right);
  right.add(mesh(new THREE.BoxGeometry(W, H, .08), cov, W / 2, 0, -.12));
  right.add(mesh(new THREE.BoxGeometry(W - .1, H - .12, .12), pg, W / 2, 0, -.02));
  const left = new THREE.Group(); g.add(left);
  left.add(mesh(new THREE.BoxGeometry(W, H, .08), cov, -W / 2, 0, -.12));
  left.add(mesh(new THREE.BoxGeometry(W - .1, H - .12, .12), pg, -W / 2, 0, -.02));
  const star = starMesh(.3, .13, .05, GOLD()); star.position.set(-W / 2, 0, -.2); left.add(star);
  g.add(mesh(new THREE.BoxGeometry(.12, H, .3), cov, 0, 0, -.1));
  const pages = [];
  for (let i = 0; i < 3; i++) { const pv = new THREE.Group(); pv.position.z = .05 + i * .004; const p = mesh(new THREE.BoxGeometry(W - .15, H - .2, .01), pg, (W - .15) / 2, 0, 0); pv.add(p);
    for (let k = 0; k < 6; k++) pv.add(mesh(new THREE.BoxGeometry(W * .6, .04, .005), M(0x6b5a45), (W - .15) / 2, .6 - k * .22, .01));
    g.add(pv); pages.push(pv); }
  g.position.y = 1.0; g.rotation.x = -.15;
  return { g, update(t) {
    const o = easeOut(seg(t, .3, 1.5));
    left.rotation.y = Math.PI * (1 - o);
    left.visible = true;
    pages.forEach((pv, i) => { const s = 1.6 + i * .9; const f = easeOut(seg(t, s, s + .8)); pv.rotation.y = -Math.PI * f * (o > .99 ? 1 : 0); pv.visible = o > .5; });
    g.position.y = .6 + easeOut(seg(t, 0, .6)) * .4 + Math.sin(t * 1.5) * .05; g.rotation.y = Math.sin(t * .6) * .3;
    star.visible = o < .98 || true;
  } };
};

B[26] = () => { // Farol: cuelga y parpadea
  const g = new THREE.Group(), iron = M(0x2a2a2e, { metalness: .6, roughness: .5 });
  const piv = new THREE.Group(); piv.position.y = 3.6; g.add(piv);
  piv.add(mesh(new THREE.TorusGeometry(.3, .04, 8, 20), iron, 0, .1, 0));
  piv.add(mesh(new THREE.ConeGeometry(.75, .6, 6), iron, 0, -.4, 0));
  piv.add(mesh(new THREE.CylinderGeometry(.6, .6, .1, 6), iron, 0, -2.2, 0));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; piv.add(mesh(new THREE.CylinderGeometry(.03, .03, 1.8, 5), iron, Math.cos(a) * .6, -1.3, Math.sin(a) * .6)); }
  piv.add(mesh(new THREE.CylinderGeometry(.58, .58, 1.7, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd9a0, transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false }), 0, -1.3, 0));
  piv.add(mesh(new THREE.CylinderGeometry(.14, .16, .7, 12), M(0xfff1d6), 0, -1.85, 0));
  const flame = mesh(new THREE.SphereGeometry(.18, 12, 10), bright(0xffb347), 0, -1.3, 0); flame.scale.set(.7, 1.4, .7); piv.add(flame);
  g.position.y = -1.4;
  return { g, update(t) {
    piv.rotation.z = (.6 * Math.exp(-t * .3) + .05) * Math.sin(t * 3.2) * easeOut(seg(t, 0, .3));
    sc(piv, .3 + .7 * easeBack(seg(t, 0, .7)));
    const f = easeBack(seg(t, .8, 1.3)), fl = 1 + Math.sin(t * 17) * .1; flame.scale.set(.7 * Math.max(.001, f) * fl, 1.4 * Math.max(.001, f) * fl, .7 * Math.max(.001, f) * fl);
  } };
};

B[27] = () => { // Corazón: late y suelta corazoncitos
  const g = new THREE.Group();
  const big = heartMesh(2.2, new THREE.MeshPhysicalMaterial({ color: 0xd4122a, roughness: .2, clearcoat: 1, emissive: 0x5a0010, emissiveIntensity: .5 }));
  g.add(big);
  const small = [];
  for (let i = 0; i < 5; i++) { const h = heartMesh(.45, M(0xff6ab0, { roughness: .3, emissive: 0x80204a, emissiveIntensity: .4 })); h.scale.setScalar(.001); g.add(h); small.push(h); }
  g.position.y = .9;
  return { g, update(t) {
    const p = easeBack(seg(t, 0, .9)); const beat = t > .9 ? 1 + Math.max(0, Math.sin(t * 6)) * .08 + Math.max(0, Math.sin(t * 6 - 1)) * .05 : 1;
    sc(big, p * beat); big.rotation.y = (1 - easeOut(seg(t, 0, 1.2))) * Math.PI * 3 + Math.sin(t * .8) * .35;
    small.forEach((h, i) => { const u = ((t * .35 + i / 5) % 1), on = seg(t, 1, 1.4); h.position.set(Math.sin(u * 5 + i * 2) * 1.2, 1 + u * 2.6, .5); sc(h, on * Math.sin(u * Math.PI) * 1.4); h.rotation.z = Math.sin(u * 6 + i) * .4; });
  } };
};

B[28] = () => { // Acebo: las hojas se abren y salen las bayas
  const g = new THREE.Group(), lv = M(0x1f7a3a, { roughness: .45 });
  const leaves = [];
  [-1, 1].forEach(s => [0, 1, 2].forEach(i => {
    const piv = new THREE.Group(); piv.position.set(0, .3, 0); g.add(piv);
    const l = mesh(new THREE.SphereGeometry(.6, 14, 10), lv, s * .7, 0, 0); l.scale.set(1.5, .22, .7); piv.add(l);
    for (let k = -2; k <= 2; k++) { const sp = mesh(new THREE.ConeGeometry(.07, .22, 5), lv, s * (.7 + k * .28), k % 2 ? .12 : -.12, 0); sp.rotation.z = (k % 2 ? 1 : -1) * Math.PI / 2; piv.add(sp); }
    piv.userData = { s, i }; leaves.push(piv);
  }));
  const berries = [];
  [[0, 0, .25], [.25, -.1, .2], [-.25, -.1, .2]].forEach(([x, y, z]) => { const b = mesh(new THREE.SphereGeometry(.22, 14, 12), M(0xd4122a, { roughness: .15 }), x, .2 + y, z); b.scale.setScalar(.001); g.add(b); berries.push(b); });
  const bw = bow(M(0xc1121f, { roughness: .4 }), 1.2); bw.position.set(0, -.45, .1); bw.scale.setScalar(.001); g.add(bw);
  g.position.y = .8; g.rotation.x = -.35;
  return { g, update(t) {
    leaves.forEach(p => { const { s, i } = p.userData; const o = easeBack(seg(t, i * .2, i * .2 + .7)); p.rotation.z = s * (-1.4 + o * (1.2 + i * .55)) * -1 * -1; p.rotation.z = s * (o * (.15 + i * .45) - .1) * -1; sc(p, .2 + .8 * Math.min(1, o)); });
    berries.forEach((b, i) => sc(b, easeBack(seg(t, 1 + i * .15, 1.4 + i * .15))));
    sc(bw, easeBack(seg(t, 1.5, 2))); g.rotation.y = Math.sin(t * .9) * .5;
  } };
};

B[29] = () => { // Regalos apilados: caen uno sobre otro
  const g = new THREE.Group(), rib = GOLD();
  const defs = [[2.0, .9, 0xc1121f, 0], [1.5, .8, 0x1f7a3a, .9], [1.0, .7, 0x2f7de1, 1.7]];
  const boxes = [];
  defs.forEach(([w, h, c, y], i) => {
    const b = new THREE.Group(); b.position.y = y;
    b.add(mesh(new THREE.BoxGeometry(w, h, w), M(c, { roughness: .35 }), 0, h / 2, 0));
    b.add(mesh(new THREE.BoxGeometry(.2, h + .02, w + .02), rib, 0, h / 2, 0)); b.add(mesh(new THREE.BoxGeometry(w + .02, h + .02, .2), rib, 0, h / 2, 0));
    g.add(b); boxes.push([b, y, i]);
  });
  const bw = bow(rib, 1.5); bw.position.y = 2.5; g.add(bw);
  const star = starMesh(.35, .15, .1, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1 })); star.position.y = 3.2; g.add(star);
  g.position.y = -1.2;
  return { g, update(t) {
    boxes.forEach(([b, y, i]) => { const p = bounce(seg(t, i * .5, i * .5 + .7)); b.position.y = y + (1 - p) * 5; b.visible = t > i * .5; b.rotation.y = (1 - easeOut(seg(t, i * .5, i * .5 + .8))) * 1.5 + i * .15; });
    sc(bw, easeBack(seg(t, 1.7, 2.1))); sc(star, easeBack(seg(t, 2.1, 2.5))); star.rotation.y = t * 2.5;
    g.rotation.y = Math.sin(t * .7) * .4;
  } };
};
