import * as THREE from 'three';

export const PALETA = { rojo: 0xc1121f, dorado: 0xffc84a, verde: 0x1f7a3a, verdeClaro: 0x2a9a4a, azul: 0x2f7de1, rosa: 0xff6ab0, blanco: 0xf8f8f8, crema: 0xfff1d6, madera: 0x6b4423, llama: 0xffb347 };

export const clamp01 = x => Math.max(0, Math.min(1, x));
export const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
export const easeBack = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const bounce = x => {
  x = clamp01(x); const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375;
  return n * (x -= 2.625 / d) * x + .984375;
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const sc = (m, k) => m.scale.setScalar(Math.max(.001, k));
export const parpadeo = t => .8 + Math.sin(t * 17) * .1 + Math.sin(t * 29) * .1;

export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* Ejecuta fn con Math.random determinista (misma construcción cada vez). */
export function conSemilla(seed, fn) {
  const o = Math.random; Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = o; }
}

export const DEBIL = (() => {
  try {
    const n = navigator;
    return !!((n.hardwareConcurrency && n.hardwareConcurrency <= 4) || (n.deviceMemory && n.deviceMemory <= 4) || (window.matchMedia && matchMedia('(pointer:coarse)').matches));
  } catch (e) { return false; }
})();

const MATS = new Map(), CACHEADOS = new WeakSet();

/* Material estándar con caché: mismas opciones => mismo material. No lo mutes. */
export function M(color, o = {}) {
  const cacheable = Object.values(o).every(v => typeof v !== 'object');
  const k = 'm|' + color + '|' + JSON.stringify(o);
  if (cacheable && MATS.has(k)) return MATS.get(k);
  const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .55, metalness: 0 }, o));
  if (cacheable) { MATS.set(k, m); CACHEADOS.add(m); }
  return m;
}
export const GOLD = () => M(PALETA.dorado, { metalness: .9, roughness: .25 });
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

export function starShape(R, r, n = 5) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  sh.closePath(); return sh;
}
export function starMesh(R, r, depth, mat) {
  const g = new THREE.ExtrudeGeometry(starShape(R, r), { depth, bevelEnabled: true, bevelThickness: depth * .35, bevelSize: R * .06, bevelSegments: 3 });
  g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, mat);
}
export function bow(mat, k = 1) {
  const g = new THREE.Group();
  [-1, 1].forEach(s => { const l = mesh(new THREE.TorusGeometry(.22 * k, .07 * k, 10, 24), mat, s * .24 * k, 0, 0); l.scale.set(1, 1.2, .6); l.rotation.z = s * -.9; g.add(l); });
  g.add(mesh(new THREE.SphereGeometry(.12 * k, 14, 12), mat)); return g;
}

const TIPOS_GEO = new Set(['SphereGeometry', 'BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'TorusGeometry', 'CapsuleGeometry', 'CircleGeometry', 'PlaneGeometry']);

function reducir(g) {
  const p = g.parameters;
  if (g.type === 'SphereGeometry') {
    const w = Math.max(10, Math.round(p.widthSegments * .6)), h = Math.max(8, Math.round(p.heightSegments * .6));
    if (w >= p.widthSegments) return null;
    return new THREE.SphereGeometry(p.radius, w, h, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
  }
  if (g.type === 'TorusGeometry') {
    const r = Math.max(6, Math.round(p.radialSegments * .6)), t = Math.max(12, Math.round(p.tubularSegments * .6));
    if (t >= p.tubularSegments) return null;
    return new THREE.TorusGeometry(p.radius, p.tube, r, t, p.arc);
  }
  return null;
}

function estatico(m) {
  return !!(m.isMeshStandardMaterial && !m.transparent && !m.map && !m.bumpMap && !m.normalMap && !m.roughnessMap && !m.metalnessMap && m.emissive.getHex() === 0);
}
const claveMat = m => ['x', m.type, m.color.getHex(), m.roughness, m.metalness, m.side, m.opacity, m.clearcoat || 0, m.flatShading].join('|');

/* Comparte geometrías idénticas, cachea materiales estáticos y baja segmentos en equipos débiles. */
export function optimizar(root, bajar = DEBIL) {
  const geos = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry;
    if (g && g.parameters && TIPOS_GEO.has(g.type)) {
      if (bajar) g = reducir(g) || g;
      const k = g.type + JSON.stringify(g.parameters);
      let c = geos.get(k);
      if (!c) { geos.set(k, g); c = g; }
      if (o.geometry !== c) { o.geometry.dispose(); o.geometry = c; }
    }
    const m = o.material;
    if (m && !Array.isArray(m) && estatico(m)) {
      const k = claveMat(m); let c = MATS.get(k);
      if (!c) { MATS.set(k, m); CACHEADOS.add(m); c = m; }
      if (c !== m) { m.dispose(); o.material = c; }
    }
  });
  return root;
}

/* Libera geometrías, texturas y materiales no compartidos. */
export function disposeObject(root) {
  const gs = new Set(), ms = new Set();
  root.traverse(o => {
    if (o.geometry) gs.add(o.geometry);
    const m = o.material;
    if (m) (Array.isArray(m) ? m : [m]).forEach(x => ms.add(x));
  });
  gs.forEach(g => g.dispose());
  ms.forEach(m => {
    if (CACHEADOS.has(m)) return;
    ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'].forEach(k => { if (m[k]) m[k].dispose(); });
    m.dispose();
  });
}

/* Primera malla con material básico del color de llama (para colgarle una luz). */
export function buscarLlama(root) {
  const ref = new THREE.Color(PALETA.llama); let r = null;
  root.traverse(o => {
    if (r || !o.isMesh || !o.material || !o.material.isMeshBasicMaterial) return;
    const c = o.material.color;
    if (Math.abs(c.r - ref.r) < .01 && Math.abs(c.g - ref.g) < .01 && Math.abs(c.b - ref.b) < .01) r = o;
  });
  return r;
}
