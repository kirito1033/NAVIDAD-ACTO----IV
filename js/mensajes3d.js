import * as THREE from 'three';
import { CONSTRUCTORES } from './objetos3d.js';
import './objetos3d_extra.js';
import { NUEVOS } from './objetos3d_nuevos.js';
import { AMOR } from './objetos3d_amor.js';
import { optimizar, disposeObject, conSemilla, buscarLlama, parpadeo, clamp01, PALETA } from './util3d.js';


Object.keys(NUEVOS).forEach(i => { CONSTRUCTORES[i] = NUEVOS[i]; });
Object.keys(AMOR).forEach(i => { CONSTRUCTORES[i] = AMOR[i]; });
const OCULTOS = new Set([]);


// 31 mensajes: [título, texto]. El objeto 3D número N corresponde al mensaje número N.
const MENSAJES = [
  ["El Regalo", "Te quedó muy bonito el detalle de aparecer en mi vida; no olvides que aquí tienes a alguien que te quiere mucho, que te adora, y nunca olvides que eres la mejor persona..."],
  ["La Campana", "Mientras yo exista, no habrá otro más loco, más enamorado, más obsesionado y orgulloso de ti que yo."],
  ["La Estrella", "Y cuando sientas que no eres la favorita de nadie, corre a mí porque tú eres mi favorita en todo."],
  ["La Carta", "Quizá nunca llegue a encontrar las palabras suficientes para explicarte todo lo que significas para mí, porque no se trata solamente de quererte, sino de todo lo que cambió dentro de mí desde que llegaste. Me gusta pensar que, entre millones de personas y miles de caminos diferentes, la vida hizo que nuestros caminos se cruzaran. Y aunque no sé qué nos espera más adelante, sí sé que hoy agradezco profundamente coincidir contigo, conocerte, quererte y poder guardar cada momento a tu lado como una pequeña parte de mi historia que jamás quisiera borrar."],
  ["El Árbol", "Si tuviera que hablar de mi parte favorita de este año, hablaría de cómo tú y yo nos convertimos en nosotros y de lo bonita que es mi vida desde que estás tú. Te amo."],
  ["El Muñeco", "Nunca tuve la necesidad de cuidar tanto de alguien. Llegaste tú y me aterra que llores, que estés triste, que no comas, que estés sola. En lo único que pienso es en cuidar a esa hermosa niña que vive dentro de ti."],
  ["Los Buñuelos", "La verdad es que tú siempre serás mi debilidad, siempre moriré de amor por ti."],
  ["La Vela", "No necesito una vida perfecta, solo quiero que sea contigo, abrazarte cada noche y seguir eligiéndote todos los días."],
  ["El Atardecer", "Eres mi cielo porque en las estrellas encuentro tus ojos, en las nubes tus labios y en los atardeceres tu belleza."],
  ["El Copo", "Quiero que conmigo encuentres esa tranquilidad que tantas veces te ha hecho falta. Que nunca tengas que fingir una sonrisa, que puedas contarme tus problemas y que sepas que, aunque no tenga todas las respuestas, siempre tendrás a alguien dispuesto a escucharte."],
  ["La Bola", "No sé qué nos tenga preparado el futuro, pero mientras la vida me permita compartir mis días contigo, quiero seguir eligiéndote, cuidando de ti y demostrándote que todavía existen personas que saben querer bonito."],
  ["El Gorro", "¿Para qué voy a mirar a otra, si la que me encanta es usted?"],
  ["El Reno", "Corrígeme cuando me equivoque, y también si no te estoy amando con el lenguaje que prefieres. Si algo te molesta, comunícate conmigo; quiero que ambos estemos en la misma página."],
  ["La Corona", "No quiero prometerte perfección, porque nadie la tiene, pero sí quiero prometerte amor sincero, lealtad y un corazón que siempre va a elegirte."],
  ["La Casita", "No te prometo una vida sin problemas, porque sería mentirte. Pero sí puedo prometerte que mis intenciones contigo son bonitas, que quiero apoyarte en tus momentos difíciles y que jamás quiero que te sientas sola cuando necesites de mí."],
  ["La Rosa", "Quiero ser ese beso que te haga sonreír, esa caricia que te haga temblar y ese recuerdo que al despertar quieras volver a disfrutar."],
  ["El Chocolate", "Y por si lo dudabas, mi parte favorita de verte nunca fue la intimidad; fue sentir tu olor, ver tus ojitos, acariciar tu cabello, abrazarte, darte besitos por la cara, escucharte hablarme suave, entrelazar nuestras manos, oírte reír y verte sonreír."],
  ["El Trineo", "Si hubiera sabido que tú llegarías a mi vida, hubiera llorado menos esa noche en que pensé que nadie me iba a querer bonito."],
  ["El Ángel", "Te admiro mucho porque te esfuerzas todos los días, eres una persona maravillosa y recuerda que yo siempre estaré para ti en todo momento."],
  ["El Pesebre", "En mis planes no está jugar contigo ni mucho menos lastimarte; yo solo quiero un amor bonito junto a ti."],
  ["Las Luces", "Me seguiré enamorando de ti todos los días, porque no puedo evitar sonreír cuando pienso en ti y porque al mirarte confirmo que eres todo lo que quiero en mi vida."],
  ["El Globo de Nieve", "Creo que el motivo por el cual me aferro tanto a ti es porque eres la única persona que ha entrado a mi corazón realmente, que ha sacado ese lado bonito de mí, y quiero que te quedes conmigo siempre."],
  ["Los Anillos", "Si tuviera cien vidas, en cada una te elegiría; y si solo tengo esta, entonces solo quiero que seas tú."],
  ["El Cometa", "Al principio pensé que solo íbamos a hablar un rato y a la semana me olvidarías, pero mírame ahora: me emociono con cada mensaje que me mandas; me haces tan feliz. Gracias, solo gracias, mi vida."],
  ["La Luna", "No soy dueño de tus pensamientos, pero me encantaría ser el motivo de tus mejores distracciones."],
  ["El Libro", "Eres la forma más bonita que ha tenido la vida de enseñarme que vale la pena arriesgarse a amar."],
  ["El Astronauta", "¿Qué loco, no? Que los astronautas tengan que ir a la Luna para ver el mundo y yo, con solo verte a los ojos, veo el universo."],
  ["El Corazón", "¿Cómo no quererte si mis ojitos volvieron a brillar y mi corazoncito volvió a sentirse feliz desde que tú llegaste a mi vida?"],
  ["La Llave", "Cuando te conocí no estaba buscando el amor; de hecho, estaba huyendo de él. Pero fuiste tan amable y tan dulce que sentí cómo mi corazón poco a poco empezaba a abrirse contigo."],
  ["Los Regalos", "¿Que si te amo? A veces me pongo a pensar si te doy toda la felicidad que te mereces."],
  ["El Reloj", "Estamos a poco de que se termine el año y lo único por lo que puedo darle gracias a la vida es haberme hecho coincidir contigo."]
];


const PANEL_Y = 12.8;
const easeBack = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };


function dibujarPanel(canvas, titulo, texto, progreso) {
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
  c.fillStyle = '#fff4dc';
  const words = texto.split(' ');
  const partir = sz => {
    c.font = 'italic ' + sz + 'px Georgia, serif';
    const out = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > W - 150 && line) { out.push(line); line = w; } else line = t; });
    out.push(line); return out;
  };
  const top = 125, bottom = H - 100;
  let size = 46, lines = partir(size);
  while (size > 20 && lines.length * size * 1.32 > bottom - top) { size -= 2; lines = partir(size); }
  const lh = size * 1.32;
  const y0 = top + Math.max(0, (bottom - top - lines.length * lh) / 2) + size * .85;
  lines.forEach((l, i) => c.fillText(l, W / 2, y0 + i * lh));
  c.fillStyle = '#ffd36b'; c.font = '700 26px "Trebuchet MS", sans-serif';
  c.fillText(progreso, W / 2, H - 64);
  c.fillStyle = '#9fb0d0'; c.font = '24px "Trebuchet MS", sans-serif';
  c.fillText('Toca el objeto para otro mensaje  ·  Toca aquí para volver', W / 2, H - 28);
}


export function crearMensajero({ scene, camera, groundY, pos }) {
  const gy = groundY(pos.x, pos.z);
  const root = new THREE.Group(); root.position.set(pos.x, gy, pos.z); scene.add(root);
  const S = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o));
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };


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


  const LLAMA_I = 7;
  const llama = new THREE.PointLight(PALETA.llama, 0, 9, 2); holder.add(llama);
  let llamaOn = false;


  const orb = new THREE.Group();
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(.8, 28, 22), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb300, emissiveIntensity: .6 })));
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), new THREE.MeshBasicMaterial({ color: 0xffd36b, wireframe: true, transparent: true, opacity: .35, fog: false }));
  orb.add(wire); orb.position.y = .6; holder.add(orb);


  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.875),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
  panel.position.y = PANEL_Y; panel.renderOrder = 10; panel.visible = false; root.add(panel);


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


  let cur = null, curT = 0, curIdx = -1, outT = -1, pend = -1, panelT = -1, panelHide = false, hov = false, bolsa = [], total = 0, vistos = 0;
  function siguienteIdx() {
    if (!bolsa.length) {
      bolsa = MENSAJES.map((_, i) => i).filter(i => !OCULTOS.has(i) && CONSTRUCTORES[i]).sort(() => Math.random() - .5);
      if (bolsa[0] === curIdx) bolsa.push(bolsa.shift());
      total = bolsa.length;
    }
    const idx = bolsa.shift();
    vistos = total - bolsa.length;
    return idx;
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
    const prog = vistos >= total
      ? vistos + ' de ' + total + '  ·  Completaste todos los mensajes'
      : 'Mensaje ' + vistos + ' de ' + total + '  ·  faltan ' + (total - vistos);
    dibujarPanel(cv, MENSAJES[i][0], MENSAJES[i][1], prog); tex.needsUpdate = true;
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
          panel.position.y = PANEL_Y + Math.sin(t * 1.3) * .15;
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