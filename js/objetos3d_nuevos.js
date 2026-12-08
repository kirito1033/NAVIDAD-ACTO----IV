import * as THREE from 'three';
import { M, PALETA, mesh, starMesh, easeOut, easeBack, bounce, seg, sc } from './util3d.js';

/* 6: Buñuelos con azúcar y vapor (reemplaza a la media) */
function bunuelos() {
  const g = new THREE.Group();
  const plato = M(0xf4f4f8, { roughness: .3 }), d1 = M(0xd9922e, { roughness: .75 }), d2 = M(0xc47f1f, { roughness: .8 }), az = M(0xffffff, { roughness: .95 });
  const base = new THREE.Group(); g.add(base);
  base.add(mesh(new THREE.CylinderGeometry(1.7, 1.3, .2, 40), plato, 0, .1, 0));
  const aro = mesh(new THREE.TorusGeometry(1.7, .07, 10, 40), plato, 0, .2, 0); aro.rotation.x = Math.PI / 2; base.add(aro);
  const geoB = new THREE.SphereGeometry(.5, 24, 18), geoA = new THREE.SphereGeometry(.05, 6, 5);
  const POS = [[.8, .68, 0], [-.8, .68, 0], [0, .68, .8], [0, .68, -.8], [0, 1.2, 0]];
  const bs = POS.map(([x, y, z], i) => {
    const b = mesh(geoB, i % 2 ? d1 : d2, x, y, z); b.scale.set(.001, .001, .001); base.add(b);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + i, h = .25 + (k % 3) * .17, r = Math.sqrt(1 - h * h) * .5;
      b.add(mesh(geoA, az, Math.cos(a) * r, h * .5, Math.sin(a) * r));
    }
    return b;
  });
  const geoS = new THREE.SphereGeometry(.18, 8, 6), steam = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(geoS, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    g.add(s); steam.push(s);
  }
  g.position.y = -1.2;
  return { g, update(t) {
    base.position.y = (1 - bounce(seg(t, 0, .9))) * 4; base.rotation.y = t * .45;
    bs.forEach((b, i) => { const p = Math.max(.001, easeBack(seg(t, .7 + i * .14, 1.1 + i * .14))); b.scale.set(p, p * .92, p); });
    const on = seg(t, 1.4, 2);
    steam.forEach((s, i) => { const u = (t * .45 + i / 5) % 1; s.position.set(Math.sin(u * 7 + i) * .45, 1.9 + u * 2, Math.cos(u * 5 + i) * .35); s.material.opacity = (1 - u) * .4 * on; sc(s, .5 + u * 1.2); });
  } };
}

/* 19: Pesebre con María, José, el Niño, estrella y vela (reemplaza al mérdago) */
function pesebre() {
  const g = new THREE.Group();
  const madera = M(PALETA.madera, { roughness: .85 }), oscura = M(0x4a2f18, { roughness: .9 }), paja = M(0xc9a24a, { roughness: .95 }), piel = M(0xf0b79b, { roughness: .7 });
  const plat = new THREE.Group(); g.add(plat);
  plat.add(mesh(new THREE.BoxGeometry(3.6, .2, 3.2), madera, 0, .1, 0));
  plat.add(mesh(new THREE.BoxGeometry(3.2, .08, 2.8), M(0xb89a52, { roughness: .95 }), 0, .24, 0));
  plat.add(mesh(new THREE.BoxGeometry(2.4, 2.6, .12), oscura, 0, 1.55, -1.4));
  const geoP = new THREE.CylinderGeometry(.09, .09, 2.8, 8), posts = [];
  [[-1.05, -1.35], [1.05, -1.35], [-1.05, 1.35], [1.05, 1.35]].forEach(([x, z]) => { const p = mesh(geoP, madera, x, .2, z); p.scale.y = .001; g.add(p); posts.push(p); });
  const roof = new THREE.Group(); g.add(roof);
  const geoR = new THREE.BoxGeometry(2.6, .12, 3.6), techo = M(0xb08a3a, { roughness: .95 });
  [-1, 1].forEach(s => { const r = mesh(geoR, techo, s * .555, 3.34, 0); r.rotation.z = -s * .55; roof.add(r); });
  const figura = (c1, c2, alto, x, z, ry, baston) => {
    const f = new THREE.Group(); f.position.set(x, .28, z); f.rotation.y = ry;
    f.add(mesh(new THREE.CylinderGeometry(.14, .42, alto, 20), M(c1, { roughness: .85 }), 0, alto / 2, 0));
    f.add(mesh(new THREE.SphereGeometry(.2, 18, 14), piel, 0, alto + .16, 0));
    f.add(mesh(new THREE.SphereGeometry(.235, 18, 12, 0, Math.PI * 2, 0, 1.7), M(c2, { roughness: .85 }), 0, alto + .18, -.01));
    if (baston) f.add(mesh(new THREE.CylinderGeometry(.025, .025, 1.5, 6), madera, .38, .75, .1));
    sc(f, .001); g.add(f); return f;
  };
  const figs = [figura(0x2f7de1, 0xf4f4f8, 1.25, -.8, .25, .4, false), figura(0x8a5a2e, 0x5a3a1a, 1.35, .8, .25, -.4, true)];
  const nino = new THREE.Group(); nino.position.set(0, 0, .35); sc(nino, .001); g.add(nino);
  nino.add(mesh(new THREE.BoxGeometry(1.1, .38, .65), madera, 0, .47, 0));
  nino.add(mesh(new THREE.BoxGeometry(.96, .1, .52), paja, 0, .7, 0));
  const cuerpo = mesh(new THREE.CapsuleGeometry(.13, .3, 6, 10), M(PALETA.crema, { roughness: .9 }), 0, .83, -.05); cuerpo.rotation.x = Math.PI / 2; nino.add(cuerpo);
  nino.add(mesh(new THREE.SphereGeometry(.14, 14, 12), piel, 0, .84, .2));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, .85, .35); g.add(glow);
  const vela = new THREE.Group(); vela.position.set(1.35, .28, 1.0); g.add(vela);
  vela.add(mesh(new THREE.CylinderGeometry(.06, .07, .4, 12), M(PALETA.crema, { roughness: .6 }), 0, .2, 0));
  const llama = mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: PALETA.llama }), 0, .5, 0); llama.scale.set(.001, .001, .001); vela.add(llama);
  const estrella = starMesh(.42, .18, .12, M(0xfff06a, { emissive: 0xffc23b, emissiveIntensity: 1.2, metalness: .5, roughness: .3 }));
  estrella.position.set(0, 4.6, 0); sc(estrella, .001); g.add(estrella);
  g.scale.setScalar(.85); g.position.y = -1.3;
  return { g, update(t) {
    const s0 = Math.max(.001, easeOut(seg(t, 0, .5))); plat.scale.set(s0, 1, s0);
    posts.forEach((p, i) => { const s = Math.max(.001, easeOut(seg(t, .35 + i * .08, .8 + i * .08))); p.scale.y = s; p.position.y = .2 + 1.4 * s; });
    roof.position.y = (1 - bounce(seg(t, .9, 1.6))) * 4; roof.visible = t > .9;
    figs.forEach((f, i) => sc(f, easeBack(seg(t, 1.5 + i * .25, 2 + i * .25))));
    sc(nino, easeBack(seg(t, 1.3, 1.8)));
    glow.material.opacity = seg(t, 2.3, 3) * (.22 + Math.sin(t * 3) * .05);
    const f = Math.max(.001, easeBack(seg(t, 2, 2.5))), fl = 1 + Math.sin(t * 17) * .08 + Math.sin(t * 29) * .06;
    llama.scale.set(.7 * f * fl, 1.5 * f * fl, .7 * f * fl);
    estrella.position.y = 4.6 + (1 - easeOut(seg(t, 2.2, 3.1))) * 3;
    sc(estrella, easeBack(seg(t, 2.2, 2.8)) * (1 + Math.sin(t * 4) * .08)); estrella.rotation.y = t * 1.8;
    g.rotation.y = Math.sin(t * .6) * .5;
  } };
}

export const NUEVOS = { 6: bunuelos, 19: pesebre };
