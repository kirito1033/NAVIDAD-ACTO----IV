import * as THREE from 'three';
import { M, mesh, starMesh, easeOut, easeBack, bounce, seg } from './util3d.js';

const GOLD = () => M(0xffc84a, { metalness: .9, roughness: .25 });
const pop = (o, k) => o.scale.setScalar(Math.max(.001, k * (o.userData.s || 1)));

function heartMesh(s, mat) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -.9);
  sh.bezierCurveTo(-1.3, -.2, -.9, .9, 0, .4);
  sh.bezierCurveTo(.9, .9, 1.3, -.2, 0, -.9);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 4 });
  geo.translate(0, 0, -.2);
  const m = new THREE.Mesh(geo, mat); m.userData.s = s; m.scale.setScalar(s); return m;
}
const rojoBrillo = () => M(0xe0223a, { emissive: 0x8a0f20, emissiveIntensity: .6, roughness: .3, metalness: .2 });

/* 8: Atardecer (sol, nubes y estrellas) */
function atardecer() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, .2, 48), M(0x1d3f78, { roughness: .35, metalness: .2 }), 0, -.1, 0));
  const sol = new THREE.Group(); g.add(sol);
  sol.add(mesh(new THREE.SphereGeometry(1.05, 36, 28), new THREE.MeshBasicMaterial({ color: 0xff9a2e })));
  const halo = mesh(new THREE.SphereGeometry(1.5, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending }));
  sol.add(halo);
  const rayos = new THREE.Group(); sol.add(rayos);
  for (let i = 0; i < 7; i++) {
    const a = .25 + i * (Math.PI - .5) / 6;
    const r = mesh(new THREE.BoxGeometry(.12, .5, .06), new THREE.MeshBasicMaterial({ color: 0xffd36b }), Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0);
    r.rotation.z = a - Math.PI / 2; rayos.add(r);
  }
  const nubes = new THREE.Group(); g.add(nubes);
  const cm = M(0xffd9e0, { roughness: 1, emissive: 0xff8fa3, emissiveIntensity: .25 });
  [[-1.7, 1.6, .7], [1.8, 1.2, -.3], [.2, 2.5, -.8]].forEach(([x, y, z]) => {
    const c = new THREE.Group(); c.position.set(x, y, z); c.userData.x0 = x; c.scale.setScalar(.001);
    [[0, 0, .5], [.5, -.05, .38], [-.5, -.08, .36], [.2, .2, .34]].forEach(([a, b, r]) => c.add(mesh(new THREE.SphereGeometry(r, 14, 10), cm, a, b, 0)));
    nubes.add(c);
  });
  const estr = [[-2, 2.7], [2.1, 2.3], [.9, 3.1]].map(([x, y]) => {
    const s = starMesh(.2, .09, .06, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1 })); s.position.set(x, y, 0); s.scale.setScalar(.001); g.add(s); return s;
  });
  g.position.y = -.9;
  return { g, update(t) {
    sol.position.y = -1 + easeOut(seg(t, 0, 2.2)) * 1.35;
    halo.scale.setScalar(1 + Math.sin(t * 2) * .05);
    rayos.rotation.z = Math.sin(t * .8) * .12;
    nubes.children.forEach((c, i) => { c.scale.setScalar(Math.max(.001, easeBack(seg(t, .6 + i * .25, 1.2 + i * .25)))); c.position.x = c.userData.x0 + Math.sin(t * .5 + i) * .25; });
    estr.forEach((s, i) => { s.scale.setScalar(Math.max(.001, easeBack(seg(t, 1.6 + i * .2, 2.1 + i * .2)) * (1 + Math.sin(t * 3 + i) * .1))); s.rotation.y = t * 1.5; });
    g.rotation.y = Math.sin(t * .5) * .45;
  } };
}

/* 15: Rosa */
function rosa() {
  const g = new THREE.Group(), verde = M(0x1f7a3a, { roughness: .7 });
  const rojos = [M(0xc1121f, { roughness: .45 }), M(0xa30f1a, { roughness: .5 }), M(0xd62832, { roughness: .45 })];
  const tallo = mesh(new THREE.CylinderGeometry(.07, .09, 2.4, 10), verde, 0, 1.2, 0); g.add(tallo);
  const hojas = [-1, 1].map(s => { const h = mesh(new THREE.SphereGeometry(1, 12, 8), verde, s * .35, 1, 0); h.scale.set(.5, .08, .22); h.rotation.z = s * .5; h.visible = false; g.add(h); return h; });
  const flor = new THREE.Group(); flor.position.y = 2.5; g.add(flor);
  const bud = mesh(new THREE.SphereGeometry(.3, 16, 12), rojos[1]); bud.scale.y = 1.3; flor.add(bud);
  const geoP = new THREE.SphereGeometry(1, 12, 10), anillos = [];
  [[5, .32, 0, .5], [7, .52, -.08, .55], [9, .74, -.18, .5]].forEach(([n, r, dy, h], k) => {
    const ring = new THREE.Group(); flor.add(ring); anillos.push(ring);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + k * .4;
      const p = mesh(geoP, rojos[k], Math.cos(a) * r, dy + .1, Math.sin(a) * r);
      p.scale.set(.1, h, .26 + k * .08); p.rotation.set(0, -a, -(.15 + k * .2)); ring.add(p);
    }
  });
  const sc = mesh(new THREE.SphereGeometry(.05, 8, 6), GOLD(), 0, .45, 0); flor.add(sc);
  g.position.y = -1.3;
  return { g, update(t) {
    const s = easeOut(seg(t, 0, .9)); tallo.scale.y = Math.max(.001, s); tallo.position.y = 1.2 * s;
    hojas.forEach((h, i) => { h.visible = t > .7; h.scale.setScalar(Math.max(.001, easeBack(seg(t, .7 + i * .15, 1.2 + i * .15)))); h.scale.y *= .16; });
    flor.scale.setScalar(Math.max(.001, easeBack(seg(t, .6, 1.3))));
    anillos.forEach((r, k) => { const o = Math.max(.001, easeBack(seg(t, 1 + k * .3, 1.7 + k * .3))); r.scale.set(o, 1, o); });
    flor.rotation.y = t * .5; g.rotation.z = Math.sin(t * 1.2) * .05;
  } };
}

/* 22: Anillos entrelazados */
function anillos() {
  const g = new THREE.Group(), oro = GOLD();
  const a = mesh(new THREE.TorusGeometry(.9, .13, 18, 56), oro, -.45, 0, 0);
  const b = mesh(new THREE.TorusGeometry(.9, .13, 18, 56), oro, .45, 0, 0); b.rotation.x = Math.PI / 2;
  const gema = mesh(new THREE.OctahedronGeometry(.2), M(0xbfe9ff, { roughness: .05, emissive: 0x66ccff, emissiveIntensity: .7 }), -.45, 1.05, 0);
  const par = new THREE.Group(); par.add(a, b, gema); par.scale.setScalar(1.3); g.add(par);
  g.position.y = 1.1;
  return { g, update(t) {
    const k = easeOut(seg(t, 0, 1.2));
    a.position.x = -.45 - (1 - k) * 4; b.position.x = .45 + (1 - k) * 4;
    gema.position.x = a.position.x; pop(gema, easeBack(seg(t, 1, 1.5)));
    gema.rotation.y = t * 3;
    par.rotation.y = t * .7; par.rotation.x = Math.sin(t * .9) * .25; par.position.y = Math.sin(t * 1.5) * .15;
  } };
}

/* 26: Astronauta con un corazon y su luna */
function astronauta() {
  const g = new THREE.Group(), bl = M(0xf4f6fb, { roughness: .5 }), gris = M(0x9aa3b5, { roughness: .6 });
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  cuerpo.add(mesh(new THREE.CapsuleGeometry(.5, .7, 8, 16), bl, 0, .7, 0));
  cuerpo.add(mesh(new THREE.SphereGeometry(.58, 24, 18), bl, 0, 1.7, 0));
  const vis = mesh(new THREE.SphereGeometry(.42, 24, 18), M(0x1c2540, { metalness: .9, roughness: .08 }), 0, 1.72, .25); vis.scale.set(1, .85, .6); cuerpo.add(vis);
  cuerpo.add(mesh(new THREE.BoxGeometry(.75, .95, .35), gris, 0, .8, -.5));
  cuerpo.add(mesh(new THREE.SphereGeometry(.1, 10, 8), M(0xe0223a, { emissive: 0xaa1030, emissiveIntensity: .6 }), 0, .85, .5));
  [-1, 1].forEach(s => {
    const pierna = mesh(new THREE.CapsuleGeometry(.2, .55, 6, 10), bl, s * .27, -.2, 0); cuerpo.add(pierna);
    const brazo = mesh(new THREE.CapsuleGeometry(.15, .5, 6, 10), bl, s * .7, .9, .1); brazo.rotation.z = s * -.9; cuerpo.add(brazo);
  });
  const corazon = heartMesh(.42, rojoBrillo()); corazon.position.set(.9, 1.75, .3); g.add(corazon);
  const luna = mesh(new THREE.SphereGeometry(.32, 16, 12), M(0xd9dbe3, { roughness: 1 })); g.add(luna);
  const estr = [0, 1, 2, 3].map(i => { const s = starMesh(.16, .07, .05, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1 })); s.position.set(Math.cos(i * 1.6) * 2, 1 + (i % 2) * 1.4, Math.sin(i * 1.6) * 1.4); s.scale.setScalar(.001); g.add(s); return s; });
  g.position.y = -.4;
  return { g, update(t) {
    const k = easeBack(seg(t, 0, 1)); cuerpo.scale.setScalar(Math.max(.001, k));
    cuerpo.position.y = Math.sin(t * 1.3) * .18; cuerpo.rotation.z = Math.sin(t * .8) * .12; cuerpo.rotation.y = Math.sin(t * .5) * .5;
    pop(corazon, easeBack(seg(t, 1, 1.6)) * (1 + Math.sin(t * 5) * .07)); corazon.position.y = 1.75 + cuerpo.position.y; corazon.rotation.y = t * 1.8;
    luna.position.set(Math.cos(t * .9) * 2.1, 1.4 + Math.sin(t * .9) * .5, Math.sin(t * .9) * 1.4);
    estr.forEach((s, i) => { s.scale.setScalar(Math.max(.001, easeBack(seg(t, 1.2 + i * .2, 1.7 + i * .2)) * (1 + Math.sin(t * 3 + i) * .15))); s.rotation.y = t * 2; });
  } };
}

/* 28: Llave con corazon (la llave de mi corazon) */
function llave() {
  const g = new THREE.Group(), oro = GOLD();
  const k = new THREE.Group(); g.add(k);
  const cora = heartMesh(.7, rojoBrillo()); cora.position.y = 2.5; k.add(cora);
  k.add(mesh(new THREE.CylinderGeometry(.1, .1, 2.4, 14), oro, 0, .6, 0));
  k.add(mesh(new THREE.BoxGeometry(.5, .18, .14), oro, .3, -.35, 0));
  k.add(mesh(new THREE.BoxGeometry(.32, .18, .14), oro, .2, -.05, 0));
  const aro = mesh(new THREE.TorusGeometry(.2, .05, 8, 24), oro, 0, 1.8, 0); k.add(aro);
  const mini = [0, 1, 2].map(i => { const h = heartMesh(.2, M(0xff6ab0, { emissive: 0xc0306a, emissiveIntensity: .6, roughness: .3 })); h.scale.setScalar(.001); g.add(h); return h; });
  g.position.y = -.4;
  return { g, update(t) {
    const d = easeOut(seg(t, 0, 1)); k.position.y = (1 - d) * 4; k.rotation.y = t * 1.4 + (1 - d) * 5; k.rotation.z = Math.sin(t * 1.1) * .08;
    pop(cora, 1 + Math.sin(t * 5) * .06 * seg(t, 1, 1.4));
    mini.forEach((h, i) => { const u = ((t * .35 + i / 3) % 1), a = t * 1.2 + i * 2.1; h.position.set(Math.cos(a) * 1.3, .2 + u * 3, Math.sin(a) * 1.3); pop(h, easeBack(seg(t, 1.2, 1.8)) * Math.sin(u * Math.PI)); h.rotation.y = t * 2; });
  } };
}

/* 30: Reloj de fin de ano (marca las 12) */
function reloj() {
  const g = new THREE.Group(), oro = GOLD();
  const cara = mesh(new THREE.CylinderGeometry(1.5, 1.5, .3, 48), M(0xfff6e0, { roughness: .6 })); cara.rotation.x = Math.PI / 2; g.add(cara);
  const aro = mesh(new THREE.TorusGeometry(1.5, .13, 14, 56), oro); g.add(aro);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, m = mesh(new THREE.BoxGeometry(i % 3 ? .06 : .1, i % 3 ? .2 : .32, .05), M(0x2a2a33), Math.sin(a) * 1.2, Math.cos(a) * 1.2, .17);
    m.rotation.z = -a; g.add(m);
  }
  const min = new THREE.Group(); min.position.z = .22; g.add(min); min.add(mesh(new THREE.BoxGeometry(.08, 1.05, .04), M(0x2a2a33), 0, .5, 0));
  const hor = new THREE.Group(); hor.position.z = .2; g.add(hor); hor.add(mesh(new THREE.BoxGeometry(.12, .7, .04), M(0xc1121f), 0, .33, 0));
  g.add(mesh(new THREE.SphereGeometry(.11, 12, 10), oro, 0, 0, .26));
  const cora = heartMesh(.3, rojoBrillo()); cora.position.set(0, -.65, .22); cora.scale.setScalar(.001); g.add(cora);
  const lazo = mesh(new THREE.TorusKnotGeometry(.28, .08, 40, 8), M(0xc1121f), 0, 1.85, 0); lazo.scale.setScalar(.001); g.add(lazo);
  [-1, 1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(.1, .14, .5, 10), oro, s * .9, -1.7, 0)));
  g.position.y = 1.2;
  return { g, update(t) {
    const e = 1 - easeOut(seg(t, 0, 2.8)), giro = e * Math.PI * 14;
    min.rotation.z = -giro; hor.rotation.z = -giro / 12;
    pop(cora, easeBack(seg(t, 2.6, 3.1)) * (1 + Math.sin(t * 5) * .06)); pop(lazo, easeBack(seg(t, 2.8, 3.3)));
    g.rotation.y = Math.sin(t * .7) * .4; g.position.y = 1.2 + (1 - easeOut(seg(t, 0, .6))) * 3;
  } };
}

export const AMOR = { 8: atardecer, 15: rosa, 22: anillos, 26: astronauta, 28: llave, 30: reloj };