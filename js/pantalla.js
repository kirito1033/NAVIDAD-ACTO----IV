import * as THREE from 'three';


// Los videos se cargan SOLO desde la carpeta videos/ del proyecto.
// Los nombres de archivo se listan en videos/videos.json (ver videos/LEEME.txt).
// No existe subida de archivos ni enlaces externos.
const CARPETA = 'videos/';
const MANIFIESTO = CARPETA + 'videos.json';
const EXT = ['.mp4', '.webm', '.ogg', '.mov', '.m4v'];
function nombreValido(n) {
  if (typeof n !== 'string' || !n || n.length > 120) return false;
  if (n.indexOf('/') >= 0 || n.indexOf(String.fromCharCode(92)) >= 0 || n.indexOf('..') >= 0 || n.indexOf(':') >= 0 || n.indexOf('?') >= 0 || n.indexOf('#') >= 0) return false;
  const l = n.toLowerCase();
  return EXT.some(e => l.endsWith(e));
}


const clamp01 = x => Math.max(0, Math.min(1, x));
const mm = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7 }, o));
const bright = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });


export function crearPantalla({ scene, camera, groundY, pos, mirar }) {
  const W = 20, H = 11.25, SY = 5, CY = SY + H / 2;
  const dir = new THREE.Vector3(mirar.x - pos.x, 0, mirar.z - pos.z).normalize();
  const yaw = Math.atan2(dir.x, dir.z), cs = Math.cos(yaw), sn = Math.sin(yaw);
  const toWorld = (dx, dz) => ({ x: pos.x + dx * cs + dz * sn, z: pos.z - dx * sn + dz * cs });


  let minY = 1e9, maxY = -1e9;
  [-16, 0, 16].forEach(dx => [-4, 4, 10, 18].forEach(dz => { const w = toWorld(dx, dz), y = groundY(w.x, w.z); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }));
  const root = new THREE.Group(); root.position.set(pos.x, maxY, pos.z); root.rotation.y = yaw; scene.add(root);
  const yb = (minY - maxY) - 2.5;
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const concrete = mm(0x6b6f7a, { roughness: .95 }), steel = mm(0x2a2d36, { metalness: .6, roughness: .45 }), snow = mm(0xf2f6ff, { roughness: .95 });
  const colum = (x, z, w, d, top, mat) => box(w, top - yb, d, mat, x, yb + (top - yb) / 2, z);


  // Base y gradas
  colum(0, 0, 36, 7, .2, concrete); box(36, .12, 7, snow, 0, .25, 0);
  const seatCols = [mm(0xc1121f, { roughness: .5 }), mm(0x1f7a3a, { roughness: .5 })];
  for (let i = 0; i < 3; i++) {
    const z = 8 + i * 2.8, top = .2 + (i + 1) * .9;
    colum(0, z, 30, 2.8, top, concrete); box(30, .1, 2.8, snow, 0, top + .05, z);
    for (let k = 0; k < 16; k++) box(1.5, .9, .9, seatCols[(k + i) % 2], -14.1 + k * 1.88, top + .55, z + .3);
  }


  // Columnas, travesaños y refuerzos
  [-1, 1].forEach(s => {
    box(1.9, 23, 1.9, steel, s * 11.8, 11.5, -.6);
    box(2.6, .7, 2.6, steel, s * 11.8, .55, -.6);
    for (let k = 0; k < 3; k++) { const d = box(.3, 7.2, .3, steel, s * 13.2, 3.5 + k * 6.5, -.6); d.rotation.z = s * .9 * (k % 2 ? 1 : -1); }
  });
  [3.6, 17.8].forEach(y => box(25, .7, 1.2, steel, 0, y, -1.6));
  for (let i = 0; i < 6; i++) { const d = box(.25, 8.5, .25, steel, -10 + i * 4, 10.7, -1.7); d.rotation.z = (i % 2 ? .75 : -.75); }


  // Caja de la pantalla, pantalla y marco
  box(W + 1.6, H + 1.6, 1.2, steel, 0, CY, -.7);
  box(W + 2.2, .35, 1.6, snow, 0, SY + H + .95, -.7);
  const screenMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  const screen = add(new THREE.PlaneGeometry(W, H), screenMat, 0, CY, -.09);
  const hit = box(W + 1.6, H + 1.6, 1.4, steel, 0, CY, -.7); hit.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });


  // Controles sobre la pantalla: flechas, play/pausa, titulo y barra de progreso
  const oc = document.createElement('canvas'); oc.width = 1024; oc.height = 576;
  const ox = oc.getContext('2d'), oTex = new THREE.CanvasTexture(oc); oTex.colorSpace = THREE.SRGBColorSpace;
  const oMat = new THREE.MeshBasicMaterial({ map: oTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
  const overlay = add(new THREE.PlaneGeometry(W, H), oMat, 0, CY, -.06);
  overlay.renderOrder = 5; overlay.visible = false; overlay.raycast = () => { };
  let ctrl = 0, toqueT = -100, lastT = 0, uvX = null, uvY = null;

  function dibujarOverlay() {
    ox.clearRect(0, 0, 1024, 576);
    const total = lista.length;
    const circ = (x, r) => { ox.fillStyle = 'rgba(8,12,30,.62)'; ox.beginPath(); ox.arc(x, 288, r, 0, 7); ox.fill(); ox.lineWidth = 4; ox.strokeStyle = 'rgba(255,211,107,.9)'; ox.stroke(); };
    circ(100, 62); circ(924, 62); circ(512, 74);
    ox.strokeStyle = '#ffe9b0'; ox.lineWidth = 14; ox.lineCap = 'round'; ox.lineJoin = 'round';
    ox.beginPath(); ox.moveTo(112, 254); ox.lineTo(84, 288); ox.lineTo(112, 322); ox.stroke();
    ox.beginPath(); ox.moveTo(912, 254); ox.lineTo(940, 288); ox.lineTo(912, 322); ox.stroke();
    ox.fillStyle = '#ffe9b0';
    if (usandoVideo && !video.paused) { ox.fillRect(484, 252, 18, 72); ox.fillRect(522, 252, 18, 72); }
    else { ox.beginPath(); ox.moveTo(494, 246); ox.lineTo(494, 330); ox.lineTo(550, 288); ox.closePath(); ox.fill(); }
    const g = ox.createLinearGradient(0, 470, 0, 576); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)');
    ox.fillStyle = g; ox.fillRect(0, 470, 1024, 106);
    ox.textBaseline = 'middle'; ox.textAlign = 'left'; ox.fillStyle = '#fff'; ox.font = '700 30px Trebuchet MS, sans-serif';
    const nombre = (usandoVideo && lista[idx]) ? lista[idx].nombre : (total ? 'Toca el centro para empezar' : 'Sin videos');
    ox.fillText(nombre.length > 46 ? nombre.slice(0, 45) + '…' : nombre, 36, 520);
    ox.textAlign = 'right'; ox.fillStyle = '#ffd36b';
    if (total) ox.fillText((Math.max(idx, 0) + 1) + ' / ' + total, 988, 520);
    ox.fillStyle = 'rgba(255,255,255,.25)'; ox.fillRect(36, 550, 952, 8);
    if (usandoVideo && video.duration) { ox.fillStyle = '#ffd36b'; ox.fillRect(36, 550, 952 * (video.currentTime / video.duration), 8); }
    oTex.needsUpdate = true;
  }


  // Marquesina superior (letrero LED con texto que se desplaza)
  box(W + 1.6, 2.8, 1.0, steel, 0, 19.2, -.6);
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 128;
  const bx = bc.getContext('2d'), bTex = new THREE.CanvasTexture(bc); bTex.colorSpace = THREE.SRGBColorSpace;
  const banner = add(new THREE.PlaneGeometry(W, 2.3), new THREE.MeshBasicMaterial({ map: bTex, toneMapped: false, fog: false }), 0, 19.2, -.08);
  const TXT = 'FELIZ NAVIDAD   PAZ, AMOR Y ALEGRÍA   FELICES FIESTAS   NOCHE DE LUCES Y NIEVE   ';
  function dibujarBanner(t) {
    bx.fillStyle = '#05060c'; bx.fillRect(0, 0, 1024, 128);
    bx.font = '700 84px Trebuchet MS, sans-serif'; bx.textBaseline = 'middle';
    const w = bx.measureText(TXT).width, off = (t * 140) % w;
    const g = bx.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#ff4a4a'); g.addColorStop(.5, '#ffd36b'); g.addColorStop(1, '#6bff9a');
    bx.fillStyle = g;
    for (let k = -1; k < 3; k++) bx.fillText(TXT, k * w - off, 68);
    bx.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 128; y += 6) bx.fillRect(0, y, 1024, 2);
    bTex.needsUpdate = true;
  }


  // Luces LED alrededor de la pantalla
  const NL = 76, bulbG = new THREE.SphereGeometry(.2, 8, 6);
  const leds = new THREE.InstancedMesh(bulbG, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NL); leds.frustumCulled = false; root.add(leds);
  const bw = W + 1.0, bh = H + 1.0, per = 2 * (bw + bh), d0 = new THREE.Object3D();
  for (let i = 0; i < NL; i++) {
    let s = i / NL * per, x, y;
    if (s < bw) { x = -bw / 2 + s; y = bh / 2; } else if ((s -= bw) < bh) { x = bw / 2; y = bh / 2 - s; }
    else if ((s -= bh) < bw) { x = bw / 2 - s; y = -bh / 2; } else { s -= bw; x = -bw / 2; y = -bh / 2 + s; }
    d0.position.set(x, CY + y, .08); d0.updateMatrix(); leds.setMatrixAt(i, d0.matrix);
  }
  const ledCols = [new THREE.Color(2.2, .3, .3), new THREE.Color(2.2, 1.7, .4), new THREE.Color(.4, 2, .6), new THREE.Color(2, 2, 2)], tmpC = new THREE.Color();


  // Reflectores de estadio
  const lampMat = bright(1.9, 1.75, 1.45);
  [-1, 1].forEach(s => {
    const bar = new THREE.Group(); bar.position.set(s * 11.8, 24.2, .2); bar.rotation.x = .38; root.add(bar);
    box(8, 4.2, .6, steel, 0, 0, 0, bar);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) add(new THREE.SphereGeometry(.42, 10, 8), lampMat, -3.2 + c * 1.6, 1.3 - r * 1.3, .4, bar);
  });


  // Guirnaldas, moños y decoración navideña
  function guirnalda(y, sag, z) {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(-W / 2 - .6 + u * (W + 1.2), y - Math.sin(u * Math.PI) * sag, z)); }
    const cv = new THREE.CatmullRomCurve3(pts);
    add(new THREE.TubeGeometry(cv, 80, .28, 8), mm(0x1f7a3a, { roughness: .8 }), 0, 0, 0);
    for (let i = 0; i < 22; i++) { const p = cv.getPointAt((i + .5) / 22); add(new THREE.SphereGeometry(.28, 10, 8), mm([0xc1121f, 0xffc84a, 0x2f7de1][i % 3], { metalness: .4, roughness: .25 }), p.x, p.y - .15, p.z + .15); }
  }
  guirnalda(SY + H + .5, 1.6, .2); guirnalda(SY - .5, 1.2, .2);
  const redM = mm(0xc1121f, { roughness: .4 }), goldM = mm(0xffc84a, { metalness: .9, roughness: .25 });
  function moño(x, y, k) {
    const g = new THREE.Group(); g.position.set(x, y, .6); g.scale.setScalar(k); root.add(g);
    [-1, 1].forEach(s => { const l = add(new THREE.TorusGeometry(.9, .28, 10, 24), redM, s * .95, 0, 0, g); l.scale.set(1, 1.25, .6); l.rotation.z = s * -.9; });
    add(new THREE.SphereGeometry(.45, 14, 12), goldM, 0, 0, 0, g);
    [-1, 1].forEach(s => { const t = box(.5, 1.8, .15, redM, s * .35, -1.2, 0, g); t.rotation.z = s * .22; });
  }
  moño(-W / 2 - .8, SY + H + .8, 1.6); moño(W / 2 + .8, SY + H + .8, 1.6); moño(-W / 2 - .8, SY - .2, 1.3); moño(W / 2 + .8, SY - .2, 1.3);
  moño(0, 21.3, 1.4);


  // Árboles decorados a los lados
  [-1, 1].forEach(s => {
    const g = new THREE.Group(); g.position.set(s * 17.5, 0, 2.5); root.add(g);
    add(new THREE.CylinderGeometry(.3, .4, 1.2, 8), mm(0x4a3220), 0, .6, 0, g);
    [[2.6, 3.2, 1.0], [2.1, 3.0, 3.0], [1.6, 2.8, 4.9]].forEach(([r, h, y]) => { const geo = new THREE.ConeGeometry(r, h, 18); add(geo, mm(0x1f6a30, { roughness: .8 }), 0, y + h / 2, 0, g); });
    const cols = [0xc1121f, 0xffc23b, 0x2f7de1, 0xff6ab0, 0xffffff];
    for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 1.6 + i * .27, r = Math.max(.3, 2.3 - (y - 1) * .4); add(new THREE.SphereGeometry(.2, 10, 8), mm(cols[i % 5], { metalness: .5, roughness: .2 }), Math.cos(a) * r, y, Math.sin(a) * r, g); }
    const st = add(new THREE.OctahedronGeometry(.45), bright(2, 1.6, .4), 0, 7.9, 0, g); st.scale.y = 1.4;
    add(new THREE.CylinderGeometry(.2, .2, .2, 8), mm(0x4a3220), 0, 0, 0, g);
  });
  // Bastones gigantes
  const cc = document.createElement('canvas'); cc.width = 64; cc.height = 256;
  const cx = cc.getContext('2d'); cx.fillStyle = '#f8f8f8'; cx.fillRect(0, 0, 64, 256); cx.fillStyle = '#c1121f';
  for (let i = -64; i < 320; i += 48) { cx.beginPath(); cx.moveTo(0, i); cx.lineTo(64, i + 30); cx.lineTo(64, i + 54); cx.lineTo(0, i + 24); cx.fill(); }
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1, 6);
  [-1, 1].forEach(s => {
    const cp = new THREE.CurvePath();
    cp.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 6, 0)));
    cp.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 6, 0), new THREE.Vector3(0, 8.4, 0), new THREE.Vector3(s * -3, 8.4, 0), new THREE.Vector3(s * -3, 6, 0)));
    add(new THREE.TubeGeometry(cp, 60, .45, 12), new THREE.MeshStandardMaterial({ map: ct, roughness: .25 }), s * 14.6, 0, 3.5);
  });


  // Contenido de la pantalla: animación navideña por defecto, o video de la carpeta
  const dc = document.createElement('canvas'); dc.width = 640; dc.height = 360;
  const dx = dc.getContext('2d'), dTex = new THREE.CanvasTexture(dc); dTex.colorSpace = THREE.SRGBColorSpace;
  const flakes = Array.from({ length: 70 }, () => [Math.random() * 640, Math.random() * 360, 1 + Math.random() * 3, 20 + Math.random() * 50]);
  function dibujarDefecto(t) {
    const g = dx.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#0a1a44'); g.addColorStop(1, '#2a0b24');
    dx.fillStyle = g; dx.fillRect(0, 0, 640, 360);
    flakes.forEach(f => { f[1] = (f[1] + f[3] / 30) % 360; dx.fillStyle = 'rgba(255,255,255,.85)'; dx.beginPath(); dx.arc(f[0] + Math.sin(t + f[3]) * 6, f[1], f[2], 0, 7); dx.fill(); });
    dx.textAlign = 'center'; dx.shadowColor = '#ffb300'; dx.shadowBlur = 24; dx.fillStyle = '#ffe9b0';
    dx.font = '700 70px Georgia, serif'; dx.fillText('Feliz Navidad', 320, 170);
    dx.shadowBlur = 0;
    dx.fillStyle = '#9fb0d0'; dx.font = '19px Trebuchet MS, sans-serif';
    dx.fillText('Toca el centro para reproducir · los lados cambian de video', 320, 290);
    dTex.needsUpdate = true;
  }
  screenMat.map = dTex;


  // Reproductor
  const video = document.createElement('video');
  video.playsInline = true; video.crossOrigin = 'anonymous'; video.preload = 'auto'; video.volume = .8;
  const vTex = new THREE.VideoTexture(video); vTex.colorSpace = THREE.SRGBColorSpace;
  const lista = []; let idx = -1, usandoVideo = false, visible = false, frame = 0;


  // Panel HTML de control
  const st = document.createElement('style');
  st.textContent = '#vidPanel{position:fixed;right:12px;bottom:12px;z-index:70;width:min(330px,calc(100vw - 24px));max-height:70dvh;overflow:auto;padding:14px;border:1px solid rgba(255,255,255,.35);border-radius:14px;background:rgba(10,16,40,.92);color:#fff;font:13px Segoe UI,system-ui,sans-serif;backdrop-filter:blur(8px);user-select:none}' +
    '#vidPanel[hidden]{display:none}#vidPanel button{padding:6px 11px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(255,255,255,.1);color:#fff;font:inherit;cursor:pointer}#vidPanel button:hover{background:rgba(255,255,255,.25)}' +
    '.vp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:15px}.vp-fila{display:flex;gap:6px;align-items:center;margin-bottom:8px}.vp-fila input[type=range]{flex:1;min-width:0}' +
    '#vpLista{list-style:none;margin:8px 0 0;padding:0;max-height:140px;overflow:auto}#vpLista li{padding:6px 8px;border-radius:8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vpLista li:hover{background:rgba(255,255,255,.12)}#vpLista li.on{background:#b3121b}' +
    '#vpEstado{margin:8px 0 0;color:#9fb0d0;font-size:12px;line-height:1.4}';
  document.head.appendChild(st);
  const panel = document.createElement('div'); panel.id = 'vidPanel'; panel.hidden = true;
  panel.innerHTML =
    `<div class='vp-head'><b>Pantalla gigante</b><button id='vpCerrar' type='button'>Cerrar</button></div>` +
    `<div class='vp-fila'><button id='vpPrev' type='button'>Anterior</button><button id='vpPlay' type='button'>Reproducir</button><button id='vpNext' type='button'>Siguiente</button></div>` +
    `<div class='vp-fila'><input id='vpVol' type='range' min='0' max='1' step='.05' value='.8'><button id='vpMute' type='button'>Silenciar</button></div>` +
    `<div class='vp-fila'><input id='vpSeek' type='range' min='0' max='1000' value='0'></div>` +
    `<ul id='vpLista'></ul><p id='vpEstado'></p>`;
  document.body.appendChild(panel);
  const $ = id => document.getElementById(id);
  const estado = t => { $('vpEstado').textContent = t; };
  const estadoInicial = () => estado(lista.length ? 'Videos de la carpeta videos. Elige uno de la lista.' : 'No hay videos. Copia tus archivos .mp4 o .webm a la carpeta videos del proyecto y escribe sus nombres en videos/videos.json.');


  function render() {
    $('vpLista').innerHTML = '';
    lista.forEach((v, i) => { const li = document.createElement('li'); li.textContent = (i + 1) + '. ' + v.nombre; if (i === idx) li.className = 'on'; li.onclick = () => reproducir(i); $('vpLista').appendChild(li); });
    $('vpPlay').textContent = (usandoVideo && !video.paused) ? 'Pausa' : 'Reproducir';
  }
  function reproducir(i) {
    if (!lista[i] || lista[i].src.indexOf(CARPETA) !== 0) return;
    idx = i; usandoVideo = true; video.src = lista[i].src; video.load();
    screenMat.map = vTex; screenMat.needsUpdate = true;
    const p = video.play(); if (p && p.catch) p.catch(() => estado('Pulsa Reproducir para iniciar el video.'));
    estado('Reproduciendo: ' + lista[i].nombre); render();
  }
  function siguiente() { if (!lista.length) return; reproducir((idx + 1) % lista.length); }
  function anterior() { if (!lista.length) return; reproducir(idx < 0 ? lista.length - 1 : (idx - 1 + lista.length) % lista.length); }
  function alternar() {
    if (!usandoVideo) { if (lista.length) reproducir(Math.max(0, idx)); else abrirPanel(); return; }
    if (video.paused) video.play().catch(() => { }); else video.pause();
  }
  function abrirPanel() { panel.hidden = false; render(); }


  // Carga la lista desde la carpeta videos/ (unica fuente permitida)
  function cargarCarpeta() {
    return fetch(MANIFIESTO, { cache: 'no-store' }).then(r => r.ok ? r.json() : []).then(arr => {
      if (!Array.isArray(arr)) return;
      arr.forEach(it => {
        const archivo = typeof it === 'string' ? it : (it && it.archivo);
        const titulo = (it && it.nombre) || archivo;
        if (nombreValido(archivo)) lista.push({ nombre: String(titulo).slice(0, 80), src: CARPETA + encodeURIComponent(archivo) });
      });
    }).catch(() => { });
  }
  cargarCarpeta().then(() => { render(); estadoInicial(); });
  estadoInicial();


  $('vpCerrar').onclick = () => { panel.hidden = true; };
  $('vpPlay').onclick = alternar; $('vpNext').onclick = siguiente; $('vpPrev').onclick = anterior;
  $('vpVol').oninput = e => { video.volume = parseFloat(e.target.value); };
  $('vpMute').onclick = () => { video.muted = !video.muted; $('vpMute').textContent = video.muted ? 'Activar sonido' : 'Silenciar'; };
  $('vpSeek').oninput = e => { if (video.duration) video.currentTime = video.duration * (e.target.value / 1000); };
  video.addEventListener('ended', () => { if (lista.length > 1) siguiente(); else { usandoVideo = false; screenMat.map = dTex; screenMat.needsUpdate = true; render(); } });
  video.addEventListener('play', render); video.addEventListener('pause', render);
  video.addEventListener('error', () => estado('No se pudo reproducir ese video. Revisa que el archivo exista en la carpeta videos y que sea .mp4 o .webm.'));
  // Teclado: N = siguiente video, P = video anterior
  document.addEventListener('keydown', e => {
    if (!visible || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'n' || e.key === 'N') siguiente(); else if (e.key === 'p' || e.key === 'P') anterior();
  });


  return {
    // Guarda en que parte de la pantalla se toco (uvX: izquierda a derecha, uvY: abajo a arriba)
    tocado(r) {
      if (!root.visible) return false;
      const hs = r.intersectObjects([screen, hit], false);
      if (!hs.length) return false;
      const s = hs.find(h => h.object === screen);
      uvX = s && s.uv ? s.uv.x : null; uvY = s && s.uv ? s.uv.y : null;
      return true;
    },
    clic() {
      const ocultos = ctrl < .3 && usandoVideo && !video.paused;
      toqueT = lastT;
      if (ocultos) return;
      if (uvX === null) { alternar(); return; }
      if (uvY < .14 && usandoVideo && video.duration) { video.currentTime = video.duration * clamp01((uvX - .035) / .93); return; }
      if (uvX < .2) anterior(); else if (uvX > .8) siguiente(); else alternar();
    },
    alternar, abrirPanel,
    tieneVideo() { return usandoVideo; },
    setModo(m) { visible = (m === 'scene'); root.visible = visible; if (!visible && usandoVideo && !video.paused) video.pause(); },
    vista() {
      return {
        pos: new THREE.Vector3(pos.x + dir.x * 34, maxY + 11, pos.z + dir.z * 34),
        tar: new THREE.Vector3(pos.x, maxY + 11, pos.z)
      };
    },
    update(dt, t) {
      if (!visible) return;
      frame++;
      lastT = t;
      const quiere = (t - toqueT < 3.5) || (usandoVideo && video.paused);
      ctrl += ((quiere ? 1 : 0) - ctrl) * Math.min(1, dt * 8);
      oMat.opacity = ctrl; overlay.visible = ctrl > .01;
      if (overlay.visible && frame % 3 === 0) dibujarOverlay();
      if (!usandoVideo && frame % 2 === 0) dibujarDefecto(t);
      if (frame % 3 === 0) dibujarBanner(t);
      const k = Math.floor(t * 5);
      for (let i = 0; i < NL; i++) {
        tmpC.copy(ledCols[(i + k) % 4]).multiplyScalar(((i + k) % 3 === 0) ? 1 : .25); leds.setColorAt(i, tmpC);
      }
      leds.instanceColor.needsUpdate = true;
      if (!panel.hidden && video.duration && !video.seeking) $('vpSeek').value = Math.floor(video.currentTime / video.duration * 1000);
    }
  };
}