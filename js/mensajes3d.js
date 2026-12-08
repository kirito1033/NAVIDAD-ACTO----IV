import * as THREE from 'three';
import { CONSTRUCTORES } from './objetos3d.js';
import './objetos3d_extra.js'; // agrega los objetos 12 al 29
import { NUEVOS } from './objetos3d_nuevos.js';
import { optimizar, disposeObject, conSemilla, buscarLlama, parpadeo, clamp01, PALETA } from './util3d.js';

// Reemplazos: 6 = buñuelos (antes media), 19 = pesebre (antes mérdago)
Object.keys(NUEVOS).forEach(i => { CONSTRUCTORES[i] = NUEVOS[i]; });
// Objetos que se parecían mucho a otros (cascabeles ~ campana, farol ~ bola/vela): no entran en la rotación
const OCULTOS = new Set([22, 26]);

// 30 mensajes: [título, texto]. El objeto 3D número N corresponde al mensaje número N.
const MENSAJES = [
  ["El Regalo", "Que esta Navidad llene tu casa de luz, tu mesa de risas y tu corazón de paz."],
  ["La Campana", "Gracias por ser de esas personas que hacen que diciembre se sienta como un abrazo."],
  ["La Estrella", "Ojalá el nuevo año te traiga todo lo que le pediste en silencio a las estrellas."],
  ["La Carta", "La mejor decoración de la Navidad es la gente que quieres sentada a tu lado."],
  ["El Árbol", "Que no te falte salud, ni buena compañía, ni un motivo para sonreír cada día."],
  ["El Muñeco", "Si hoy el mundo se siente frío, recuerda que siempre hay una luz encendida para ti."],
  ["Los Buñuelos", "Que nunca falte la mesa llena, el buñuelo caliente y alguien con quien compartir la novena."],
  ["La Vela", "Que la ilusión de un niño te acompañe toda la noche y todo el año que viene."],
  ["El Bastón", "Brindo por lo vivido, por lo que viene y por quienes hacen que valga la pena."],
  ["El Copo", "Que el pesebre te recuerde lo esencial: humildad, familia y amor del bueno."],
  ["La Bola", "Te deseo una Navidad tranquila, con chocolate caliente y sin prisa por nada."],
  ["El Gorro", "Que esta noche el cielo te regale una estrella y la vida, muchas razones para agradecer."],
  ["El Reno", "Que nunca te falte alguien que te guíe de vuelta a casa cuando la noche se ponga larga."],
  ["La Corona", "Que tu puerta siempre esté abierta para quienes te quieren y cerrada para lo que te quita la paz."],
  ["La Casita", "Que tu hogar se llene de olor a canela, de abrazos largos y de historias que se cuentan dos veces."],
  ["La Galleta", "Que la vida te endulce el camino y que nunca pierdas las ganas de saludar con una sonrisa."],
  ["El Chocolate", "Hay momentos que saben a chocolate caliente: tranquilos, cálidos y compartidos. Te deseo muchos."],
  ["El Trineo", "Que este año te lleve a lugares nuevos y que siempre tengas con quién compartir el viaje."],
  ["El Ángel", "Que un ángel cuide tus pasos, ilumine tus decisiones y te regale calma cuando más la necesites."],
  ["El Pesebre", "Que esta noche encuentres lo esencial: un lugar donde descansar, gente que te quiera y una estrella que te guíe."],
  ["Las Luces", "Que cada luz encendida te recuerde todo lo bueno que ya tienes y lo mejor que viene."],
  ["El Globo de Nieve", "Guarda en tu memoria los momentos pequeños: son los que brillan más cuando los agitas."],
  ["Los Cascabeles", "Que tu casa suene a risas, a música y a gente querida llegando para quedarse un rato."],
  ["El Cometa", "Pide un deseo, que esta noche hasta las estrellas fugaces se detienen a escucharte."],
  ["La Luna", "Que la luna de diciembre te arrulle con paz y te prometa un año lleno de buenas noticias."],
  ["El Libro", "Que el próximo capítulo de tu historia sea el mejor y que te sorprenda para bien en cada página."],
  ["El Farol", "Que nunca se apague tu luz, y que cuando dudes, recuerdes que alguien camina contigo."],
  ["El Corazón", "Gracias por tu cariño. Ojalá esta Navidad te lo devuelva multiplicado."],
  ["El Acebo", "Que la alegría de esta época se te pegue como las hojas de acebo: firme, verde y brillante."],
  ["Los Regalos", "El mejor regalo es el tiempo compartido. Que este año te sobre de ese."]
];

const easeBack = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

function dibujarPanel(canvas, titulo, texto) {
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#16275a'); g.addColorStop(1, '#080e24');
  const r = 46; c.beginPath();
  c.moveTo(r, 6); c.lineTo(W - r, 6); c.quadraticCurveTo(W - 6, 6, W - 6, r); c.lineTo(W - 6, H - r);
  c.quadraticCurveTo(W - 6, H - 6, W - r, H - 6); c.lineTo(r, H - 6); c.quadraticCurveTo(6, H - 6, 6, H - r);
  c.lineTo(6, r); c.quadraticCurveTo(6, 6, r, 6); c.closePath();
  c.fillStyle = g; c.fill(); c.lineWidth = 6; c.strokeStyle = '#ffd36b'; c.stroke();
  c.textAlign = 'center'; c.fillStyle = '#ffd36b'; c.font = '700 30px "Trebuchet MS", sans-serif';
  c.fillText('✦  ' + titulo.toUpperCase() + '  ✦', W / 2, 78);
  c.fillStyle = '#fff4dc'; c.font = 'italic 46px Georgia, serif';
  const words = texto.split(' '), lines = []; let line = '';
  words.forEach(w => { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > W - 150 && line) { lines.push(line); line = w; } else line = t; });
  lines.push(line);
  const y0 = 150 + Math.max(0, 4 - lines.length) * 30;
  lines.forEach((l, i) => c.fillText(l, W / 2, y0 + i * 62));
  c.fillStyle = '#9fb0d0'; c.font = '24px "Trebuchet MS", sans-serif';
  c.fillText('Toca el objeto para otro mensaje  ·  Toca aquí para volver', W / 2, H - 34);
}

export function crearMensajero({ scene, camera, groundY, pos }) {
  const gy = groundY(pos.x, pos.z);
  const root = new THREE.Group(); root.position.set(pos.x, gy, pos.z); scene.add(root);
  const S = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o));
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };

  // Pedestal sobrio (sin brillo fuerte para que se vea bien el objeto)
  add(new THREE.CylinderGeometry(2.9, 3.4, 1.8, 28), S(0x6f7585), 0, .0, 0);
  add(new THREE.CylinderGeometry(2.2, 2.6, .6, 28), S(0x868c9c), 0, 1.2, 0);
  add(new THREE.CylinderGeometry(2.25, 2.25, .14, 28), S(0xf2f6ff, { roughness: .95 }), 0, 1.55, 0);
  const goldE = new THREE.MeshStandardMaterial({ color: 0xb8923a, emissive: 0x000000, emissiveIntensity: 0, metalness: .5, roughness: .5 });
  const ring1 = add(new THREE.TorusGeometry(2.62, .09, 10, 64), goldE, 0, .95, 0); ring1.rotation.x = Math.PI / 2;
  const ring2 = add(new THREE.TorusGeometry(1.7, .06, 10, 64), goldE, 0, 1.65, 0); ring2.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const rune = add(new THREE.BoxGeometry(.25, .08, .5), goldE, Math.cos(a) * 2.35, 1.0, Math.sin(a) * 2.35); rune.rotation.y = -a;
  }
  const luz = new THREE.PointLight(0xffe2b8, 26, 30, 2); luz.position.set(0, 5, 4); root.add(luz);

  const HOLD_Y = 3.6, ESC = 1.4;
  const holder = new THREE.Group(); holder.position.y = HOLD_Y; holder.scale.setScalar(ESC); root.add(holder);

  // Una sola luz de llama reutilizable (intensidad 0 cuando no hay llama): no cambia la cantidad de luces de la escena
  const LLAMA_I = 7;
  const llama = new THREE.PointLight(PALETA.llama, 0, 9, 2); holder.add(llama);
  let llamaOn = false;

  const orb = new THREE.Group();
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(.8, 28, 22), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb300, emissiveIntensity: .6 })));
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), new THREE.MeshBasicMaterial({ color: 0xffd36b, wireframe: true, transparent: true, opacity: .35, fog: false }));
  orb.add(wire); orb.position.y = .6; holder.add(orb);

  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
  panel.position.y = 12.2; panel.renderOrder = 10; panel.visible = false; root.add(panel);

  const hit = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = 4.4; root.add(hit);

  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dx = dot.getContext('2d'), gr = dx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  dx.fillStyle = gr; dx.fillRect(0, 0, 32, 32);
  const dotTex = new THREE.CanvasTexture(dot);
  const NB = 70, bp = new Float32Array(NB * 3), bv = new Float32Array(NB * 3);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const bm = new THREE.PointsMaterial({ size: .45, map: dotTex, color: 0xffe9b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const burstPts = new THREE.Points(bg, bm); burstPts.frustumCulled = false; root.add(burstPts);
  let bLife = 0;
  function burst() {
    for (let i = 0; i < NB; i++) {
      const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), s = 3 + Math.random() * 6;
      bp[i * 3] = 0; bp[i * 3 + 1] = HOLD_Y + 1.5; bp[i * 3 + 2] = 0;
      bv[i * 3] = Math.sin(b) * Math.cos(a) * s; bv[i * 3 + 1] = Math.cos(b) * s + 2; bv[i * 3 + 2] = Math.sin(b) * Math.sin(a) * s;
    }
    bLife = 1; bm.opacity = .8;
  }

  let cur = null, curT = 0, curIdx = -1, outT = -1, pend = -1, panelT = -1, panelHide = false, hov = false, bolsa = [];
  function siguienteIdx() {
    if (!bolsa.length) {
      bolsa = MENSAJES.map((_, i) => i).filter(i => !OCULTOS.has(i)).sort(() => Math.random() - .5);
      if (bolsa[0] === curIdx) bolsa.push(bolsa.shift());
    }
    return bolsa.shift();
  }
  function limpiar() {
    if (cur) {
      holder.add(llama); llama.position.set(0, 0, 0); llama.intensity = 0; llamaOn = false;
      holder.remove(cur.g); disposeObject(cur.g); cur = null;
    }
    orb.visible = false;
  }
  function crear(i) {
    limpiar();
    const b = conSemilla(1000 + i, () => CONSTRUCTORES[i]());
    const luces = []; b.g.traverse(o => { if (o.isLight) luces.push(o); });
    luces.forEach(l => l.parent.remove(l));
    optimizar(b.g);
    b.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    holder.add(b.g); cur = b; curT = 0; curIdx = i;
    b.update(0);
    const fl = buscarLlama(b.g);
    if (fl) { fl.add(llama); llama.position.set(0, 0, .35); llamaOn = true; }
    dibujarPanel(cv, MENSAJES[i][0], MENSAJES[i][1]); tex.needsUpdate = true;
    burst(); panelT = -.9; panelHide = false; panel.visible = true;
  }
  function siguiente() {
    if (outT >= 0) return;
    pend = siguienteIdx(); outT = 0; panelHide = true;
  }
  function tocado(ray) {
    if (!root.visible) return null;
    const targets = [hit]; if (panel.visible && panel.material.opacity > .4) targets.unshift(panel);
    const h = ray.intersectObjects(targets, false)[0];
    if (!h) return null;
    return h.object === panel ? 'panel' : 'objeto';
  }

  return {
    tocado, siguiente,
    hover(b) { hov = b; },
    setModo(m) { root.visible = (m === 'scene'); },
    vista() {
      const d = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();
      return {
        pos: new THREE.Vector3(root.position.x + d.x * 19, root.position.y + 8.5, root.position.z + d.z * 19),
        tar: new THREE.Vector3(root.position.x, root.position.y + 7.5, root.position.z)
      };
    },
    update(dt, t) {
      if (!root.visible) return;
      ring1.rotation.z += dt * .4; ring2.rotation.z -= dt * .6;
      goldE.emissive.setHex(hov ? 0x7a5a10 : 0x000000); goldE.emissiveIntensity = hov ? .5 : 0;
      if (orb.visible) { orb.rotation.y += dt; wire.rotation.x += dt * .7; orb.position.y = .6 + Math.sin(t * 1.6) * .2; orb.scale.setScalar(1 + Math.sin(t * 3) * .05); }
      if (outT >= 0) {
        outT += dt;
        const k = clamp01(outT / .5);
        holder.scale.setScalar(Math.max(.001, ESC * (1 - k * k))); holder.rotation.y = k * 6;
        if (llamaOn) llama.intensity *= (1 - k);
        if (k >= 1) { holder.rotation.y = 0; holder.scale.setScalar(ESC); crear(pend); outT = -1; }
      } else if (cur) {
        curT += dt; cur.update(curT, dt);
        if (llamaOn) llama.intensity = LLAMA_I * parpadeo(curT) * clamp01((curT - .8) / .8);
      }
      if (panel.visible) {
        panel.lookAt(camera.position);
        if (panelHide) { panel.material.opacity = Math.max(0, panel.material.opacity - dt * 3); if (panel.material.opacity <= 0) panel.visible = false; }
        else {
          panelT += dt;
          panel.material.opacity = clamp01(panelT / .6);
          panel.scale.setScalar(panelT < 0 ? .01 : Math.max(.01, easeBack(clamp01(panelT / .7))));
          panel.position.y = 12.2 + Math.sin(t * 1.3) * .15;
        }
      }
      if (bLife > 0) {
        bLife -= dt * .6; bm.opacity = Math.max(0, bLife * .8);
        for (let i = 0; i < NB; i++) { bv[i * 3 + 1] -= 5 * dt; bp[i * 3] += bv[i * 3] * dt; bp[i * 3 + 1] += bv[i * 3 + 1] * dt; bp[i * 3 + 2] += bv[i * 3 + 2] * dt; }
        bg.attributes.position.needsUpdate = true;
      }
    }
  };
}
