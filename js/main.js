import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEBIL } from './util3d.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { Vector2, Vector3, Matrix4, Quaternion, Color, Group, Mesh, Object3D, MathUtils } = THREE;

/* ---------- Utilidades ---------- */
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261225);
const R = (a = 0, b = 1) => a + rnd() * (b - a);
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const hashP = (x, y, p) => hash(((x % p) + p) % p, ((y % p) + p) % p);
function vnoiseP(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hashP(xi, yi, p), b = hashP(xi + 1, yi, p), c = hashP(xi, yi + 1, p), d = hashP(xi + 1, yi + 1, p);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbmP(u, v, P, o) { let s = 0, a = .5, tot = 0; for (let i = 0; i < o; i++) { const p = P << i; s += a * vnoiseP(u * p, v * p, p); tot += a; a *= .5; } return s / tot; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); t += a; f *= 2; a *= .5; } return s / t; }
function noiseCanvas(size, P, oct, f) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), id = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const n = fbmP(i / size, j / size, P, oct), [r, g, b] = f(n, i / size, j / size), k = (j * size + i) * 4;
    id.data[k] = r; id.data[k + 1] = g; id.data[k + 2] = b; id.data[k + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
function tex(c, srgb = true, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- Renderer / escena ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, DEBIL ? 1.15 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = DEBIL ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const fogColor = new Color().setRGB(.022, .036, .085);
scene.fog = new THREE.FogExp2(fogColor, .005);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 800);
camera.position.set(19, 7.5, 27);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 6.5, 0);
controls.enableDamping = true; controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2.03; controls.minDistance = 4; controls.maxDistance = 70;
controls.autoRotateSpeed = 0.5; controls.update();

/* ---------- Cielo ---------- */
const MOON_DIR = new Vector3(-.4, .5, -.75).normalize();
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uMoon: { value: MOON_DIR } },
  vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; uniform vec3 uMoon;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){
    float y=clamp(vP.y,0.,1.);
    vec3 hor=vec3(.022,.036,.085), top=vec3(.002,.005,.022);
    vec3 c=mix(hor,top,pow(y,.45));
    vec3 q=floor(vP*260.); float s=step(.9972,h(q));
    c+=vec3(.8,.9,1.)*s*(.4+1.6*h(q+3.))*smoothstep(.04,.3,y);
    float d=dot(normalize(vP),uMoon);
    float disc=smoothstep(.99935,.99955,d);
    float crater=.82+.18*h(floor(vP*90.)); 
    c+=vec3(1.,.96,.85)*disc*crater*4.;
    c+=vec3(.35,.45,.8)*pow(max(d,0.),90.)*.5 + vec3(.1,.14,.3)*pow(max(d,0.),12.)*.5;
    gl_FragColor=vec4(c,1.);
  }`
});
const sky = new Mesh(new THREE.SphereGeometry(500, 64, 48), skyMat); sky.frustumCulled = false; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
{
  const es = new THREE.Scene(); es.add(new Mesh(new THREE.SphereGeometry(100, 32, 24), skyMat.clone()));
  [[0xff9a4a, 30, 3, 20], [0xffc27a, -25, 3, 25], [0x8fb0ff, 0, 40, -60]].forEach(([c, x, y, z]) => {
    const m = new Mesh(new THREE.SphereGeometry(6, 16, 16), new THREE.MeshBasicMaterial({ color: new Color(c).multiplyScalar(4) }));
    m.position.set(x, y, z); es.add(m);
  });
  scene.environment = pmrem.fromScene(es, 0.04).texture;
}

/* ---------- Luces ---------- */
const moon = new THREE.DirectionalLight(0xaec4ff, 1.35);
moon.position.copy(MOON_DIR).multiplyScalar(120);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 10, far: 300 });
moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.05; moon.shadow.radius = 3;
scene.add(moon); scene.add(moon.target);
scene.add(new THREE.HemisphereLight(0x8aa0e0, 0x2a3558, 0.85));
scene.add(new THREE.AmbientLight(0x7f90c8, 0.35));
const warm1 = new THREE.PointLight(0xffb066, 60, 34, 2); warm1.position.set(0, 3.2, 0); scene.add(warm1);
const warm2 = new THREE.PointLight(0xffc680, 40, 30, 2); warm2.position.set(0, 9.5, 0); scene.add(warm2);

/* ---------- Materiales ---------- */
const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, envMapIntensity: .7, ...o });
const P = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .4, envMapIntensity: 1, ...o });
const snowBumpC = noiseCanvas(512, 8, 5, n => { const g = n * 255; return [g, g, g]; });
const snowBump = tex(snowBumpC, false, 90, 90);
const furC = noiseCanvas(256, 48, 3, n => { const g = n * 255; return [g, g, g]; });
const furBump = tex(furC, false, 3, 3);
const feltC = noiseCanvas(256, 64, 2, n => { const g = 120 + n * 135; return [g, g, g]; });
const feltBump = tex(feltC, false, 2, 2);
const barkC = noiseCanvas(512, 16, 4, (n, u) => { const s = .5 + .5 * Math.sin(u * Math.PI * 2 * 24 + n * 9); const k = .55 + .45 * s * (.6 + n * .8); return [168 * k + 30, 112 * k + 18, 66 * k + 10]; });
const barkTex = tex(barkC, true, 2, 4), barkBump = tex(barkC, false, 2, 4);
const logC = noiseCanvas(512, 16, 4, (n, u, v) => { const b = Math.sin(v * Math.PI * 12); const k = (.45 + .55 * Math.pow(Math.abs(b), .35)) * (.7 + .5 * n); return [150 * k, 100 * k, 58 * k]; });
const logTex = tex(logC, true, 1, 1), logBump = tex(logC, false, 1, 1);
const snowTexC = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
const flakeTex = new THREE.CanvasTexture(snowTexC);
const snowMat = S(0xe9f0ff, { roughness: .92, bumpMap: snowBump, bumpScale: 2.2, envMapIntensity: .9 });
const snowMatObj = S(0xf2f6ff, { roughness: .95, bumpMap: tex(snowBumpC, false, 2, 2), bumpScale: 1.5 });
const woodMat = S(0xffffff, { map: logTex, bumpMap: logBump, bumpScale: 3, roughness: .9, envMapIntensity: .6 });
const strawC = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#a8812f'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const a = R(-.5, .5) + (i % 5 ? 0 : 1.2), px = R(0, 256), py = R(0, 256), l = R(14, 40), k = R(-30, 50); x.strokeStyle = `rgb(${190 + k},${150 + k * .8},${60 + k * .4})`; x.lineWidth = R(1, 2.2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } return c; })();
const strawMat = (rx = 2, ry = 2) => S(0xffffff, { map: tex(strawC, true, rx, ry), bumpMap: tex(strawC, false, rx, ry), bumpScale: 3, roughness: 1, envMapIntensity: .3 });

function paperTex(bg, fg, kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256); x.fillStyle = fg; x.strokeStyle = fg;
  if (kind === 0) for (let i = -256; i < 512; i += 48) { x.fillRect(i, 0, 18, 256); }
  if (kind === 1) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 6, 0, 7); x.fill(); }
  if (kind === 2) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32);
  if (kind === 3) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { x.font = '28px serif'; x.fillText('\u2744', 8 + i * 52 + (j % 2) * 20, 40 + j * 52); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/* ---------- Terreno ---------- */
const PES_SCALE = 1.8; // 1 = original, 1.8 = grande, 2.2 = enorme
// ---- Distribución del mundo: el árbol está en el centro (0,0) y todo lo demás lo rodea ----
const AWAY = new Vector3(-19, 0, -27).normalize(); // dirección "al fondo" desde la cámara inicial
const polar = (d, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return new Vector3((AWAY.x * c - AWAY.z * s) * d, 0, (AWAY.x * s + AWAY.z * c) * d); };
const PANT_POS = polar(52, 0); // pantalla gigante
const HOUSE = polar(54, 120); // casa + pesebre
const MSG_POS = polar(44, -120); // objeto de mensajes
const DANCE_POS = polar(26, -150); // pista donde baila la pareja
const RING_C = new Vector3(0, 0, 0); // centro del círculo de árboles
const RING_R = 78; // radio del círculo de árboles
const NUM_ARBOLES = 200; // árboles del círculo
const groundY = (x, z) => {
  const r = Math.hypot(x, z);
  let k = MathUtils.smoothstep(r, 9, 30);
  const hd = Math.hypot(x - HOUSE.x, z - HOUSE.z);
  k *= MathUtils.smoothstep(hd, 17, 30);
  return ((fbm(x * .045 + 100, z * .045 + 100, 4) - .45) * 7 + (fbm(x * .35, z * .35, 3) - .5) * .35) * k + (fbm(x * 1.7, z * 1.7, 2) - .5) * .05 * (hd < 17 ? 0 : 1);
};
HOUSE.y = groundY(HOUSE.x, HOUSE.z);
{
  const geo = new THREE.PlaneGeometry(280, 280, 320, 320); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const ground = new Mesh(geo, snowMat); ground.receiveShadow = true; ground.userData.noCast = true; scene.add(ground);
}

/* ---------- ARBOL ---------- */
const TREE_H = 13.6;
const prof = y => { const t = MathUtils.clamp((y - 1.2) / 12.4, 0, 1); return 5.4 * Math.pow(1 - t, .95) + .12; };
const tree = new Group(); scene.add(tree);
function needleGeo(len, w) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, len, 0, w, 0, 0, -w * .5, 0, w * .87, -w * .5, 0, -w * .87]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 1]); g.computeVertexNormals(); return g;
}
function buildBranchGeo() {
  const parts = [], UP = new Vector3(0, 1, 0), base = needleGeo(.11, .02);
  const curve = t => new Vector3(t, -.18 * t * t, 0);
  const addNeedle = (p, dir) => { const g = base.clone(); g.applyMatrix4(new Matrix4().compose(p, new Quaternion().setFromUnitVectors(UP, dir.clone().normalize()), new Vector3(1, 1, 1))); parts.push(g); };
  const radial = ax => { const r = new Vector3(R(-1, 1), R(-1, 1), R(-1, 1)); r.sub(ax.clone().multiplyScalar(r.dot(ax))); return r.normalize(); };
  const tube = (pts, rad) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, rad, 5, false); g.deleteAttribute('uv'); parts.push(g); };
  const mp = []; for (let i = 0; i <= 10; i++) mp.push(curve(i / 10));
  tube(mp, .012);
  for (let k = 0; k < 64; k++) { const t = R(.03, 1), d = curve(t + .01).sub(curve(t)).normalize(); addNeedle(curve(t), d.clone().multiplyScalar(.7).add(radial(d).multiplyScalar(.6))); }
  [-1, 1].forEach(side => {
    for (let j = 0; j < 14; j++) {
      const t = .1 + j / 14 * .82 + R(-.02, .02), o = curve(t), tl = (1 - t) * .5 + .1;
      const td = new Vector3(.6, -.22, side * .78).normalize();
      tube([o, o.clone().add(td.clone().multiplyScalar(tl * .5)), o.clone().add(td.clone().multiplyScalar(tl)).add(new Vector3(0, -.03, 0))], .007);
      for (let k = 0; k < 8; k++) { const u = R(.1, 1), p = o.clone().add(td.clone().multiplyScalar(u * tl)); addNeedle(p, td.clone().multiplyScalar(.7).add(radial(td).multiplyScalar(.6))); }
    }
  });
  const merged = mergeGeometries(parts, false); parts.forEach(g => g.dispose()); return merged;
}
const branchGeo = buildBranchGeo();
const NB = 700;
const needles = new THREE.InstancedMesh(branchGeo, S(0xffffff, { roughness: .7, envMapIntensity: 1, emissive: 0x1c5a28, emissiveIntensity: .45 }), NB);
const branchMats = [];
{
  const d = new Object3D(), c = new Color(), qy = new Quaternion(), qz = new Quaternion(), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
  for (let i = 0; i < NB; i++) {
    const y = 1.0 + Math.pow(rnd(), .92) * 12.3, L = Math.max(.45, prof(y) * R(.85, 1.0));
    const phi = R(0, Math.PI * 2), up = R(-.08, .28) + (y > 11.5 ? .55 : 0);
    qy.setFromAxisAngle(Y, phi); qz.setFromAxisAngle(Z, up);
    d.position.set(Math.cos(phi) * .25, y, -Math.sin(phi) * .25);
    d.quaternion.copy(qy).multiply(qz); d.scale.setScalar(L * R(.9, 1.0)); d.updateMatrix();
    needles.setMatrixAt(i, d.matrix); branchMats.push(d.matrix.clone());
    c.setHSL(R(.3, .38), R(.5, .7), R(.17, .3)); needles.setColorAt(i, c);
  }
  tree.add(needles);
}
{
  const pts = []; for (let y = 1.7; y <= TREE_H - .3; y += .4) pts.push(new Vector2(prof(y) * .75, y)); pts.push(new Vector2(0, TREE_H));
  tree.add(new Mesh(new THREE.LatheGeometry(pts, 72), S(0x1f6a30, { roughness: 1, side: THREE.DoubleSide, emissive: 0x0f4a1c, emissiveIntensity: .8 })));
}
const trunk = new Mesh(new THREE.CylinderGeometry(.2, .6, TREE_H + .3, 40, 24), S(0xffffff, { map: barkTex, bumpMap: barkBump, bumpScale: 1.2, roughness: .9, envMapIntensity: 1.3, emissive: 0x4a2a12, emissiveIntensity: .55 }));
trunk.position.y = (TREE_H + .3) / 2; tree.add(trunk);
{
  const pts = [[0, 0], [.95, 0], [1.15, .1], [1.1, .8], [1.25, .95], [1.2, 1.05], [.4, 1.05]].map(a => new Vector2(a[0], a[1]));
  tree.add(new Mesh(new THREE.LatheGeometry(pts, 64), P(0x8f1d22, { roughness: .35, clearcoat: 1 })));
  const band = new Mesh(new THREE.TorusGeometry(1.13, .045, 16, 96), P(0xffc84a, { metalness: 1, roughness: .2 })); band.rotation.x = Math.PI / 2; band.position.y = .45; tree.add(band);
}
const sphG = new THREE.SphereGeometry(1, 64, 48), hookG = new THREE.TorusGeometry(.03, .008, 8, 20), capG = new THREE.CylinderGeometry(.035, .05, .07, 16);
const goldM = P(0xffc84a, { metalness: 1, roughness: .18 });
const bulbGeo = new THREE.SphereGeometry(.06, 16, 12);

/* ---------- REGALOS ---------- */
const papers = [paperTex('#b3121b', '#ffffff', 0), paperTex('#0b5d2a', '#ffd36b', 1), paperTex('#1b3d8f', '#e8f0ff', 3), paperTex('#f2f2f2', '#c1121f', 2), paperTex('#6a1b9a', '#ffd36b', 1), paperTex('#d4a017', '#8f1d22', 0)];
const ribbonCols = [0xffffff, 0xffc84a, 0xc1121f, 0xb3121b, 0xffffff, 0x0b5d2a];
function makeGift(x, z, w, h, d, ry, k) {
  const g = new Group(), pm = P(0xffffff, { map: papers[k % 6], roughness: .5, clearcoat: .3 }), rm = P(ribbonCols[k % 6], { roughness: .3, clearcoat: .8 });
  const b = new Mesh(new RoundedBoxGeometry(w, h, d, 6, .04), pm); b.position.y = h / 2; g.add(b);
  const rw = .13;
  const r1 = new Mesh(new RoundedBoxGeometry(w + .025, h + .025, rw, 4, .02), rm); r1.position.y = h / 2; g.add(r1);
  const r2 = new Mesh(new RoundedBoxGeometry(rw, h + .025, d + .025, 4, .02), rm); r2.position.y = h / 2; g.add(r2);
  for (let s = -1; s <= 1; s += 2) { const l = new Mesh(new THREE.TorusGeometry(.14, .04, 16, 40), rm); l.scale.set(1, 1.25, .6); l.position.set(s * .13, h + .12, 0); l.rotation.set(0, 0, s * -1.05); g.add(l); }
  const kn = new Mesh(new THREE.SphereGeometry(.065, 20, 16), rm); kn.position.y = h + .08; g.add(kn);
  g.position.set(x, groundY(x, z) + .02, z); g.rotation.y = ry; scene.add(g);
}
for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + R(-.2, .2), r = R(3.2, 8.5), w = R(.6, 1.5); makeGift(Math.cos(a) * r, Math.sin(a) * r, w, w * R(.55, 1.1), w * R(.7, 1.2), R(0, 6.28), i); }

/* ---------- Personajes ---------- */
const feltMat = c => S(c, { roughness: 1, bumpMap: feltBump, bumpScale: 1.2, envMapIntensity: .3 });
const furMat = c => S(c, { roughness: 1, bumpMap: furBump, bumpScale: 3, envMapIntensity: .3 });
function lumpy(r, seg, k, seed) {
  const g = new THREE.SphereGeometry(r, seg, seg * .75), p = g.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 2 + seed, v.y * 2 + v.z * 2, 3) - .5; v.multiplyScalar(1 + n * k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function makeHat(h, r, mat, bend = .3) {
  const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push(new Vector2(r * Math.pow(1 - t, 1.1) + .002, t * h)); }
  const g = new THREE.LatheGeometry(pts, 64), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h, b = t * t * bend * h; p.setX(i, p.getX(i) + b); p.setY(i, p.getY(i) - b * .35); }
  g.computeVertexNormals(); return new Mesh(g, mat);
}
function makeBeard(count, w, len, mat, tw = .02) {
  const geo = new THREE.ConeGeometry(tw, len, 5, 1); geo.translate(0, -len / 2, 0);
  const im = new THREE.InstancedMesh(geo, mat, count), d = new Object3D();
  for (let i = 0; i < count; i++) {
    const a = R(-1.35, 1.35), edge = Math.abs(a) / 1.35, l = R(.45, 1.05) * (1 - edge * .45);
    d.position.set(Math.sin(a) * w, -R(0, .1) - edge * .04, Math.cos(a) * w * .85);
    d.rotation.set(R(-.2, .2) + .18 * Math.cos(a), 0, R(-.2, .2) - .18 * Math.sin(a));
    d.scale.set(R(.8, 1.4), l, R(.8, 1.4)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  }
  return im;
}
const skinMat = S(0xf0b79b, { roughness: .6, envMapIntensity: .4 });
function makeFolk({ coat = 0x2e6bb5, hat = 0xc1121f, santa = false, beardCount = 900, beardLen = .55 }) {
  const g = new Group(), cm = feltMat(coat), hm = feltMat(hat), white = furMat(0xf4f4f6), dark = S(0x1a1410, { roughness: .5 });
  [-1, 1].forEach(s => { const b = new Mesh(new THREE.SphereGeometry(.14, 24, 16), dark); b.scale.set(1, .6, 1.5); b.position.set(s * .13, .08, .06); g.add(b); });
  const bp = [[0, 0], [.3, .02], [.3, .25], [.26, .6], [.2, .92], [0, .98]].map(a => new Vector2(a[0], a[1]));
  const body = new Mesh(new THREE.LatheGeometry(bp, 64), cm); body.position.y = .12; g.add(body);
  const belt = new Mesh(new THREE.TorusGeometry(.265, .03, 12, 48), S(0x15110d, { roughness: .4 })); belt.rotation.x = Math.PI / 2; belt.position.y = .62; g.add(belt);
  if (santa) {
    const bk = new Mesh(new RoundedBoxGeometry(.13, .11, .04, 3, .01), goldM); bk.position.set(0, .62, .275); g.add(bk);
    const hem = new Mesh(new THREE.TorusGeometry(.3, .045, 16, 48), white); hem.rotation.x = Math.PI / 2; hem.position.y = .16; g.add(hem);
    const fr = new Mesh(new THREE.CylinderGeometry(.03, .03, .8, 12), white); fr.position.set(0, .6, .27); g.add(fr);
  }
  [-1, 1].forEach(s => {
    const arm = new Mesh(new THREE.CapsuleGeometry(.06, .3, 8, 16), cm); arm.position.set(s * .29, .78, .05); arm.rotation.z = s * .5; g.add(arm);
    const mit = new Mesh(new THREE.SphereGeometry(.08, 20, 16), santa ? dark : furMat(0xe9d6b0)); mit.position.set(s * .38, .6, .09); g.add(mit);
  });
  const head = new Mesh(new THREE.SphereGeometry(.14, 32, 24), skinMat); head.position.set(0, 1.12, 0); g.add(head);
  const nose = new Mesh(new THREE.SphereGeometry(.07, 24, 18), S(0xf09a86, { roughness: .5 })); nose.scale.set(1, 1, 1.15); nose.position.set(0, 1.11, .15); g.add(nose);
  const beard = makeBeard(beardCount, .16, beardLen, white); beard.position.set(0, 1.05, .02); g.add(beard);
  const core = new Mesh(new THREE.SphereGeometry(.16, 24, 18), white); core.scale.set(1, 1.3, .9); core.position.set(0, .98, .02); g.add(core);
  [-1, 1].forEach(s => { const m = new Mesh(new THREE.SphereGeometry(.07, 16, 12), white); m.scale.set(1.6, .6, 1); m.position.set(s * .06, 1.07, .17); m.rotation.z = s * -.3; g.add(m); });
  [-1, 1].forEach(s => { const e = new Mesh(new THREE.SphereGeometry(.02, 12, 10), S(0x000000, { roughness: .1 })); e.position.set(s * .05, 1.17, .125); g.add(e); });
  const h = makeHat(santa ? .75 : .9, .21, hm, santa ? .35 : .28); h.position.set(0, 1.17, 0); h.rotation.x = -.08; g.add(h);
  const rim = new Mesh(new THREE.TorusGeometry(.2, .045, 16, 48), santa ? white : hm); rim.rotation.x = Math.PI / 2; rim.position.set(0, 1.18, 0); g.add(rim);
  if (santa) { const pm = new Mesh(new THREE.SphereGeometry(.07, 20, 16), white); pm.position.set(.33, 1.77, 0); g.add(pm); }
  return g;
}
const folkList = [];
[[0xc1121f, 0x2e6bb5, 6.5, 5, 1.35], [0x1f7a3a, 0x8a3b2b, -7, 5.5, 1.5], [0xe17055, 0x3b3f8f, 6, -6, 1.2], [0x6c3fb5, 0x2b7a6b, -6.5, -6.5, 1.35],
 [0xd4a017, 0x7a1e2c, 10, -1.5, 1.6], [0x0e8f7a, 0x5a4a8a, -10.5, -.5, 1.25], [0xc1121f, 0x4a4a4a, 2, 8.5, 1.1], [0x2e6bb5, 0xa83232, 15, 8, 1.4], [0xc1121f, 0x1f5a3a, -14, 9, 1.3]]
  .forEach(([h, c, x, z, s], i) => { const f = makeFolk({ hat: h, coat: c }); f.scale.setScalar(s * 1.25); f.position.set(x, groundY(x, z), z); f.lookAt(0, f.position.y, 0); f.userData.ph = i * 1.3; folkList.push(f); scene.add(f); });
{
  const g = new Group();
  [[1.0, 1.0], [.75, 2.15], [.52, 3.0]].forEach(([r, y], i) => { const m = new Mesh(lumpy(r, 80, .08, i * 10), snowMatObj); m.position.y = y; g.add(m); });
  const nose = new Mesh(new THREE.ConeGeometry(.075, .55, 20), S(0xff7a1a, { roughness: .6 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.0, .6); g.add(nose);
  [-1, 1].forEach(s => { const e = new Mesh(new THREE.SphereGeometry(.07, 20, 16), S(0x050505, { roughness: .3 })); e.position.set(s * .18, 3.14, .46); g.add(e); });
  for (let i = 0; i < 7; i++) { const a = -.5 + i / 6, m = new Mesh(new THREE.SphereGeometry(.035, 12, 10), S(0x050505)); m.position.set(Math.sin(a) * .4, 2.8 - a * a * .5, Math.cos(a) * .42); g.add(m); }
  for (let i = 0; i < 4; i++) { const m = new Mesh(new THREE.SphereGeometry(.07, 16, 12), S(0x050505)); m.position.set(0, 2.2 - i * .3, .72 - i * .05 + (i > 0 ? .1 : 0)); g.add(m); }
  const hatM = S(0x0f0f12, { roughness: .6 });
  const hb = new Mesh(new THREE.CylinderGeometry(.55, .55, .06, 48), hatM); hb.position.y = 3.42; g.add(hb);
  const ht = new Mesh(new THREE.CylinderGeometry(.34, .36, .55, 48), hatM); ht.position.y = 3.72; g.add(ht);
  const hr = new Mesh(new THREE.CylinderGeometry(.365, .365, .1, 48), feltMat(0xc1121f)); hr.position.y = 3.51; g.add(hr);
  const sc = new Mesh(new THREE.TorusGeometry(.55, .13, 24, 64), feltMat(0xc1121f)); sc.rotation.x = Math.PI / 2 + .1; sc.position.y = 2.55; g.add(sc);
  [-1, 1].forEach(s => {
    const c = new THREE.CatmullRomCurve3([new Vector3(s * .7, 2.15, 0), new Vector3(s * 1.3, 2.4, 0), new Vector3(s * 1.9, 2.9, 0)]);
    g.add(new Mesh(new THREE.TubeGeometry(c, 20, .035, 8), S(0x4a2f1a, { roughness: 1 })));
  });
  g.scale.setScalar(1.15); g.position.set(-10, groundY(-10, 6), 6); g.lookAt(0, g.position.y, 0); scene.add(g); window.__muneco = g;
}
const antlerMat = S(0xcdb99a, { roughness: .8, bumpMap: furBump, bumpScale: 2 });
function makeAntler(side) {
  const g = new Group(), main = new THREE.CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(side * .05, .25, -.05), new Vector3(side * .12, .5, -.02), new Vector3(side * .08, .8, .12), new Vector3(side * .02, 1.0, .25)]);
  g.add(new Mesh(new THREE.TubeGeometry(main, 30, .028, 10), antlerMat));
  [.3, .5, .72, .95].forEach((t, i) => { const p = main.getPoint(t), c = new THREE.CatmullRomCurve3([p, p.clone().add(new Vector3(side * .1, .1, .12 + i * .02)), p.clone().add(new Vector3(side * .12, .3 - i * .03, .28 + i * .03))]); g.add(new Mesh(new THREE.TubeGeometry(c, 12, .016 - i * .002, 8), antlerMat)); });
  return g;
}
function makeReindeer({ rudolph = false } = {}) {
  const g = new Group(), fur = furMat(0x7a4a26), pale = furMat(0xe0cfae), dark = S(0x15100c, { roughness: .4 });
  const torso = new Mesh(new THREE.CapsuleGeometry(.38, 1.0, 16, 40), fur); torso.rotation.x = Math.PI / 2; torso.position.set(0, 1.45, 0); torso.scale.set(1, 1, 1.05); g.add(torso);
  const belly = new Mesh(new THREE.SphereGeometry(.34, 32, 24), pale); belly.scale.set(1, .6, 1.8); belly.position.set(0, 1.2, 0); g.add(belly);
  const chest = new Mesh(new THREE.SphereGeometry(.34, 32, 24), pale); chest.position.set(0, 1.45, .75); g.add(chest);
  const neck = new Mesh(new THREE.CapsuleGeometry(.18, .55, 12, 24), fur); neck.position.set(0, 2.0, .98); neck.rotation.x = .6; g.add(neck);
  const head = new Group(); head.position.set(0, 2.42, 1.27); head.rotation.x = 1.9; g.add(head);
  const sk = new Mesh(new THREE.CapsuleGeometry(.13, .3, 12, 24), fur); sk.position.y = .27; head.add(sk);
  const mz = new Mesh(new THREE.SphereGeometry(.1, 24, 18), pale); mz.scale.set(1, 1.2, 1); mz.position.set(0, .5, 0); head.add(mz);
  const nose = new Mesh(new THREE.SphereGeometry(.065, 24, 18), rudolph ? new THREE.MeshBasicMaterial({ color: new Color(1, .05, .02).multiplyScalar(6) }) : dark); nose.position.set(0, .6, 0); head.add(nose);
  if (rudolph) { const l = new THREE.PointLight(0xff2a1a, 14, 9, 2); l.position.set(0, .7, 0); head.add(l); g.userData.noseLight = l; }
  [-1, 1].forEach(s => {
    const e = new Mesh(new THREE.SphereGeometry(.035, 16, 12), S(0x000000, { roughness: .05, envMapIntensity: 2 })); e.position.set(s * .115, .3, -.07); head.add(e);
    const ear = new Mesh(new THREE.ConeGeometry(.07, .26, 16), fur); ear.scale.set(1, 1, .4); ear.position.set(s * .15, .05, -.1); ear.rotation.set(-1.3, 0, -s * .9); head.add(ear);
    const a = makeAntler(s); a.position.set(s * .07, 0, -.13); a.rotation.set(-2.07, 0, s * .3); head.add(a);
  });
  const legs = [];
  [[-.22, .58], [.22, .58], [-.22, -.58], [.22, -.58]].forEach(([x, z]) => {
    const up = new Group(); up.position.set(x, 1.22, z);
    const u = new Mesh(new THREE.CapsuleGeometry(.1, .4, 10, 18), fur); u.position.y = -.28; up.add(u);
    const low = new Group(); low.position.y = -.52; up.add(low);
    const l = new Mesh(new THREE.CapsuleGeometry(.062, .42, 10, 18), fur); l.position.y = -.27; low.add(l);
    const hv = new Mesh(new THREE.CylinderGeometry(.062, .075, .09, 16), dark); hv.position.y = -.56; low.add(hv);
    g.add(up); legs.push({ up, low });
  });
  const tail = new Mesh(new THREE.ConeGeometry(.1, .25, 16), pale); tail.position.set(0, 1.7, -.98); tail.rotation.x = -2.3; g.add(tail);
  const harn = P(0xb3121b, { roughness: .4, clearcoat: .6 });
  const ring = new Mesh(new THREE.TorusGeometry(.4, .035, 12, 48), harn); ring.position.set(0, 1.45, .45); g.add(ring);
  g.userData = { ...g.userData, legs, head }; return g;
}
const groundDeer = [];
[[-13, -9, .6], [13, 11, 3.9], [18, -8, 2.3]].forEach(([x, z, ry], i) => { const d = makeReindeer(); d.position.set(x, groundY(x, z), z); d.rotation.y = ry; d.scale.setScalar(1.35); d.userData.ph = i * 2; scene.add(d); groundDeer.push(d); });
const sleighGroup = new Group(), flyDeer = [];
{
  const lacq = P(0xb3121b, { roughness: .25, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.2 });
  const sh = new THREE.Shape();
  sh.moveTo(-1.5, .45); sh.lineTo(1.1, .45); sh.bezierCurveTo(1.6, .45, 1.9, .8, 1.75, 1.3); sh.bezierCurveTo(1.7, 1.5, 1.45, 1.5, 1.45, 1.3);
  sh.bezierCurveTo(1.45, 1.1, 1.3, 1.0, 1.0, 1.0); sh.lineTo(-1.1, 1.0); sh.bezierCurveTo(-1.35, 1.1, -1.45, 1.5, -1.6, 1.9); sh.bezierCurveTo(-1.55, 1.4, -1.5, 1.0, -1.5, .45);
  const sleigh = new Group(); sleighGroup.add(sleigh);
  [-1, 1].forEach(s => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 4, curveSegments: 32 }); geo.translate(0, 0, -.06); geo.rotateY(-Math.PI / 2);
    const m = new Mesh(geo, lacq); m.position.set(s * .7, -.1, 0); sleigh.add(m);
    const tube = new Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new Vector3(-1.9, .1, 0), new Vector3(-1.2, .05, 0), new Vector3(1.3, .05, 0), new Vector3(2.0, .3, 0), new Vector3(2.25, .85, 0), new Vector3(2.05, 1.15, 0)]), 80, .045, 12), goldM);
    tube.rotation.y = -Math.PI / 2; tube.position.x = s * .7; sleigh.add(tube);
  });
  const floor = new Mesh(new RoundedBoxGeometry(1.4, .1, 3, 4, .03), S(0x5a2d12, { roughness: .6 })); floor.position.set(0, .55, 0); sleigh.add(floor);
  const seat = new Mesh(new RoundedBoxGeometry(1.35, .3, .9, 8, .1), feltMat(0x8f1d22)); seat.position.set(0, .8, -.75); sleigh.add(seat);
  const back = new Mesh(new RoundedBoxGeometry(1.35, .8, .2, 6, .06), feltMat(0x8f1d22)); back.position.set(0, 1.2, -1.2); back.rotation.x = -.15; sleigh.add(back);
  const santa = makeFolk({ santa: true, coat: 0xc1121f, hat: 0xc1121f, beardCount: 1200, beardLen: .7 }); santa.scale.setScalar(1.35); santa.position.set(0, .93, -.7); sleigh.add(santa);
  const bag = new Mesh(lumpy(.65, 48, .25, 77), S(0x6b4a2b, { roughness: .9, bumpMap: feltBump, bumpScale: 2 })); bag.scale.set(1, 1.1, 1); bag.position.set(0, 1.1, -1.55); sleigh.add(bag);
  sleigh.scale.setScalar(1.15);
  for (let i = 0; i < 4; i++) [-1, 1].forEach((s, j) => { const d = makeReindeer({ rudolph: i === 3 && j === 0 }); d.position.set(s * .95, 0, 4.6 + i * 3.1); d.scale.setScalar(1.05); d.userData.ph = i * .8 + j * .35; flyDeer.push(d); sleighGroup.add(d); });
  [-.9, .9].forEach(s => { sleighGroup.add(new Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new Vector3(s * .7, 1.0, 1.6), new Vector3(s * .95, 1.7, 4.6 + 3 * 3.1 + .6)), 2, .018, 6), S(0x3a2412, { roughness: .7 }))); });
}

/* ---------- CASA-ESTABLO (se abre) + zona del pesebre ---------- */
const houseBulbs = [], houseState = { open: 0, target: 0, hover: 0 };
let houseHB, smoke, chimneyTop, frontWall, houseWallMat;
const houseG = new Group(), pes = new Group();
{
  const W = 8, D = 6, H = 3.6, g = houseG;
  houseWallMat = S(0xffffff, { map: logTex, bumpMap: logBump, bumpScale: 5, roughness: .9, emissive: 0xffaa44, emissiveIntensity: 0 });
  const wall = houseWallMat, frameM = S(0xf1ece0, { roughness: .6 }), glass = new THREE.MeshBasicMaterial({ color: new Color(1, .62, .25).multiplyScalar(2.6) });
  const back = new Mesh(new THREE.BoxGeometry(W, H, .25), wall); back.position.set(0, H / 2, -D / 2 + .125); g.add(back);
  [-1, 1].forEach(s => {
    const sd = new Mesh(new THREE.BoxGeometry(.25, H, D), wall); sd.position.set(s * (W / 2 - .125), H / 2, 0); g.add(sd);
    const gl = new Mesh(new THREE.PlaneGeometry(1.1, 1.1), glass); gl.position.set(s * (W / 2 + .01), 2.0, -.4); gl.rotation.y = s * Math.PI / 2; g.add(gl);
    const fr = new Mesh(new THREE.BoxGeometry(.1, 1.3, 1.3), frameM); fr.position.set(s * (W / 2 + .0), 2.0, -.4); g.add(fr);
  });
  const found = new Mesh(new THREE.BoxGeometry(W + .3, 1.2, D + .3), S(0x6e6e72, { roughness: 1, bumpMap: feltBump, bumpScale: 6 })); found.position.y = -.5; g.add(found);
  const floor = new Mesh(new THREE.BoxGeometry(W - .4, .1, D - .3), strawMat(3, 3)); floor.position.y = .05; g.add(floor);
  frontWall = new Group(); frontWall.position.set(0, 0, D / 2 - .125); g.add(frontWall);
  const fw = new Mesh(new THREE.BoxGeometry(W, H, .25), wall); fw.position.y = H / 2; frontWall.add(fw);
  [-2.3, 2.3].forEach(x => {
    const gl = new Mesh(new THREE.PlaneGeometry(1.3, 1.3), glass); gl.position.set(x, 1.9, .14); frontWall.add(gl);
    [[1.5, .1, 0, .7], [1.5, .1, 0, -.7], [.1, 1.5, .7, 0], [.1, 1.5, -.7, 0], [1.3, .05, 0, 0], [.05, 1.3, 0, 0]].forEach(([w, h, dx, dy]) => { const f = new Mesh(new THREE.BoxGeometry(w, h, .12), frameM); f.position.set(x + dx, 1.9 + dy, .17); frontWall.add(f); });
    const sill = new Mesh(new RoundedBoxGeometry(1.7, .22, .35, 5, .08), snowMatObj); sill.position.set(x, 1.15, .3); frontWall.add(sill);
  });
  const door = new Mesh(new RoundedBoxGeometry(1.3, 2.4, .12, 4, .03), S(0x5a2e16, { roughness: .6, bumpMap: logBump, bumpScale: 2 })); door.position.set(0, 1.2, .16); frontWall.add(door);
  const knob = new Mesh(new THREE.SphereGeometry(.06, 16, 12), goldM); knob.position.set(.45, 1.15, .25); frontWall.add(knob);
  const wr = new Mesh(new THREE.TorusGeometry(.32, .11, 20, 48), S(0x14532d, { roughness: 1, bumpMap: furBump, bumpScale: 5 })); wr.position.set(0, 1.85, .25); frontWall.add(wr);
  for (let i = 0; i < 12; i++) { const a = R(0, 6.28), b = new Mesh(new THREE.SphereGeometry(.03, 10, 8), S(0xc1121f, { roughness: .2 })); b.position.set(Math.cos(a) * .32, 1.85 + Math.sin(a) * .32, .35); frontWall.add(b); }
  [-1, 1].forEach(s => { const p = new Mesh(new THREE.CylinderGeometry(.16, .2, H, 14), woodMat); p.position.set(s * (W / 2 - .1), H / 2, D / 2); g.add(p); });
  const bm = new Mesh(new RoundedBoxGeometry(W, .22, .22, 3, .04), woodMat); bm.position.set(0, H - .12, D / 2 - .05); g.add(bm);
  const th = Math.atan2(2.2, 3.5), Ls = Math.hypot(3.5, 2.2);
  [1, -1].forEach(s => {
    const slab = new Mesh(new RoundedBoxGeometry(W + 1.2, .25, Ls, 4, .05), S(0x3d2a1c, { roughness: .9 })); slab.position.set(0, H + 1.1, s * 1.75); slab.rotation.x = s * th; g.add(slab);
    const sn = new Mesh(new RoundedBoxGeometry(W + 1.3, .4, Ls - .05, 8, .16), snowMatObj); sn.position.set(0, H + 1.34, s * 1.75); sn.rotation.x = s * th; g.add(sn);
  });
  const gs = new THREE.Shape(); gs.moveTo(-D / 2, 0); gs.lineTo(D / 2, 0); gs.lineTo(0, 2.2); gs.closePath();
  [-1, 1].forEach(s => { const gm = new Mesh(new THREE.ExtrudeGeometry(gs, { depth: .1, bevelEnabled: false }), wall); gm.rotation.y = Math.PI / 2; gm.position.set(s * (W / 2 - .05), H, 0); g.add(gm); });
  const ch = new Mesh(new THREE.BoxGeometry(.9, 2.8, .9), S(0x7a6f68, { roughness: 1, bumpMap: feltBump, bumpScale: 8 })); ch.position.set(2.4, H + 1.9, -1.2); g.add(ch);
  const chs = new Mesh(new RoundedBoxGeometry(1.05, .25, 1.05, 5, .1), snowMatObj); chs.position.set(2.4, H + 3.35, -1.2); g.add(chs);
  const hay1 = new Mesh(new THREE.CylinderGeometry(.5, .5, .9, 20), strawMat(2, 1)); hay1.rotation.z = Math.PI / 2; hay1.position.set(-2.6, .55, -2.0); g.add(hay1);
  const hay2 = hay1.clone(); hay2.position.set(-2.5, 1.4, -2.0); hay2.scale.setScalar(.85); g.add(hay2);
  const ic = new THREE.ConeGeometry(.04, 1, 8); ic.translate(0, -.5, 0);
  const icicles = new THREE.InstancedMesh(ic, P(0xd6ecff, { roughness: .08, transparent: true, opacity: .75, clearcoat: 1, envMapIntensity: 1.5 }), 60), d = new Object3D();
  for (let i = 0; i < 60; i++) { d.position.set(-W / 2 - .5 + i / 59 * (W + 1), H - .02, D / 2 + 1.48); d.scale.set(R(.7, 1.4), R(.15, .65), R(.7, 1.4)); d.updateMatrix(); icicles.setMatrixAt(i, d.matrix); }
  g.add(icicles);
  const hb = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial(), 22), lc = [0xff3a3a, 0xffc04a, 0x4aa8ff, 0x59ff7a, 0xff6ad5];
  for (let i = 0; i < 22; i++) { d.position.set(-W / 2 - .4 + i / 21 * (W + .8), H - .02, D / 2 + .1); d.scale.setScalar(1.1); d.updateMatrix(); hb.setMatrixAt(i, d.matrix); const c = new Color(lc[i % 5]); houseBulbs.push(c); hb.setColorAt(i, c); }
  g.add(hb); houseHB = hb;
  const lant = new THREE.PointLight(0xffb066, 40, 16, 2); lant.position.set(0, 2.8, -.4); g.add(lant);
  const lg = new Mesh(new THREE.CylinderGeometry(.12, .1, .3, 12), new THREE.MeshBasicMaterial({ color: new Color(1, .65, .25).multiplyScalar(2.8) })); lg.position.set(0, 2.9, -.4); g.add(lg);
  const lamp = new THREE.PointLight(0xffa860, 24, 16, 2); lamp.position.set(0, 3, D / 2 + 1.5); g.add(lamp);
  g.scale.setScalar(1.5); g.position.copy(HOUSE); g.lookAt(0, HOUSE.y, 0); scene.add(g);
  pes.position.copy(HOUSE); pes.lookAt(0, HOUSE.y, 0); pes.scale.setScalar(PES_SCALE); pes.translateZ(PES_SCALE * 0.9); scene.add(pes);
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const x = sc.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(200,205,220,.55)'); gr.addColorStop(1, 'rgba(200,205,220,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(sc);
  smoke = []; for (let i = 0; i < 22; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.t = i / 22; g.add(sp); smoke.push(sp); }
  chimneyTop = new Vector3(2.4, H + 3.5, -1.2);
}
/* zona del pesebre: plataforma de piso, cerca, camino */
const PES = { x0: -9, x1: 9, z0: -4.3, z1: 15 };
const floorMats = {};
const floorTop = new THREE.MeshStandardMaterial();
let floorSlab, pickPlane;
{
  const w = PES.x1 - PES.x0, d = PES.z1 - PES.z0;
  const mats = [woodMat, woodMat, strawMat(6, 6), woodMat, woodMat, woodMat];
  floorSlab = new Mesh(new THREE.BoxGeometry(w, .3, d), mats); floorSlab.position.set(0, .02, (PES.z0 + PES.z1) / 2); floorSlab.receiveShadow = true; pes.add(floorSlab);
  pickPlane = new Mesh(new THREE.PlaneGeometry(w + 2, d + 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pickPlane.rotation.x = -Math.PI / 2; pickPlane.position.set(0, .2, (PES.z0 + PES.z1) / 2); pes.add(pickPlane);
  const postG = new THREE.CylinderGeometry(.1, .12, 1.3, 10), posts = [], rails = [];
  for (let z = 4.8; z <= PES.z1; z += 1.6) { posts.push([PES.x0 + .2, z], [PES.x1 - .2, z]); }
  for (let x = PES.x0 + .2; x <= PES.x1 - .2; x += 1.6) { if (Math.abs(x) > 1.7) posts.push([x, PES.z1 - .2]); }
  const pm = new THREE.InstancedMesh(postG, woodMat, posts.length), d2 = new Object3D();
  posts.forEach(([x, z], i) => { d2.position.set(x, .8, z); d2.scale.set(1, R(.95, 1.08), 1); d2.updateMatrix(); pm.setMatrixAt(i, d2.matrix); }); pes.add(pm);
  [[PES.x0 + .2, 9.9, .08, .08, 10.4], [PES.x1 - .2, 9.9, .08, .08, 10.4]].forEach(([x, z, , , l]) => { [.55, 1.0].forEach(y => { const r = new Mesh(new THREE.BoxGeometry(.1, .1, l), woodMat); r.position.set(x, y, z); pes.add(r); }); });
  [[-5.4], [5.4]].forEach(([x]) => { [.55, 1.0].forEach(y => { const r = new Mesh(new THREE.BoxGeometry(7.4, .1, .1), woodMat); r.position.set(x - (x < 0 ? .0 : 0) + (x < 0 ? -.1 : .1), y, PES.z1 - .2); pes.add(r); }); });
  [-1.8, 1.8].forEach(x => { const gp = new Mesh(new THREE.CylinderGeometry(.14, .16, 1.9, 12), woodMat); gp.position.set(x, .95, PES.z1 - .2); pes.add(gp); const gl = new Mesh(new THREE.SphereGeometry(.17, 12, 10), new THREE.MeshBasicMaterial({ color: new Color(1, .65, .25).multiplyScalar(3) })); gl.position.set(x, 2.1, PES.z1 - .2); pes.add(gl); });
}

/* ---------- BOSQUE ---------- */
{
  const geo = new THREE.ConeGeometry(1, 1, 40, 8, true); geo.translate(0, .5, 0);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3), v = new Vector3(), c = new Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), t = v.y;
    const k = 1 + .12 * Math.sin(a * 11) * t + .06 * Math.sin(a * 23 + 1); v.x *= k; v.z *= k; v.y += -Math.pow(Math.hypot(v.x, v.z), 2) * .08; p.setXYZ(i, v.x, v.y, v.z);
    const n = fbm(v.x * 6 + 3, v.z * 6 + v.y * 4, 3), w = MathUtils.clamp((t - .35) * 2.4 + (n - .5) * 1.4, 0, 1);
    c.setRGB(.03 + w * .55, .09 + w * .6, .04 + w * .66); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const N = NUM_ARBOLES, layers = 5, im = new THREE.InstancedMesh(geo, S(0xffffff, { vertexColors: true, roughness: .9, side: THREE.DoubleSide, envMapIntensity: .5 }), N * layers);
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .25, 1, 8), S(0x3a2616, { roughness: 1 }), N), d = new Object3D(); let k = 0, n = 0;
  while (n < N) {
    const a = n / N * 6.2832 + R(-.012, .012), r = RING_R + (n % 2 ? 4.5 : 0) + R(-1.2, 1.2), x = RING_C.x + Math.cos(a) * r, z = RING_C.z + Math.sin(a) * r;
    
    const s = R(1.3, 2.4), y = groundY(x, z);
    d.position.set(x, y + .4 * s, z); d.rotation.set(0, 0, 0); d.scale.set(.3 * s, 1.2 * s, .3 * s); d.updateMatrix(); tr.setMatrixAt(n, d.matrix);
    for (let l = 0; l < layers; l++) { const f = l / layers, rad = (2.3 - f * 1.6) * s, hh = (2.2 - f * .4) * s; d.position.set(x, y + (1.0 + f * 2.7) * s, z); d.rotation.set(0, R(0, 6.28), 0); d.scale.set(rad, hh, rad); d.updateMatrix(); im.setMatrixAt(k++, d.matrix); }
    n++;
  }
  scene.add(im, tr);
}
/* ---------- Bastones ---------- */
{
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f8f8f8'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#c1121f';
  for (let i = -64; i < 320; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(64, i + 32); x.lineTo(64, i + 52); x.lineTo(0, i + 20); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mat = P(0xffffff, { map: t, roughness: .2, clearcoat: 1 });
  [[8, 8.5], [-9.5, 9], [11.5, -6], [-12, -6], [3.5, -9.5], [-3, 10.5]].forEach(([x0, z0]) => {
    const cv = new THREE.CurvePath(); cv.add(new THREE.LineCurve3(new Vector3(0, 0, 0), new Vector3(0, 2.2, 0)));
    cv.add(new THREE.CubicBezierCurve3(new Vector3(0, 2.2, 0), new Vector3(0, 2.85, 0), new Vector3(.9, 2.85, 0), new Vector3(.9, 2.3, 0)));
    const m = new Mesh(new THREE.TubeGeometry(cv, 80, .11, 16), mat); m.position.set(x0, groundY(x0, z0) - .05, z0); m.rotation.y = R(0, 6.28); scene.add(m);
  });
}
/* ---------- Nieve ---------- */
const snowLayers = [];
function snowLayer(n, size, speed, op) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { p[i * 3] = R(-65, 65); p[i * 3 + 1] = R(0, 45); p[i * 3 + 2] = R(-65, 65); a[i * 2] = rnd(); a[i * 2 + 1] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uSize: { value: size }, uSpeed: { value: speed }, uOp: { value: op }, uTex: { value: flakeTex }, uPix: { value: renderer.getPixelRatio() }, uC: { value: new Vector3(0, 0, 0) } },
    vertexShader: `attribute vec2 aR; uniform float uT,uSize,uSpeed,uPix; uniform vec3 uC; varying float vA;
    void main(){ vec3 p=position; float sp=uSpeed*(.7+.6*aR.y); p.y=mod(p.y-uT*sp,45.);
      p.x+=sin(uT*.6+aR.x*6.28)*1.2+uT*.5; p.z+=cos(uT*.5+aR.x*6.28)*1.0; p.x=mod(p.x+65.,130.)-65.; p+=uC;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uSize*uPix*(300./-mv.z); gl_Position=projectionMatrix*mv;
      vA=smoothstep(0.,1.5,position.y)*(1.-smoothstep(38.,45.,position.y)); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uOp; varying float vA;
    void main(){ vec4 t=texture2D(uTex,gl_PointCoord); gl_FragColor=vec4(vec3(.92,.95,1.),t.a*uOp*vA); }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.n = n; scene.add(pts); snowLayers.push(pts); return pts;
}
snowLayer(9000, .30, 2.2, .85); snowLayer(3500, .65, 3.0, .8); snowLayer(600, 1.9, 4.0, .35);
const glitter = (() => {
  const n = 5000, p = new Float32Array(n * 3), a = new Float32Array(n);
  for (let i = 0; i < n; i++) { const an = R(0, 6.28), r = Math.sqrt(rnd()) * 50, x = Math.cos(an) * r, z = Math.sin(an) * r; p[i * 3] = x; p[i * 3 + 1] = groundY(x, z) + .04; p[i * 3 + 2] = z; a[i] = rnd(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPix: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aR; uniform float uT,uPix; varying float vA;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float tw=pow(max(0.,sin(uT*(1.5+aR*2.)+aR*100.)),14.); vA=tw; gl_PointSize=(1.5+tw*3.)*uPix*(40./-mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); gl_FragColor=vec4(vec3(.75,.9,1.)*4.,a*vA); }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return pts;
})();
const TR = 400, trailPos = new Float32Array(TR * 3), trailCol = new Float32Array(TR * 3), trailLife = new Float32Array(TR);
const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ size: .35, map: flakeTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); trail.frustumCulled = false; scene.add(trail);
let trailI = 0;
scene.add(sleighGroup);

/* ---------- Post-proceso ---------- */
const rtSamples = DEBIL ? 0 : 4;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { type: THREE.HalfFloatType, samples: rtSamples }));
composer.addPass(new RenderPass(scene, camera));
const bloomRes = DEBIL ? new Vector2(Math.floor(innerWidth * 0.5), Math.floor(innerHeight * 0.5)) : new Vector2(innerWidth, innerHeight);
const bloom = new UnrealBloomPass(bloomRes, DEBIL ? .42 : .6, .6, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- UI base ---------- */
const $ = id => document.getElementById(id);
$('btnRotate').onclick = () => { controls.autoRotate = !controls.autoRotate; };
$('btnBloom').onclick = () => { bloom.enabled = !bloom.enabled; };
$('btnFull').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };
$('rngSnow').oninput = e => { const v = +e.target.value; snowLayers.forEach(l => l.geometry.setDrawRange(0, Math.floor(l.userData.n * v))); };
$('btnLights').onclick = () => { lightsOn = !lightsOn; };
let lightsOn = true;

/* =====================================================================
   FASE 1: DECORA EL ARBOL
   ===================================================================== */
const hideList = scene.children.filter(o => !(o.isLight || o === moon.target || o === sky || o === tree || o.userData.noCast || o === glitter || snowLayers.includes(o)));
const decoGroup = new Group(); scene.add(decoGroup);
const SURF = .3;
const surfPts = []; for (let y = 1.0; y <= TREE_H; y += .25) surfPts.push(new Vector2(prof(y) + SURF, y)); surfPts.push(new Vector2(0, TREE_H + .2));
const treeTarget = new Mesh(new THREE.LatheGeometry(surfPts, 64), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
scene.add(treeTarget);

const COLORS = [['#c1121f', 'Rojo'], ['#7a0c1a', 'Burdeos'], ['#ff7a1a', 'Naranja'], ['#ffc23b', 'Dorado'], ['#fff06a', 'Amarillo'], ['#1f9d4a', 'Verde'], ['#7fe0b0', 'Menta'], ['#14b8c4', 'Turquesa'], ['#2f7de1', 'Azul'], ['#142a73', 'Marino'], ['#8e44d6', 'Morado'], ['#ff6ab0', 'Rosado'], ['#f4f4f8', 'Blanco'], ['#c9ced6', 'Plateado'], ['#2b2b30', 'Negro']];
const CATS = {
  bolas: [['ball', 'Bola lisa', '🔴'], ['ball_stripes', 'Rayas', '🏀'], ['ball_dots', 'Lunares', '⚪'], ['ball_zig', 'Zigzag', '🟣'], ['teardrop', 'Gota', '💧']],
  adornos: [['star', 'Estrella', '⭐'], ['heart', 'Corazón', '❤️'], ['bell', 'Campana', '🔔'], ['cane', 'Bastón', '🍭'], ['snowflake', 'Copo', '❄️'], ['ginger', 'Galleta', '🍪'], ['icicle', 'Carámbano', '🧊'], ['pinecone', 'Piña', '🌰'], ['bow', 'Moño', '🎀'], ['gift', 'Regalito', '🎁'], ['hat', 'Gorro', '🎅'], ['snowman', 'Muñeco', '⛄']],
  luces: [['lights', 'Tira de luces', '💡'], ['lightring', 'Aro de luces', '✨']],
  guirnaldas: [['garland', 'Perlas', '📿'], ['tinsel', 'Oropel', '🧶'], ['popcorn', 'Palomitas', '🍿']],
  punta: [['top_star', 'Estrella', '🌟'], ['top_angel', 'Ángel', '👼'], ['top_snow', 'Copo', '❄️'], ['top_bow', 'Moño', '🎀']]
};
const CAT_NAMES = { bolas: 'Bolas', adornos: 'Adornos', luces: 'Luces', guirnaldas: 'Guirnaldas', punta: 'Punta' };
const FINISHES = [['glossy', 'Brillante'], ['mate', 'Mate'], ['metal', 'Metálico'], ['glitter', 'Glitter']];
const WORLD = ['lights', 'lightring', 'garland', 'tinsel', 'popcorn'];

const matCache = new Map();
function finishMat(col, finish) {
  const key = col + finish; if (matCache.has(key)) return matCache.get(key);
  const c = new Color(col); let m;
  if (finish === 'mate') m = S(c, { roughness: .85, bumpMap: feltBump, bumpScale: .5 });
  else if (finish === 'metal') m = P(c, { metalness: 1, roughness: .12, envMapIntensity: 1.8, clearcoat: 1 });
  else if (finish === 'glitter') m = P(c, { metalness: .9, roughness: .35, bumpMap: furBump, bumpScale: 4, envMapIntensity: 2.2, emissive: c, emissiveIntensity: .1 });
  else m = P(c, { metalness: .15, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6 });
  matCache.set(key, m); return m;
}
const patCache = new Map();
function patternTex(col, kind) {
  const key = col + kind; if (patCache.has(key)) return patCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ffffff'; x.strokeStyle = '#ffffff'; x.lineWidth = 14;
  if (kind === 'ball_stripes') for (let i = 20; i < 256; i += 64) x.fillRect(0, i, 256, 24);
  if (kind === 'ball_dots') for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + (j % 2) * 16 + 12, j * 44 + 22, 8, 0, 7); x.fill(); }
  if (kind === 'ball_zig') for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 16; i++) { const px = i * 16, py = 30 + k * 64 + (i % 2 ? 16 : -16); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; patCache.set(key, t); return t;
}
const caneCache = new Map();
function caneTex(col) {
  if (caneCache.has(col)) return caneCache.get(col);
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#f8f8f8'; x.fillRect(0, 0, 128, 64); x.fillStyle = col;
  for (let i = -64; i < 160; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 48, 64); x.lineTo(i + 32, 64); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 1); caneCache.set(col, t); return t;
}
const flakeDecoTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.lineWidth = 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -118); x.stroke(); x.lineWidth = 6; [48, 84].forEach(d => { x.beginPath(); x.moveTo(0, -d); x.lineTo(30, -d - 30); x.moveTo(0, -d); x.lineTo(-30, -d - 30); x.stroke(); }); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const tinselBump = (() => { const t = new THREE.CanvasTexture(furC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 2); return t; })();
const lightMats = new Map();
function lightMat(col) {
  if (!lightMats.has(col)) { const m = new THREE.MeshBasicMaterial({ color: new Color(col) }); m.userData.base = new Color(col); m.userData.ph = lightMats.size * 1.7; lightMats.set(col, m); }
  return lightMats.get(col);
}
const MULTI = ['#ff3a3a', '#ffc04a', '#4aa8ff', '#59ff7a', '#ff6ad5', '#fff0c8'];
const wireM = S(0x0b2a14, { roughness: .6 });
const socketG = new THREE.CylinderGeometry(.022, .03, .06, 8);

const B = {};
function addHook(g, y = 0) { const cap = new Mesh(capG, goldM); cap.position.y = y - .035; g.add(cap); const hk = new Mesh(hookG, goldM); hk.position.y = y + .02; g.add(hk); }
const ballB = kind => spec => {
  const g = new Group(), r = .2 * spec.s;
  const m = kind === 'ball' ? finishMat(spec.c, spec.f) : P(0xffffff, { map: patternTex(spec.c, kind), roughness: .1, clearcoat: 1, envMapIntensity: 1.4 });
  const b = new Mesh(sphG, m); b.scale.setScalar(r); b.position.y = -r - .06; g.add(b); addHook(g); return g;
};
B.ball = ballB('ball'); B.ball_stripes = ballB('ball_stripes'); B.ball_dots = ballB('ball_dots'); B.ball_zig = ballB('ball_zig');
B.teardrop = spec => {
  const g = new Group(), r = .15 * spec.s, h = r * 3.2, pts = [];
  for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push(new Vector2(Math.max(.001, r * Math.sin(Math.PI * Math.pow(t, .7))), t * h)); }
  const m = new Mesh(new THREE.LatheGeometry(pts, 40), finishMat(spec.c, spec.f)); m.position.y = -h - .06; g.add(m); addHook(g); return g;
};
function starShape(R0, r0, n = 5) { const sh = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r0 : R0; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh; }
B.star = spec => {
  const g = new Group(), R0 = .24 * spec.s;
  const geo = new THREE.ExtrudeGeometry(starShape(R0, R0 * .45), { depth: R0 * .25, bevelEnabled: true, bevelThickness: R0 * .1, bevelSize: R0 * .06, bevelSegments: 4 }); geo.translate(0, 0, -R0 * .125);
  const m = new Mesh(geo, finishMat(spec.c, spec.f)); m.position.y = -R0 - .06; g.add(m); addHook(g); return g;
};
B.heart = spec => {
  const g = new Group(), k = .32 * spec.s, sh = new THREE.Shape();
  sh.moveTo(0, -.5); sh.bezierCurveTo(-.1, -.38, -.55, -.1, -.55, .18); sh.bezierCurveTo(-.55, .45, -.2, .52, 0, .3); sh.bezierCurveTo(.2, .52, .55, .45, .55, .18); sh.bezierCurveTo(.55, -.1, .1, -.38, 0, -.5);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .18, bevelEnabled: true, bevelThickness: .07, bevelSize: .05, bevelSegments: 5, curveSegments: 24 }); geo.translate(0, 0, -.09); geo.scale(k, k, k);
  const m = new Mesh(geo, finishMat(spec.c, spec.f)); m.position.y = -.06 - .46 * k; g.add(m); addHook(g); return g;
};
B.bell = spec => {
  const g = new Group(), k = spec.s * 1.2, pts = [[0, 0], [.05, -.01], [.08, -.05], [.11, -.12], [.15, -.2], [.2, -.27], [.23, -.3], [.22, -.32], [.19, -.31]].map(a => new Vector2(a[0] * k, a[1] * k));
  const bm = finishMat(spec.c, 'metal').clone(); bm.side = THREE.DoubleSide;
  const m = new Mesh(new THREE.LatheGeometry(pts, 40), bm); m.position.y = -.06; g.add(m);
  const cl = new Mesh(new THREE.SphereGeometry(.04 * k, 16, 12), goldM); cl.position.y = -.06 - .31 * k; g.add(cl); addHook(g); return g;
};
B.cane = spec => {
  const g = new Group(), k = .55 * spec.s, cv = new THREE.CurvePath();
  cv.add(new THREE.LineCurve3(new Vector3(0, -1, 0), new Vector3(0, -.15, 0)));
  cv.add(new THREE.CubicBezierCurve3(new Vector3(0, -.15, 0), new Vector3(0, .2, 0), new Vector3(.5, .2, 0), new Vector3(.5, -.15, 0)));
  const m = new Mesh(new THREE.TubeGeometry(cv, 60, .07, 12), P(0xffffff, { map: caneTex(spec.c), roughness: .2, clearcoat: 1 }));
  m.scale.setScalar(k); m.position.set(-.25 * k, -.1 * k, 0); g.add(m); return g;
};
B.snowflake = spec => {
  const g = new Group(), sz = .55 * spec.s;
  const m = new Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshBasicMaterial({ map: flakeDecoTex, alphaTest: .4, side: THREE.DoubleSide, color: new Color(spec.c).multiplyScalar(1.6) }));
  m.position.y = -.06 - sz / 2; g.add(m); addHook(g); return g;
};
B.ginger = spec => {
  const g = new Group(), k = .5 * spec.s, inner = new Group(), dough = S(0xb06a2c, { roughness: .9, bumpMap: furBump, bumpScale: 2 }), ic = S(0xffffff, { roughness: .6 }), bt = S(spec.c, { roughness: .3 });
  const part = (geo, mat, x, y, rz = 0) => { const me = new Mesh(geo, mat); me.position.set(x, y, 0); me.rotation.z = rz; me.scale.z = .35; inner.add(me); return me; };
  part(new THREE.CapsuleGeometry(.17, .3, 8, 20), dough, 0, 0); part(new THREE.SphereGeometry(.17, 24, 18), dough, 0, .4);
  [-1, 1].forEach(s => { part(new THREE.CapsuleGeometry(.07, .28, 8, 14), dough, s * .3, .1, s * -1.2); part(new THREE.CapsuleGeometry(.08, .3, 8, 14), dough, s * .1, -.36, s * .15); });
  [[0, .08], [0, -.08]].forEach(([x, y]) => { const b = new Mesh(new THREE.SphereGeometry(.035, 12, 10), bt); b.position.set(x, y, .07); inner.add(b); });
  [-1, 1].forEach(s => { const e = new Mesh(new THREE.SphereGeometry(.02, 10, 8), S(0x1a1008)); e.position.set(s * .06, .44, .06); inner.add(e); });
  const sm = new Mesh(new THREE.TorusGeometry(.07, .012, 8, 20, Math.PI), ic); sm.position.set(0, .36, .06); sm.rotation.z = Math.PI; inner.add(sm);
  inner.scale.setScalar(k); inner.position.y = -.06 - .57 * k; g.add(inner); addHook(g); return g;
};
B.icicle = spec => {
  const g = new Group(), h = .9 * spec.s, r = .07 * spec.s, geo = new THREE.ConeGeometry(r, h, 16, 1); geo.rotateX(Math.PI);
  const m = new Mesh(geo, P(spec.c, { transparent: true, opacity: .75, roughness: .03, clearcoat: 1, envMapIntensity: 2.2 })); m.position.y = -.06 - h / 2; g.add(m); addHook(g); return g;
};
B.pinecone = spec => {
  const g = new Group(), r = .16 * spec.s, m = new Mesh(lumpy(1, 32, .35, 5), S(0x6b4423, { roughness: .95, bumpMap: barkBump, bumpScale: 5 }));
  m.scale.set(r * .8, r * 1.3, r * .8); m.position.y = -.05 - r * 1.3; g.add(m); addHook(g); return g;
};
function makeBow(col, k) {
  const g = new Group(), m = P(col, { roughness: .3, clearcoat: .6, sheen: 1, sheenColor: new Color(0xffffff) });
  [-1, 1].forEach(s => { const l = new Mesh(new THREE.TorusGeometry(.13 * k, .04 * k, 16, 40), m); l.scale.set(1, 1.3, .55); l.position.set(s * .14 * k, 0, 0); l.rotation.z = s * -1.1; g.add(l);
    const t = new Mesh(new RoundedBoxGeometry(.07 * k, .32 * k, .02 * k, 3, .008 * k), m); t.position.set(s * .05 * k, -.22 * k, 0); t.rotation.z = s * .22; g.add(t); });
  g.add(new Mesh(new THREE.SphereGeometry(.06 * k, 20, 16), m)); return g;
}
B.bow = spec => { const g = new Group(), b = makeBow(spec.c, spec.s * 1.4); b.position.y = -.06 - .12 * spec.s * 1.4; g.add(b); addHook(g); return g; };
B.gift = spec => {
  const g = new Group(), w = .24 * spec.s, bx = new Mesh(new RoundedBoxGeometry(w, w, w, 4, .015), P(spec.c, { roughness: .4, clearcoat: .5 })), rm = P(0xffffff, { roughness: .3, clearcoat: .6 });
  bx.position.y = -.08 - w / 2; g.add(bx);
  const r1 = new Mesh(new RoundedBoxGeometry(w + .01, w + .01, w * .18, 3, .008), rm); r1.position.y = bx.position.y; g.add(r1);
  const r2 = new Mesh(new RoundedBoxGeometry(w * .18, w + .01, w + .01, 3, .008), rm); r2.position.y = bx.position.y; g.add(r2);
  const b = makeBow(0xffffff, spec.s * .55); b.position.y = -.08 + .015; g.add(b); addHook(g); return g;
};
B.hat = spec => {
  const g = new Group(), r = .13 * spec.s, h = .32 * spec.s, hm = feltMat(spec.c), w = furMat(0xf6f6f8);
  const c = new Mesh(new THREE.ConeGeometry(r, h, 32), hm); c.position.y = -.06 - h / 2; g.add(c);
  const rim = new Mesh(new THREE.TorusGeometry(r, .03 * spec.s, 12, 32), w); rim.rotation.x = Math.PI / 2; rim.position.y = -.06 - h; g.add(rim);
  const pm = new Mesh(new THREE.SphereGeometry(.035 * spec.s, 16, 12), w); pm.position.y = -.06; g.add(pm); addHook(g, .03); return g;
};
B.snowman = spec => {
  const g = new Group(), k = spec.s * 1.2, y1 = -.1 - .055 * k;
  [[.055, y1], [.075, y1 - .11 * k], [.1, y1 - .26 * k]].forEach(([r, y]) => { const s = new Mesh(new THREE.SphereGeometry(r * k, 24, 18), snowMatObj); s.position.y = y; g.add(s); });
  const cn = new Mesh(new THREE.ConeGeometry(.012 * k, .06 * k, 8), S(0xff7a1a)); cn.rotation.x = Math.PI / 2; cn.position.set(0, y1, .06 * k); g.add(cn);
  const sc = new Mesh(new THREE.TorusGeometry(.06 * k, .016 * k, 8, 20), feltMat(spec.c)); sc.rotation.x = Math.PI / 2; sc.position.y = y1 - .05 * k; g.add(sc);
  addHook(g); return g;
};
const RING_OFF = .33;
function ringPts(y0, th0, th1, n, sag, swag) {
  const pts = []; for (let i = 0; i <= n; i++) { const f = i / n, th = th0 + (th1 - th0) * f, y = y0 - Math.abs(Math.sin(f * Math.PI * swag)) * sag, r = prof(y) + RING_OFF; pts.push(new Vector3(Math.cos(th) * r, y, Math.sin(th) * r)); }
  return pts;
}
function worldPath(spec, closedN, sag, swag, openArc) {
  const th = Math.atan2(spec.p[2], spec.p[0]), y = spec.p[1], r = prof(y) + RING_OFF, ring = spec.k !== 'lights';
  let pts = ring ? ringPts(y, 0, Math.PI * 2, closedN, sag, swag) : ringPts(y, th - openArc / r, th + openArc / r, 40, sag, 1);
  if (ring) pts = pts.slice(0, -1); return { pts, ring };
}
const curveOf = (pts, ring) => new THREE.CatmullRomCurve3(pts, ring);
B.lights = B.lightring = spec => {
  const g = new Group(), ring = spec.k === 'lightring', { pts } = worldPath(spec, 160, .3, 5, 1.3);
  const cv = curveOf(pts, ring); g.add(new Mesh(new THREE.TubeGeometry(cv, pts.length * 2, .012, 6, ring), wireM));
  const nb = ring ? 40 : 8;
  for (let i = 0; i < nb; i++) {
    const p = cv.getPointAt(ring ? i / nb : (i + .5) / nb), col = spec.c === 'multi' ? MULTI[i % 6] : spec.c, b = new Mesh(bulbGeo, lightMat(col)); b.scale.setScalar(1.25); b.position.copy(p).add(new Vector3(0, -.06, 0)); g.add(b);
    const sk = new Mesh(socketG, wireM); sk.position.copy(p).add(new Vector3(0, -.015, 0)); g.add(sk);
  }
  return g;
};
B.garland = spec => {
  const g = new Group(), { pts } = worldPath(spec, 200, .35, 4, 0), cv = curveOf(pts, true), m = finishMat(spec.c, 'metal');
  g.add(new Mesh(new THREE.TubeGeometry(cv, 400, .04, 8, true), m));
  const bg = new THREE.SphereGeometry(.09, 20, 14);
  for (let i = 0; i < 48; i++) { const b = new Mesh(bg, finishMat(i % 2 ? spec.c : '#f4f4f8', 'metal')); b.position.copy(cv.getPointAt(i / 48)); g.add(b); }
  return g;
};
B.tinsel = spec => {
  const g = new Group(), { pts } = worldPath(spec, 200, .3, 3, 0), cv = curveOf(pts, true);
  g.add(new Mesh(new THREE.TubeGeometry(cv, 500, .11, 14, true), P(spec.c, { metalness: 1, roughness: .35, bumpMap: tinselBump, bumpScale: 12, envMapIntensity: 2, emissive: new Color(spec.c), emissiveIntensity: .12 })));
  return g;
};
B.popcorn = spec => {
  const g = new Group(), { pts } = worldPath(spec, 200, .3, 4, 0), cv = curveOf(pts, true);
  g.add(new Mesh(new THREE.TubeGeometry(cv, 300, .008, 5, true), S(0x5a4a3a)));
  const pg = new THREE.IcosahedronGeometry(1, 1), pm = S(0xfff4d6, { roughness: .9, bumpMap: furBump, bumpScale: 3 }), pm2 = S(0xf3d9a0, { roughness: .9 });
  for (let i = 0; i < 110; i++) { const b = new Mesh(pg, i % 7 ? pm : pm2), s = R(.045, .075); b.scale.set(s, s * R(.8, 1.1), s); b.position.copy(cv.getPointAt(i / 110)); b.rotation.set(R(0, 3), R(0, 3), 0); g.add(b); }
  return g;
};
const TOPY = TREE_H - .25;
B.top_star = spec => {
  const g = new Group(), R0 = .8, geo = new THREE.ExtrudeGeometry(starShape(R0, R0 * .42), { depth: .22, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 6 }); geo.translate(0, 0, -.11);
  const m = new Mesh(geo, P(spec.c, { metalness: .9, roughness: .2, emissive: new Color(spec.c), emissiveIntensity: .9 })); m.position.y = TOPY + R0 * .7; g.add(m); g.userData.spin = m; return g;
};
B.top_snow = spec => {
  const g = new Group(), m = new Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: flakeDecoTex, alphaTest: .4, side: THREE.DoubleSide, color: new Color(spec.c).multiplyScalar(2) }));
  m.position.y = TOPY + .75; g.add(m); g.userData.spin = m; return g;
};
B.top_bow = spec => { const g = new Group(), b = makeBow(spec.c, 4.2); b.position.y = TOPY + .55; g.add(b); return g; };
B.top_angel = spec => {
  const g = new Group(), white = P(0xf6f2ea, { roughness: .5, sheen: 1, sheenColor: new Color(0xffffff) });
  const pts = [[0, 0], [.42, 0], [.34, .35], [.22, .75], [.12, .95], [0, .98]].map(a => new Vector2(a[0], a[1])), body = new Mesh(new THREE.LatheGeometry(pts, 48), white); body.position.y = TOPY - .1; g.add(body);
  const hd = new Mesh(new THREE.SphereGeometry(.17, 24, 18), skinMat); hd.position.y = TOPY + 1.1; g.add(hd);
  [-1, 1].forEach(s => { const w = new Mesh(new THREE.SphereGeometry(1, 32, 20), white); w.scale.set(.55, .9, .1); w.position.set(s * .4, TOPY + .85, -.15); w.rotation.z = s * -.45; g.add(w); });
  const halo = new Mesh(new THREE.TorusGeometry(.17, .015, 10, 40), new THREE.MeshBasicMaterial({ color: new Color(1, .8, .3).multiplyScalar(3) })); halo.rotation.x = Math.PI / 2; halo.position.y = TOPY + 1.45; g.add(halo);
  return g;
};

const sel = { k: 'ball', c: '#c1121f', f: 'glossy', s: 1, erase: false, cat: 'bolas' };
const decos = [], popping = [];
const isTop = k => k.startsWith('top_');
function buildDeco(spec) { const g = B[spec.k](spec); if (!WORLD.includes(spec.k) && !isTop(spec.k)) { g.position.set(...spec.p); g.rotation.y = spec.ry || 0; } return g; }
function saveDecos() { try { localStorage.setItem('xmasDecos3', JSON.stringify(decos.map(d => d.spec))); } catch (e) { } }
function addDeco(spec, anim = true, save = true) {
  if (anim && window.NavidadSonidos) window.NavidadSonidos.campana();
  if (isTop(spec.k)) for (let i = decos.length - 1; i >= 0; i--) if (isTop(decos[i].spec.k)) { decoGroup.remove(decos[i].g); decos.splice(i, 1); }
  const g = buildDeco(spec);
  g.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  decoGroup.add(g); decos.push({ spec, g });
  if (anim && !WORLD.includes(spec.k) && !isTop(spec.k)) { g.scale.setScalar(.05); popping.push({ g, t: 0 }); }
  if (save) saveDecos(); updateGoals();
}
function removeDeco(root) { const i = decos.findIndex(d => d.g === root); if (i >= 0) { decoGroup.remove(root); decos.splice(i, 1); saveDecos(); updateGoals(); } }

const gameEl = document.createElement('div'); gameEl.id = 'game';
gameEl.innerHTML = `
<div id="gTitle"><h2>🎄 Decora tu árbol</h2><p>Elige una decoración y haz clic en el árbol · arrastra para girar · rueda para acercar</p></div>
<div id="goals"></div>
<div id="gTools">
  <button id="gUndo">↩️ Deshacer</button><button id="gErase">🗑️ Borrar</button><button id="gAuto">🎲 Auto-decorar</button><button id="gClear">🧹 Limpiar</button>
  <button id="gDone" class="primary" disabled>🎅 ¡Terminar árbol!</button><a id="gSkip">Saltar →</a>
</div>
<div id="palette"><div id="tabs"></div><div id="items"></div><div id="colors"></div>
<div id="opts"><span id="finishes"></span><label>Tamaño <input id="rngSize" type="range" min=".6" max="1.8" step=".1" value="1"></label></div></div>`;
document.body.appendChild(gameEl);
const flashEl = document.createElement('div'); flashEl.id = 'flash'; document.body.appendChild(flashEl);

function renderPalette() {
  const tabs = $('tabs'); tabs.innerHTML = '';
  Object.keys(CATS).forEach(c => { const b = document.createElement('button'); b.textContent = CAT_NAMES[c]; b.className = sel.cat === c ? 'on' : ''; b.onclick = () => { sel.cat = c; renderPalette(); }; tabs.appendChild(b); });
  const items = $('items'); items.innerHTML = '';
  CATS[sel.cat].forEach(([k, n, e]) => {
    const b = document.createElement('button'); b.className = 'item' + (sel.k === k && !sel.erase ? ' on' : ''); b.innerHTML = `<span>${e}</span><small>${n}</small>`;
    b.onclick = () => { if (isTop(k)) { addDeco({ k, c: sel.c, f: sel.f, s: 1 }); return; } sel.k = k; sel.erase = false; $('gErase').classList.remove('on'); removeGhost(); renderPalette(); };
    items.appendChild(b);
  });
  const cols = $('colors'); cols.innerHTML = '';
  COLORS.forEach(([h, n]) => { const b = document.createElement('button'); b.className = 'sw' + (sel.c === h ? ' on' : ''); b.style.background = h; b.title = n; b.onclick = () => { sel.c = h; removeGhost(); renderPalette(); }; cols.appendChild(b); });
  if (sel.cat === 'luces') { const b = document.createElement('button'); b.className = 'sw multi' + (sel.c === 'multi' ? ' on' : ''); b.title = 'Multicolor'; b.onclick = () => { sel.c = 'multi'; removeGhost(); renderPalette(); }; cols.appendChild(b); }
  const ci = document.createElement('input'); ci.type = 'color'; ci.value = /^#/.test(sel.c) ? sel.c : '#ffffff'; ci.oninput = () => { sel.c = ci.value; removeGhost(); }; cols.appendChild(ci);
  const fin = $('finishes'); fin.innerHTML = '';
  FINISHES.forEach(([f, n]) => { const b = document.createElement('button'); b.textContent = n; b.className = sel.f === f ? 'on' : ''; b.onclick = () => { sel.f = f; removeGhost(); renderPalette(); }; fin.appendChild(b); });
}
const GOALS = [['Bolas', 'bolas', 10], ['Adornos', 'adornos', 5], ['Luces', 'luces', 1], ['Guirnaldas', 'guir', 1], ['Punta', 'punta', 1]];
function updateGoals() {
  const cnt = { bolas: 0, adornos: 0, luces: 0, guir: 0, punta: 0 };
  decos.forEach(({ spec: { k } }) => {
    if (CATS.bolas.some(a => a[0] === k)) cnt.bolas++; else if (CATS.adornos.some(a => a[0] === k)) cnt.adornos++;
    else if (CATS.luces.some(a => a[0] === k)) cnt.luces++; else if (CATS.guirnaldas.some(a => a[0] === k)) cnt.guir++; else if (isTop(k)) cnt.punta++;
  });
  let ok = true, html = `<b>Objetivos</b>`;
  GOALS.forEach(([n, key, need]) => { const d = cnt[key] >= need; ok = ok && d; html += `<div class="${d ? 'ok' : ''}">${d ? '✅' : '⬜'} ${n}: ${Math.min(cnt[key], need)}/${need}${cnt[key] > need ? ' (+' + (cnt[key] - need) + ')' : ''}</div>`; });
  html += `<small>Total: ${decos.length} decoraciones</small>`;
  $('goals').innerHTML = html; $('gDone').disabled = !ok;
}
const ray = new THREE.Raycaster(), ndc = new Vector2(), cvs = renderer.domElement;
let mode = 'game', ghost = null, ghostKey = '', ghostY = 0, ghostTh = 0, down = null;
function setRay(e) { const r = cvs.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function hitTree(e) {
  setRay(e); const h = ray.intersectObject(treeTarget, false)[0];
  if (!h || h.point.y < 1.5 || h.point.y > TREE_H - .3) return null;
  const n = new Vector3(h.point.x, 0, h.point.z).normalize(); return { p: h.point.clone().add(n.clone().multiplyScalar(.04)), n };
}
function specFromHit(h) { return { k: sel.k, c: sel.c, f: sel.f, s: sel.s, p: [h.p.x, h.p.y, h.p.z], ry: Math.atan2(h.n.x, h.n.z) }; }
function removeGhost() { if (ghost) { ghost.parent && ghost.parent.remove(ghost); ghost = null; ghostKey = ''; } }
function makeGhost(g) { const ls = []; g.traverse(o => { if (o.isMesh || o.isSprite) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity ?? 1, .55); o.material.depthWrite = false; o.castShadow = false; o.raycast = () => { }; } if (o.isLight) ls.push(o); }); ls.forEach(l => l.parent.remove(l)); return g; }
function updateGhost(e) {
  if (e.buttons || sel.erase) { removeGhost(); return; }
  const h = hitTree(e); if (!h) { removeGhost(); return; }
  const spec = specFromHit(h), key = [spec.k, spec.c, spec.f, spec.s].join('|'), th = Math.atan2(h.p.z, h.p.x);
  if (WORLD.includes(spec.k)) {
    if (!ghost || key !== ghostKey || Math.abs(h.p.y - ghostY) > .12 || Math.abs(th - ghostTh) > .2) { removeGhost(); ghost = makeGhost(buildDeco(spec)); scene.add(ghost); ghostKey = key; ghostY = h.p.y; ghostTh = th; }
  } else {
    if (!ghost || key !== ghostKey) { removeGhost(); ghost = makeGhost(buildDeco(spec)); scene.add(ghost); ghostKey = key; }
    ghost.position.copy(h.p); ghost.rotation.y = spec.ry;
  }
}
function handleClick(e) {
  if (sel.erase) { setRay(e); const hit = ray.intersectObjects(decoGroup.children, true)[0]; if (!hit) return; let o = hit.object; while (o.parent && o.parent !== decoGroup) o = o.parent; removeDeco(o); return; }
  const h = hitTree(e); if (!h) return; addDeco(specFromHit(h)); removeGhost();
}
$('rngSize').oninput = e => { sel.s = +e.target.value; removeGhost(); };
$('gUndo').onclick = () => { const d = decos.pop(); if (d) { decoGroup.remove(d.g); saveDecos(); updateGoals(); } };
$('gErase').onclick = () => { sel.erase = !sel.erase; $('gErase').classList.toggle('on', sel.erase); cvs.style.cursor = sel.erase ? 'not-allowed' : 'crosshair'; removeGhost(); renderPalette(); };
$('gClear').onclick = () => { if (decos.length && confirm('¿Quitar todas las decoraciones?')) { decos.splice(0).forEach(d => decoGroup.remove(d.g)); saveDecos(); updateGoals(); } };
$('gAuto').onclick = () => {
  const kinds = ['ball', 'ball', 'ball', 'ball_stripes', 'ball_dots', 'ball_zig', 'teardrop', 'star', 'heart', 'bell', 'cane', 'snowflake', 'ginger', 'icicle', 'pinecone', 'bow', 'gift', 'hat', 'snowman'], fins = ['glossy', 'mate', 'metal', 'glitter'];
  for (let i = 0; i < 70; i++) { const y = R(2.2, 12.4), th = R(0, 6.28), r = prof(y) + SURF + .04, cx = Math.cos(th), sz = Math.sin(th); addDeco({ k: kinds[Math.floor(R(0, kinds.length))], c: COLORS[Math.floor(R(0, COLORS.length))][0], f: fins[Math.floor(R(0, 4))], s: R(.8, 1.4), p: [cx * r, y, sz * r], ry: Math.atan2(cx, sz) }, true, false); }
  [3.2, 6, 8.8, 11].forEach((y, i) => addDeco({ k: 'lightring', c: i % 2 ? 'multi' : '#ffd9a0', s: 1, p: [prof(y), y, 0] }, false, false));
  [4.4, 7.4, 10].forEach((y, i) => addDeco({ k: ['garland', 'tinsel', 'popcorn'][i], c: ['#ffc23b', '#c1121f', '#f4f4f8'][i], s: 1, p: [prof(y), y, 0] }, false, false));
  addDeco({ k: ['top_star', 'top_angel', 'top_snow', 'top_bow'][Math.floor(R(0, 4))], c: '#ffc23b', s: 1 }, false, false); saveDecos();
};
$('gDone').onclick = () => setMode('scene'); $('gSkip').onclick = () => setMode('scene');

/* =====================================================================
   FASE 2: PESEBRE (se abre al tocar la casa)
   ===================================================================== */
const skinCols = { light: 0xf0b79b, mid: 0xd9a07a, dark: 0x6e4228 };
function makeFigure(o) {
  const g = new Group(), robe = feltMat(o.robe), skin = S(o.skin || skinCols.light, { roughness: .6, envMapIntensity: .4 }), hairM = furMat(o.hair || 0x3a2a1a);
  const rp = [[0, 0], [.44, 0], [.42, .08], [.35, .6], [.29, 1.0], [.24, 1.22], [.15, 1.36], [0, 1.4]].map(a => new Vector2(a[0], a[1]));
  g.add(new Mesh(new THREE.LatheGeometry(rp, 48), robe));
  const belt = new Mesh(new THREE.TorusGeometry(.31, .03, 10, 36), S(o.belt || 0x5a3b1c, { roughness: .6 })); belt.rotation.x = Math.PI / 2; belt.position.y = .85; g.add(belt);
  [-1, 1].forEach(s => { const a = new Mesh(new THREE.CapsuleGeometry(.07, .42, 8, 14), robe); a.position.set(s * .27, 1.08, .1); a.rotation.set(-.9, 0, s * .2); g.add(a); const h = new Mesh(new THREE.SphereGeometry(.06, 16, 12), skin); h.position.set(s * .2, .88, .34); g.add(h); });
  const head = new Mesh(new THREE.SphereGeometry(.17, 28, 20), skin); head.position.y = 1.56; g.add(head);
  const nose = new Mesh(new THREE.SphereGeometry(.035, 12, 10), skin); nose.position.set(0, 1.54, .17); g.add(nose);
  [-1, 1].forEach(s => { const e = new Mesh(new THREE.SphereGeometry(.018, 10, 8), S(0x080808, { roughness: .1 })); e.position.set(s * .06, 1.6, .15); g.add(e); });
  if (o.hair !== null) { const hr = new Mesh(new THREE.SphereGeometry(.18, 24, 16, 0, 6.28, 0, 1.55), hairM); hr.position.set(0, 1.58, -.015); g.add(hr); }
  if (o.beard) { const b = makeBeard(400, .13, .3, hairM, .018); b.position.set(0, 1.5, .02); g.add(b); }
  const hw = o.head;
  if (hw === 'veil' || hw === 'hood') {
    const vm = feltMat(o.veil || o.robe); vm.side = THREE.DoubleSide;
    const v = new Mesh(new THREE.SphereGeometry(.21, 28, 20, 0, 6.28, 0, 2.1), vm); v.scale.set(1.05, 1.2, 1.15); v.position.set(0, 1.58, -.03); g.add(v);
    const dr = new Mesh(new THREE.CylinderGeometry(.2, .5, 1.2, 28, 1, true, Math.PI * .55, Math.PI * .9), vm); dr.position.set(0, 1.0, -.02); g.add(dr);
  }
  if (hw === 'crown') { const cm = goldM.clone(); cm.side = THREE.DoubleSide; const c = new Mesh(new THREE.CylinderGeometry(.17, .19, .12, 24, 1, true), cm); c.position.y = 1.76; g.add(c); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, sp = new Mesh(new THREE.ConeGeometry(.03, .1, 8), goldM); sp.position.set(Math.sin(a) * .18, 1.86, Math.cos(a) * .18); g.add(sp); } }
  if (hw === 'cap') { const c = new Mesh(new THREE.SphereGeometry(.19, 24, 16, 0, 6.28, 0, 1.4), feltMat(o.veil || 0x6b4a2b)); c.position.set(0, 1.6, -.01); g.add(c); }
  if (o.cape) { const cm = feltMat(o.cape); cm.side = THREE.DoubleSide; const c = new Mesh(new THREE.CylinderGeometry(.44, .54, 1.25, 28, 1, true, Math.PI * .6, Math.PI * .8), cm); c.position.y = .72; g.add(c); }
  if (o.staff) { const st = new Mesh(new THREE.CylinderGeometry(.025, .032, 2.0, 10), S(0x5a3b1c, { roughness: .9 })); st.position.set(.42, 1.0, .32); g.add(st); const cu = new Mesh(new THREE.TorusGeometry(.1, .025, 8, 20, Math.PI * 1.5), S(0x5a3b1c)); cu.position.set(.42, 2.05, .32); cu.rotation.y = Math.PI / 2; g.add(cu); }
  if (o.gift) { const b = new Mesh(new RoundedBoxGeometry(.24, .2, .24, 3, .03), P(o.gift, { metalness: .8, roughness: .25, envMapIntensity: 1.5 })); b.position.set(0, .98, .44); g.add(b); const lid = new Mesh(new RoundedBoxGeometry(.26, .06, .26, 3, .02), goldM); lid.position.set(0, 1.11, .44); g.add(lid); }
  return g;
}
function makeQuad(o) {
  const g = new Group(), fur = furMat(o.color), pale = furMat(o.pale || o.color), dark = S(o.dark || 0x1a1410, { roughness: .5 }), H = o.h, L = o.len, r = o.r;
  if (o.wool) { const b = new Mesh(lumpy(1, 28, .3, o.seed || 3), furMat(0xf3efe6)); b.scale.set(r * 1.15, r, L * .62); b.position.y = H; g.add(b); }
  else { const t = new Mesh(new THREE.CapsuleGeometry(r, L, 12, 28), fur); t.rotation.x = Math.PI / 2; t.position.y = H; g.add(t); const bl = new Mesh(new THREE.SphereGeometry(r * .9, 20, 14), pale); bl.scale.set(1, .6, 1.7); bl.position.y = H - r * .45; g.add(bl); }
  if (o.spots) for (let i = 0; i < 7; i++) { const a = R(0, 6.28), sp = new Mesh(new THREE.SphereGeometry(1, 12, 10), S(0x1a1612, { roughness: 1 })); sp.scale.set(r * .3, r * .3, r * .3); sp.position.set(Math.cos(a) * r * .88, H + Math.sin(a) * r * .88, R(-L / 2, L / 2)); g.add(sp); }
  if (o.hump) { const h = new Mesh(new THREE.SphereGeometry(1, 20, 14), fur); h.scale.set(r * .8, r * .95, r * .85); h.position.set(0, H + r * .85, -L * .05); g.add(h); }
  const phi = o.phi, nl = o.neck, rn = r * .42, dir = new Vector3(0, Math.cos(phi), Math.sin(phi)), S0 = new Vector3(0, H + r * .3, L * .5 + (o.wool ? 0 : r * .3));
  const neck = new Mesh(new THREE.CapsuleGeometry(rn, nl, 8, 16), o.wool ? dark : fur); neck.position.copy(S0).add(dir.clone().multiplyScalar(nl / 2 + rn)); neck.rotation.x = phi; g.add(neck);
  const head = new Group(); head.position.copy(S0).add(dir.clone().multiplyScalar(nl + rn * 1.8)); head.rotation.x = o.psi; g.add(head);
  const hl = o.hl, hr = rn * .85, hm = o.wool ? dark : fur;
  const sk = new Mesh(new THREE.CapsuleGeometry(hr, hl, 8, 16), hm); sk.position.y = hl / 2 + hr * .4; head.add(sk);
  const mz = new Mesh(new THREE.SphereGeometry(hr * .9, 16, 12), o.wool ? dark : pale); mz.scale.set(1, 1.1, 1); mz.position.y = hl + hr * .5; head.add(mz);
  [-1, 1].forEach(s => {
    const e = new Mesh(new THREE.SphereGeometry(hr * .2, 10, 8), S(0x000000, { roughness: .05 })); e.position.set(s * hr * .85, hl * .55, -hr * .35); head.add(e);
    const ear = new Mesh(new THREE.ConeGeometry(hr * .35, o.longEars ? hr * 2.6 : hr * 1.1, 10), hm); ear.scale.z = .4; ear.position.set(s * hr * .9, hl * .2, -hr * .75); ear.rotation.set(-1.2, 0, -s * (o.longEars ? .35 : .9)); head.add(ear);
    if (o.horns) { const c = new THREE.CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(s * .12, .02, -.08), new Vector3(s * .26, .14, -.1), new Vector3(s * .3, .3, -.06)]); const hn = new Mesh(new THREE.TubeGeometry(c, 12, .035, 6), S(0xe8dcc0, { roughness: .5 })); hn.scale.setScalar(o.hornS || 1); hn.position.set(s * hr * .7, hl * .2, -hr * .75); head.add(hn); }
  });
  const lr = o.wool ? .04 : r * .2;
  [[-.62, .38], [.62, .38], [-.62, -.38], [.62, -.38]].forEach(([x, z]) => { const l = new Mesh(new THREE.CylinderGeometry(lr, lr * .75, H - r * .3, 8), o.wool ? dark : fur); l.position.set(x * r, (H - r * .3) / 2, z * L); g.add(l); const hv = new Mesh(new THREE.CylinderGeometry(lr * .8, lr * .95, .07, 8), dark); hv.position.set(x * r, .035, z * L); g.add(hv); });
  const tl = o.tailLen || r * .8, tail = new Mesh(new THREE.CapsuleGeometry(r * .08, tl, 6, 8), o.wool ? pale : fur); tail.position.set(0, H + r * .1 - tl * .25, -L * .5 - r * .6); tail.rotation.x = -.5; g.add(tail);
  g.userData.head = head; g.userData.psi = o.psi; return g;
}
const QP = {
  buey: { r: .5, len: 1.3, h: 1.15, color: 0x5c3d28, pale: 0xe6dcc8, neck: .3, phi: 1.0, psi: 1.9, hl: .45, horns: 1 },
  mula: { r: .34, len: 1.0, h: .95, color: 0x8b857a, pale: 0xdcd5c5, neck: .35, phi: .9, psi: 1.8, hl: .5, longEars: 1 },
  oveja: { r: .36, len: .8, h: .6, color: 0x3a3430, neck: .08, phi: 1.0, psi: 1.8, hl: .22, wool: 1 },
  camello: { r: .42, len: 1.5, h: 1.55, color: 0xb68a52, pale: 0xcaa06a, neck: .95, phi: .5, psi: 1.65, hl: .5, hump: 1 },
  vaca: { r: .5, len: 1.4, h: 1.1, color: 0xf0f0ec, pale: 0xffffff, neck: .3, phi: 1.0, psi: 1.9, hl: .5, horns: 1, hornS: .6, spots: 1 },
  caballo: { r: .4, len: 1.5, h: 1.45, color: 0x7a4a2a, neck: .85, phi: .6, psi: 1.75, hl: .6, tailLen: 1.1 },
  cerdo: { r: .38, len: .9, h: .5, color: 0xf0a8a0, neck: .1, phi: 1.2, psi: 1.9, hl: .3 },
  cabra: { r: .26, len: .8, h: .75, color: 0xe8e2d6, neck: .3, phi: .8, psi: 1.8, hl: .35, horns: 1, hornS: .5 },
  perro: { r: .2, len: .7, h: .5, color: 0x9a6a3a, pale: 0xe8d8b8, neck: .15, phi: 1, psi: 1.8, hl: .25, tailLen: .4 },
  gato: { r: .14, len: .5, h: .32, color: 0x666666, neck: .1, phi: 1, psi: 1.8, hl: .14, tailLen: .5 },
  conejo: { r: .14, len: .3, h: .22, color: 0xf2efe8, neck: .04, phi: 1.1, psi: 1.9, hl: .1, longEars: 1, tailLen: .08 }
};
const PB = {};
Object.keys(QP).forEach(k => { PB[k] = spec => makeQuad({ ...QP[k], seed: spec.p[0] * 3 + spec.p[1] }); });
PB.pastor = () => makeFigure({ robe: 0x8a6a45, belt: 0x3a2412, head: 'cap', veil: 0x6b4a2b, beard: true, hair: 0x6a5a48, staff: true, cape: 0x5a4632 });
PB.pastora = spec => makeFigure({ robe: spec.c ? new Color(spec.c).getHex() : 0xb04a3a, belt: 0x3a2412, head: 'hood', veil: 0xe8dcc4, hair: 0x3a2412 });
PB.maria = () => makeFigure({ robe: 0xf1ede4, belt: 0x8aa4d4, head: 'veil', veil: 0x2f5fb0, hair: 0x3a2412 });
PB.jose = () => makeFigure({ robe: 0x9a7448, belt: 0x3a2412, head: null, beard: true, hair: 0x4a3420, staff: true, cape: 0x6b4a2b });
const KINGS = { rey1: [0xa8202a, 0xffc84a, skinCols.light, 0x9a9a9a, true], rey2: [0x1f7a4a, 0xf2e6b0, skinCols.mid, 0x3a2412, true], rey3: [0x4a2a8c, 0xc9ced6, skinCols.dark, 0x111111, false] };
Object.keys(KINGS).forEach(k => { const [rb, gf, sk, hr, bd] = KINGS[k]; PB[k] = spec => makeFigure({ robe: spec.c ? new Color(spec.c).getHex() : rb, belt: 0xffc84a, head: 'crown', skin: sk, hair: hr, beard: bd, gift: gf, cape: 0x7a1220 }); });
const glowSprite = (col, size, op = .8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flakeTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op })); sp.scale.set(size, size, 1); return sp; };
PB.angel = () => {
  const g = makeFigure({ robe: 0xfaf6ee, belt: 0xffd36b, head: null, hair: 0xe0b04a }), w = P(0xffffff, { roughness: .5, sheen: 1, sheenColor: new Color(0xffffff), side: THREE.DoubleSide });
  [-1, 1].forEach(s => { const wg = new Mesh(new THREE.SphereGeometry(1, 24, 16), w); wg.scale.set(.15, 1.0, .55); wg.position.set(s * .55, 1.3, -.3); wg.rotation.set(.2, 0, s * -.5); g.add(wg); });
  const halo = new Mesh(new THREE.TorusGeometry(.2, .02, 10, 36), new THREE.MeshBasicMaterial({ color: new Color(1, .85, .4).multiplyScalar(3) })); halo.rotation.x = Math.PI / 2; halo.position.y = 1.95; g.add(halo);
  const sp = glowSprite(new Color(1, .9, .6), 4); sp.position.y = 1.0; g.add(sp);
  const o = new Group(); g.position.y = 2.4; o.add(g); o.userData.tick = t => { g.position.y = 2.4 + Math.sin(t * 1.4) * .15; }; return o;
};
PB.jesus = () => {
  const g = new Group(), tr = new Mesh(new RoundedBoxGeometry(1.2, .35, .65, 4, .05), woodMat); tr.position.y = .62; g.add(tr);
  [[-.5, -.22], [.5, -.22], [-.5, .22], [.5, .22]].forEach(([x, z]) => { const l = new Mesh(new THREE.CylinderGeometry(.04, .03, .62, 8), woodMat); l.position.set(x, .31, z); l.rotation.z = -x * .3; g.add(l); });
  const st = new Mesh(new RoundedBoxGeometry(1.08, .12, .52, 3, .04), strawMat(2, 1)); st.position.y = .8; g.add(st);
  const bb = new Mesh(new THREE.CapsuleGeometry(.12, .3, 8, 14), feltMat(0xfaf6ee)); bb.rotation.z = Math.PI / 2; bb.position.set(-.08, .92, 0); g.add(bb);
  const hd = new Mesh(new THREE.SphereGeometry(.11, 18, 14), S(skinCols.light, { roughness: .6 })); hd.position.set(.2, .94, 0); g.add(hd);
  const sp = glowSprite(new Color(1, .85, .5), 2.4, .9); sp.position.set(0, 1.0, 0); g.add(sp);
  const hl = new Mesh(new THREE.TorusGeometry(.17, .012, 8, 28), new THREE.MeshBasicMaterial({ color: new Color(1, .85, .4).multiplyScalar(3) })); hl.position.set(.2, 1.12, 0); hl.rotation.x = Math.PI / 2; g.add(hl);
  g.userData.tick = t => { sp.material.opacity = .75 + Math.sin(t * 2) * .15; }; return g;
};
/* aves y pequenos */
function makeBird(o) {
  const g = new Group(), body = new Mesh(new THREE.SphereGeometry(1, 20, 14), furMat(o.color)); body.scale.set(o.bw, o.bh, o.bl); body.position.y = o.y; g.add(body);
  const head = new Mesh(new THREE.SphereGeometry(o.hr, 16, 12), furMat(o.head || o.color)); head.position.set(0, o.y + o.bh * .9, o.bl * .7); g.add(head);
  const beak = new Mesh(new THREE.ConeGeometry(o.hr * .4, o.hr * 1.2, 8), S(o.beak || 0xff9a1a, { roughness: .5 })); beak.rotation.x = Math.PI / 2; beak.position.set(0, o.y + o.bh * .85, o.bl * .7 + o.hr * 1.1); g.add(beak);
  [-1, 1].forEach(s => { const e = new Mesh(new THREE.SphereGeometry(o.hr * .18, 8, 6), S(0x000000)); e.position.set(s * o.hr * .75, o.y + o.bh * .95, o.bl * .7 + o.hr * .55); g.add(e); const w = new Mesh(new THREE.SphereGeometry(1, 12, 8), furMat(o.wing || o.color)); w.scale.set(o.bw * .25, o.bh * .7, o.bl * .6); w.position.set(s * o.bw * .85, o.y + o.bh * .1, -o.bl * .05); g.add(w); if (o.dove) { g.userData.wings = g.userData.wings || []; g.userData.wings.push([w, s]); } });
  const tail = new Mesh(new THREE.ConeGeometry(o.bw * .6, o.bl * .8, 8), furMat(o.tail || o.color)); tail.rotation.x = -Math.PI / 2 - .4; tail.position.set(0, o.y + o.bh * .4, -o.bl * 1.0); g.add(tail);
  if (o.comb) { const c = new Mesh(new THREE.SphereGeometry(o.hr * .45, 8, 6), S(0xd01818)); c.scale.set(.5, 1, 1.4); c.position.set(0, o.y + o.bh * .9 + o.hr * .9, o.bl * .7); g.add(c); }
  if (o.legs) [-1, 1].forEach(s => { const l = new Mesh(new THREE.CylinderGeometry(.015, .015, o.y, 5), S(0xe09a28)); l.position.set(s * o.bw * .35, o.y / 2, 0); g.add(l); });
  g.userData.head = head; return g;
}
const duckO = { color: 0xf4efe0, head: 0x1f6a4a, bw: .17, bh: .15, bl: .25, y: .16, hr: .09, wing: 0xc9b998 };
PB.gallina = () => { const g = makeBird({ color: 0xb5651d, bw: .2, bh: .2, bl: .26, y: .3, hr: .09, comb: 1, legs: 1, beak: 0xe0a020, tail: 0x3a2412 }); g.userData.tick = t => { g.userData.head.rotation.x = Math.max(0, Math.sin(t * 3 + g.id)) * .5; }; return g; };
PB.patos = () => { const g = new Group(); for (let i = 0; i < 3; i++) { const d = makeBird(duckO); d.position.set(Math.cos(i * 2.1) * .5, 0, Math.sin(i * 2.1) * .5); d.userData.ph = i; g.add(d); } g.userData.tick = t => g.children.forEach((d, i) => { d.position.set(Math.cos(t * .5 + i * 2.1) * .6, Math.abs(Math.sin(t * 6 + i)) * .03, Math.sin(t * .5 + i * 2.1) * .6); d.rotation.y = -(t * .5 + i * 2.1); d.rotation.z = Math.sin(t * 6 + i) * .08; }); return g; };
PB.paloma = () => { const g = makeBird({ color: 0xf8f8f8, bw: .14, bh: .1, bl: .22, y: 1.9, hr: .07, beak: 0xd0a060, dove: 1 }); g.userData.tick = t => { const w = g.userData.wings; if (w) w.forEach(([m, s]) => { m.rotation.z = s * (.3 + Math.sin(t * 9) * .6); }); g.position.y = Math.sin(t * 1.5) * .12; }; return g; };
/* agua */
const waterBump = (() => { const t = tex(noiseCanvas(256, 8, 4, n => { const g = n * 255; return [g, g, g]; }), false, 2, 2); return t; })();
const waterMat = S(0x1a5a7a, { roughness: .04, metalness: .1, envMapIntensity: 2.6, transparent: true, opacity: .82, bumpMap: waterBump, bumpScale: .7 });
function makePond(r) {
  const g = new Group(), w = new Mesh(new THREE.CircleGeometry(r, 40), waterMat); w.rotation.x = -Math.PI / 2; w.position.y = .07; g.add(w);
  const fl = new Mesh(new THREE.CircleGeometry(r, 32), S(0x0e2a33, { roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .01; g.add(fl);
  const sg = lumpy(1, 8, .5, 3), st = new THREE.InstancedMesh(sg, S(0x7a7468, { roughness: 1, bumpMap: furBump, bumpScale: 6 }), 24), d = new Object3D();
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; d.position.set(Math.cos(a) * (r + .08), .08, Math.sin(a) * (r + .08)); d.scale.set(R(.16, .28), R(.1, .17), R(.16, .28)); d.rotation.y = R(0, 3); d.updateMatrix(); st.setMatrixAt(i, d.matrix); }
  g.add(st); return g;
}
const makeFish = col => { const f = new Group(), b = new Mesh(new THREE.SphereGeometry(1, 12, 8), P(col, { roughness: .3, clearcoat: .6 })); b.scale.set(.17, .07, .06); f.add(b); const t = new Mesh(new THREE.ConeGeometry(.06, .14, 4), P(col, { roughness: .4 })); t.rotation.z = Math.PI / 2; t.position.x = -.2; t.scale.z = .4; f.add(t); return f; };
PB.estanque = () => {
  const g = makePond(2.3), ducks = [0, 1].map(i => { const d = makeBird(duckO); g.add(d); return d; }), fish = [0xff7a2a, 0xf4f0e0, 0xff9a40].map(c => { const f = makeFish(c); g.add(f); return f; });
  g.userData.tick = t => { ducks.forEach((d, i) => { const a = t * .25 + i * 3.1, rr = 1.2; d.position.set(Math.cos(a) * rr, .1 + Math.sin(t * 2 + i) * .01, Math.sin(a) * rr); d.rotation.y = -a; }); fish.forEach((f, i) => { const a = -t * .7 + i * 2.1, rr = 1.5; const x = Math.cos(a) * rr, z = Math.sin(a) * rr, x2 = Math.cos(a - .05) * rr, z2 = Math.sin(a - .05) * rr; f.position.set(x, .035, z); f.rotation.y = -Math.atan2(z2 - z, x2 - x); }); }; return g;
};
PB.peces = () => {
  const g = makePond(1.1), fish = [0xff7a2a, 0xf4f0e0, 0xff9a40, 0xe8e0c8, 0xff5a20].map(c => { const f = makeFish(c); f.scale.setScalar(.9); g.add(f); return f; });
  g.userData.tick = t => fish.forEach((f, i) => { const a = t * (.8 + i * .1) + i * 1.3, rr = .35 + (i % 3) * .2, x = Math.cos(a) * rr, z = Math.sin(a) * rr, x2 = Math.cos(a - .05) * rr, z2 = Math.sin(a - .05) * rr; f.position.set(x, .035 + Math.sin(t + i) * .01, z); f.rotation.y = -Math.atan2(z - z2, x - x2); }); return g;
};
PB.bebedero = () => { const g = new Group(), tr = new Mesh(new RoundedBoxGeometry(1.8, .5, .7, 4, .06), woodMat); tr.position.y = .4; g.add(tr); const w = new Mesh(new THREE.PlaneGeometry(1.55, .45), waterMat); w.rotation.x = -Math.PI / 2; w.position.y = .62; g.add(w); [[-.7, 0], [.7, 0]].forEach(([x, z]) => { const l = new Mesh(new THREE.BoxGeometry(.12, .3, .6), woodMat); l.position.set(x, .15, z); g.add(l); }); return g; };
PB.arroyo = () => {
  const g = new Group(), pts = [-4, -2, 0, 2, 4].map((x, i) => new Vector3(x, .07, Math.sin(i * 1.3) * .8)), cv = new THREE.CatmullRomCurve3(pts), N = 40, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = cv.getPoint(i / N), t = cv.getTangent(i / N), nx = -t.z, nz = t.x, w = .65 + Math.sin(i * .5) * .12; pos.push(p.x + nx * w, p.y, p.z + nz * w, p.x - nx * w, p.y, p.z - nz * w); uv.push(0, i / N * 6, 1, i / N * 6); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new Mesh(geo, waterMat));
  const st = new THREE.InstancedMesh(lumpy(1, 8, .5, 5), S(0x7a7468, { roughness: 1, bumpMap: furBump, bumpScale: 6 }), 40), d = new Object3D();
  for (let i = 0; i < 40; i++) { const p = cv.getPoint(i / 40 * .98), s = i % 2 ? 1 : -1; d.position.set(p.x, .06, p.z + s * (.85 + R(0, .15))); d.scale.set(R(.15, .3), R(.08, .15), R(.15, .3)); d.updateMatrix(); st.setMatrixAt(i, d.matrix); }
  g.add(st); return g;
};
/* decoracion */
PB.heno = () => { const g = new Group(); for (let i = 0; i < 2; i++) { const b = new Mesh(new THREE.CylinderGeometry(.5, .5, .9, 20), strawMat(2, 1)); b.rotation.z = Math.PI / 2; b.position.set(i * .1, .5 + i * .9, i * .05); if (i) b.scale.setScalar(.85); g.add(b); } return g; };
PB.barril = () => { const g = new Group(), b = new Mesh(new THREE.CylinderGeometry(.42, .42, .9, 20), woodMat); b.position.y = .45; g.add(b); [.15, .75].forEach(y => { const t = new Mesh(new THREE.TorusGeometry(.43, .03, 8, 24), S(0x2a2a2e, { metalness: .7, roughness: .4 })); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }); return g; };
PB.cerca = () => { const g = new Group(); [-1.2, 0, 1.2].forEach(x => { const p = new Mesh(new THREE.CylinderGeometry(.08, .1, 1.2, 8), woodMat); p.position.set(x, .6, 0); g.add(p); }); [.4, .85].forEach(y => { const r = new Mesh(new THREE.BoxGeometry(2.6, .09, .07), woodMat); r.position.y = y; g.add(r); }); return g; };
PB.carreta = () => { const g = new Group(), b = new Mesh(new RoundedBoxGeometry(1.6, .5, 1.0, 3, .05), woodMat); b.position.y = .75; g.add(b); [-1, 1].forEach(s => { const w = new Mesh(new THREE.TorusGeometry(.42, .06, 8, 24), woodMat); w.position.set(0, .45, s * .6); g.add(w); const hb = new Mesh(new THREE.CylinderGeometry(.07, .07, 1.4, 8), woodMat); hb.rotation.x = Math.PI / 2; hb.position.y = .45; g.add(hb); }); const h = new Mesh(new THREE.CylinderGeometry(.04, .04, 1.4, 6), woodMat); h.rotation.z = Math.PI / 2 - .2; h.position.set(1.4, .6, 0); g.add(h); const hay = new Mesh(lumpy(1, 12, .4, 2), strawMat(1, 1)); hay.scale.set(.7, .3, .4); hay.position.y = 1.1; g.add(hay); return g; };
PB.pozo = () => { const g = new Group(), ring = new Mesh(new THREE.CylinderGeometry(.7, .75, .7, 20, 1, true), S(0x7a7468, { roughness: 1, bumpMap: furBump, bumpScale: 8, side: THREE.DoubleSide })); ring.position.y = .35; g.add(ring); const w = new Mesh(new THREE.CircleGeometry(.62, 20), waterMat); w.rotation.x = -Math.PI / 2; w.position.y = .3; g.add(w); [-1, 1].forEach(s => { const p = new Mesh(new THREE.CylinderGeometry(.06, .06, 1.8, 8), woodMat); p.position.set(s * .7, 1.0, 0); g.add(p); }); const r = new Mesh(new THREE.ConeGeometry(1.1, .7, 4), S(0x6a4a2a, { roughness: .9 })); r.rotation.y = Math.PI / 4; r.position.y = 2.2; g.add(r); return g; };
PB.pino = () => { const g = new Group(), t = new Mesh(new THREE.CylinderGeometry(.14, .2, 1, 8), S(0x4a3220)); t.position.y = .5; g.add(t); for (let i = 0; i < 4; i++) { const c = new Mesh(new THREE.ConeGeometry(1.1 - i * .22, 1.4, 14), S(0x2a6a38, { roughness: .9, emissive: 0x0a2a10, emissiveIntensity: .5 })); c.position.y = 1.3 + i * .85; g.add(c); const sn = new Mesh(new THREE.ConeGeometry(.75 - i * .17, .5, 14), snowMatObj); sn.position.y = 1.7 + i * .85; g.add(sn); } return g; };
PB.arbusto = () => { const g = new Group(), mm = S(0x3d6a2e, { roughness: 1, bumpMap: furBump, bumpScale: 5, emissive: 0x0a2a10, emissiveIntensity: .4 }); for (let i = 0; i < 5; i++) { const m = new Mesh(lumpy(1, 14, .35, i * 7), mm); m.scale.set(.5, .4 + R(0, .15), .5); m.position.set(R(-.5, .5), .3, R(-.4, .4)); g.add(m); } return g; };
PB.roca = spec => { const g = new Group(), m = new Mesh(lumpy(1, 20, .45, spec.p[0] * 2), S(0x7a7468, { roughness: 1, bumpMap: furBump, bumpScale: 6 })); m.scale.set(.9, .6, .8); m.position.y = .35; g.add(m); const m2 = new Mesh(lumpy(1, 16, .45, spec.p[1] * 3), S(0x6a655a, { roughness: 1 })); m2.scale.set(.5, .35, .45); m2.position.set(.8, .2, .3); g.add(m2); return g; };
PB.regalos = spec => { const g = new Group(), cols = spec.c ? [new Color(spec.c).getHex(), 0xc1121f, 0x1f7a4a] : [0xc1121f, 0x1f4aa8, 0x1f7a4a]; [[0, 0, .5, .4], [.55, .1, .36, .3], [.15, 0, .3, .6]].forEach(([x, z, w, h], i) => { const b = new Mesh(new RoundedBoxGeometry(w, h, w, 3, .02), P(cols[i], { roughness: .4, clearcoat: .5 })); b.position.set(x, h / 2 + (i === 2 ? .4 : 0), z); g.add(b); const r1 = new Mesh(new RoundedBoxGeometry(w + .01, h + .01, w * .18, 2, .01), goldM); r1.position.copy(b.position); g.add(r1); const r2 = new Mesh(new RoundedBoxGeometry(w * .18, h + .01, w + .01, 2, .01), goldM); r2.position.copy(b.position); g.add(r2); }); return g; };
const firePool = [0, 1].map(() => { const l = new THREE.PointLight(0xff8a30, 0, 11, 2); l.userData.used = false; pes.add(l); return l; });
PB.fogata = () => {
  const g = new Group(), lg = S(0x4a3220, { roughness: 1, bumpMap: furBump, bumpScale: 6 });
  for (let i = 0; i < 6; i++) { const l = new Mesh(new THREE.CylinderGeometry(.07, .08, 1, 8), lg); l.position.y = .12; l.rotation.order = 'YXZ'; l.rotation.set(Math.PI / 2 - .25, i / 6 * 6.283, 0); g.add(l); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, s = new Mesh(lumpy(1, 8, .4, i), S(0x6a655a, { roughness: 1 })); s.scale.set(.16, .12, .16); s.position.set(Math.cos(a) * .75, .08, Math.sin(a) * .75); g.add(s); }
  const fm = new THREE.MeshBasicMaterial({ color: new Color(1, .5, .1).multiplyScalar(2.4), transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }), fl = [];
  for (let i = 0; i < 5; i++) { const f = new Mesh(new THREE.ConeGeometry(.18 - i * .02, .8 + R(0, .3), 8), fm); f.position.set(R(-.12, .12), .5, R(-.12, .12)); g.add(f); fl.push(f); }
  const l = firePool.find(x => !x.userData.used); if (l) { l.userData.used = true; l.position.set(0, .8, 0); g.add(l); }
  g.userData.tick = t => { fl.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 12 + i * 2) * .25, 1)); if (l && l.parent === g) l.intensity = 22 + Math.sin(t * 9) * 4 + Math.sin(t * 23) * 3; }; return g;
};
PB.farol = spec => { const g = new Group(), pole = new Mesh(new THREE.CylinderGeometry(.04, .06, 1.9, 8), S(0x2a2a2e, { roughness: .5, metalness: .6 })); pole.position.y = .95; g.add(pole); const gl = new Mesh(new THREE.CylinderGeometry(.16, .12, .34, 10), lightMat(spec.c || '#ffb24a')); gl.position.y = 2.05; g.add(gl); const cap = new Mesh(new THREE.ConeGeometry(.2, .16, 10), S(0x2a2a2e, { metalness: .6, roughness: .5 })); cap.position.y = 2.3; g.add(cap); return g; };
PB.antorcha = spec => { const g = new Group(), st = new Mesh(new THREE.CylinderGeometry(.04, .05, 1.6, 8), woodMat); st.position.y = .8; g.add(st); const f = new Mesh(new THREE.ConeGeometry(.12, .4, 8), new THREE.MeshBasicMaterial({ color: new Color(1, .55, .15).multiplyScalar(2.6) })); f.position.y = 1.8; g.add(f); g.userData.tick = t => { f.scale.set(1, 1 + Math.sin(t * 14 + g.id) * .2, 1); }; return g; };
PB.velas = spec => { const g = new Group(); [[0, 0, .5], [.22, .1, .35], [-.18, .12, .42]].forEach(([x, z, h]) => { const c = new Mesh(new THREE.CylinderGeometry(.05, .055, h, 12), S(0xf5ecd7, { roughness: .5 })); c.position.set(x, h / 2, z); g.add(c); const f = new Mesh(new THREE.SphereGeometry(.035, 10, 8), lightMat(spec.c || '#ffb24a')); f.scale.y = 1.7; f.position.set(x, h + .07, z); g.add(f); }); return g; };
PB.luciernagas = spec => { const g = new Group(), fl = []; for (let i = 0; i < 14; i++) { const m = new Mesh(new THREE.SphereGeometry(.035, 8, 6), lightMat(spec.c || '#d8ff7a')); m.userData.b = new Vector3(R(-1.5, 1.5), R(.4, 2.4), R(-1.5, 1.5)); m.userData.ph = R(0, 6.28); g.add(m); fl.push(m); } g.userData.tick = t => fl.forEach(f => { const b = f.userData.b, ph = f.userData.ph; f.position.set(b.x + Math.sin(t * .8 + ph) * .3, b.y + Math.sin(t * 1.3 + ph) * .2, b.z + Math.cos(t * .7 + ph) * .3); }); return g; };
PB.luces = spec => {
  const g = new Group(), W = 1.8;
  [-1, 1].forEach(s => { const p = new Mesh(new THREE.CylinderGeometry(.05, .07, 2.6, 8), woodMat); p.position.set(s * W, 1.3, 0); g.add(p); });
  const pts = []; for (let i = 0; i <= 20; i++) { const f = i / 20; pts.push(new Vector3(-W + f * 2 * W, 2.55 - Math.sin(f * Math.PI) * .45, 0)); }
  const cv = new THREE.CatmullRomCurve3(pts); g.add(new Mesh(new THREE.TubeGeometry(cv, 30, .012, 5), wireM));
  for (let i = 0; i < 11; i++) { const p = cv.getPointAt((i + .5) / 11), col = !spec.c ? MULTI[i % 6] : spec.c, b = new Mesh(bulbGeo, lightMat(col)); b.position.copy(p).add(new Vector3(0, -.07, 0)); g.add(b); }
  return g;
};
PB.guirnalda = spec => {
  const g = new Group(), W = 3.2, pts = []; for (let i = 0; i <= 30; i++) { const f = i / 30; pts.push(new Vector3(-W + f * 2 * W, 2.9 - Math.sin(f * Math.PI) * .6, 0)); }
  const cv = new THREE.CatmullRomCurve3(pts); g.add(new Mesh(new THREE.TubeGeometry(cv, 40, .03, 6), S(0x1f6a30)));
  for (let i = 0; i < 16; i++) { const p = cv.getPointAt((i + .5) / 16), b = new Mesh(new THREE.SphereGeometry(.07, 10, 8), lightMat(spec.c || MULTI[i % 6])); b.position.copy(p).add(new Vector3(0, -.08, 0)); g.add(b); }
  [-1, 1].forEach(s => { const p = new Mesh(new THREE.CylinderGeometry(.06, .08, 3, 8), woodMat); p.position.set(s * W, 1.5, 0); g.add(p); }); return g;
};
PB.estrella = () => {
  const g = new Group(), sh = new THREE.Shape();
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + Math.PI / 2, r = i % 2 ? .22 : (i % 4 === 0 ? 1.3 : .7); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelThickness: .05, bevelSize: .03, bevelSegments: 3 }); geo.translate(0, 0, -.08);
  const st = new Mesh(geo, new THREE.MeshBasicMaterial({ color: new Color(1, .85, .4).multiplyScalar(3.2) })); st.position.y = 13; g.add(st);
  const sp = glowSprite(new Color(1, .9, .6), 9, .9); sp.position.y = 13; g.add(sp);
  const bm = new Mesh(new THREE.CylinderGeometry(.08, 1.6, 13, 24, 1, true), new THREE.MeshBasicMaterial({ color: new Color(1, .85, .5), transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); bm.position.y = 6.5; g.add(bm);
  g.userData.tick = t => { st.rotation.y = Math.sin(t * .8) * .6; }; return g;
};

/* ---------- Piso ---------- */
const floorTypes = {
  paja: () => strawMat(6, 6),
  tierra: () => { const c = noiseCanvas(256, 8, 5, n => [95 + n * 70, 68 + n * 52, 42 + n * 34]); return S(0xffffff, { map: tex(c, true, 5, 5), bumpMap: tex(c, false, 5, 5), bumpScale: 3, roughness: 1 }); },
  madera: () => { const c = noiseCanvas(256, 8, 4, (n, u, v) => { const pl = Math.floor(v * 10), k = (.55 + .45 * Math.abs(Math.sin(u * 40 + n * 6 + pl))) * (.75 + (pl % 3) * .12) * (.7 + n * .5), edge = (v * 10 % 1 < .06) ? .35 : 1; return [160 * k * edge, 108 * k * edge, 64 * k * edge]; }); return S(0xffffff, { map: tex(c, true, 3, 3), bumpMap: tex(c, false, 3, 3), bumpScale: 2, roughness: .85 }); },
  piedra: () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#3a3a3e'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const g = 100 + R(0, 70); x.fillStyle = `rgb(${g},${g - 4},${g - 10})`; x.beginPath(); x.roundRect(i * 32 + (j % 2) * 14 + 2, j * 32 + 2, 28, 28, 8); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace; const b = t.clone(); b.colorSpace = THREE.NoColorSpace; return S(0xffffff, { map: t, bumpMap: b, bumpScale: 4, roughness: .9 }); },
  pasto: () => { const c = noiseCanvas(256, 16, 5, n => [40 + n * 50, 90 + n * 80, 36 + n * 30]); return S(0xffffff, { map: tex(c, true, 6, 6), bumpMap: tex(c, false, 6, 6), bumpScale: 4, roughness: 1 }); },
  nieve: () => S(0xeef3ff, { roughness: .92, bumpMap: tex(snowBumpC, false, 5, 5), bumpScale: 2 })
};
let floorType = 'paja';
function setFloor(t, save = true) { floorType = t; floorMats[t] = floorMats[t] || floorTypes[t](); floorSlab.material[2] = floorMats[t]; if (save) pSave(); }

/* ---------- Interfaz y logica del pesebre ---------- */
const PCATS = {
  personajes: [['jesus', 'Niño Jesús', '👶'], ['maria', 'María', '👩'], ['jose', 'José', '👨'], ['pastor', 'Pastor', '🧔'], ['pastora', 'Pastora', '👩‍🌾'], ['rey1', 'Melchor', '👑'], ['rey2', 'Gaspar', '🤴'], ['rey3', 'Baltasar', '🫅'], ['angel', 'Ángel', '👼']],
  animales: [['buey', 'Buey', '🐂'], ['mula', 'Burro', '🫏'], ['oveja', 'Oveja', '🐑'], ['vaca', 'Vaca', '🐄'], ['caballo', 'Caballo', '🐴'], ['cerdo', 'Cerdo', '🐖'], ['cabra', 'Cabra', '🐐'], ['perro', 'Perro', '🐕'], ['gato', 'Gato', '🐈'], ['conejo', 'Conejo', '🐇'], ['camello', 'Camello', '🐪']],
  granja: [['patos', 'Patos', '🦆'], ['gallina', 'Gallina', '🐔'], ['paloma', 'Paloma', '🕊️'], ['peces', 'Peces', '🐟']],
  agua: [['estanque', 'Estanque', '🏞️'], ['peces', 'Pecera', '🐠'], ['bebedero', 'Bebedero', '🪣'], ['arroyo', 'Arroyo', '🌊']],
  piso: [['f_paja', 'Paja', '🌾'], ['f_tierra', 'Tierra', '🟤'], ['f_madera', 'Madera', '🪵'], ['f_piedra', 'Piedra', '🪨'], ['f_pasto', 'Pasto', '🌱'], ['f_nieve', 'Nieve', '❄️']],
  decoracion: [['heno', 'Heno', '🌾'], ['barril', 'Barril', '🛢️'], ['cerca', 'Cerca', '🚧'], ['carreta', 'Carreta', '🛒'], ['pozo', 'Pozo', '⛲'], ['pino', 'Pino', '🌲'], ['arbusto', 'Arbusto', '🌿'], ['roca', 'Roca', '🪨'], ['regalos', 'Regalos', '🎁'], ['fogata', 'Fogata', '🔥']],
  luces: [['luces', 'Arco de luces', '💡'], ['guirnalda', 'Guirnalda', '🎄'], ['farol', 'Farol', '🏮'], ['antorcha', 'Antorcha', '🔦'], ['velas', 'Velas', '🕯️'], ['luciernagas', 'Luciérnagas', '✨'], ['estrella', 'Estrella de Belén', '⭐']]
};
PCATS.granja.pop(); PCATS.granja.push(['gallina2', 'Gallo', '🐓']); PB.gallina2 = () => { const g = makeBird({ color: 0xc0501a, bw: .22, bh: .22, bl: .28, y: .34, hr: .1, comb: 1, legs: 1, beak: 0xe0a020, tail: 0x1a3a2a }); g.userData.tick = t => { g.userData.head.rotation.x = Math.max(0, Math.sin(t * 2.4 + g.id)) * .5; }; return g; };
const PNAMES = { personajes: 'Personajes', animales: 'Animales', granja: 'Granja', agua: 'Agua', piso: 'Piso', decoracion: 'Decoración', luces: 'Luces' };
const PCOLORS = [[null, 'Original'], ['#c1121f', 'Rojo'], ['#ff7a1a', 'Naranja'], ['#ffc23b', 'Dorado'], ['#fff06a', 'Amarillo'], ['#1f9d4a', 'Verde'], ['#14b8c4', 'Turquesa'], ['#2f7de1', 'Azul'], ['#8e44d6', 'Morado'], ['#ff6ab0', 'Rosado'], ['#f4f4f8', 'Blanco']];
const psel = { k: 'jesus', c: null, s: 1, rot: 0, erase: false, cat: 'personajes' };
const pdecos = [], ppop = [], pDecoGroup = new Group(); pes.add(pDecoGroup);
const FOCUS = new Vector2(0, -2.6), FLOORY = .17;
const faceAng = (x, z) => Math.atan2(FOCUS.x - x, FOCUS.y - z);
const isFx = k => k === 'estrella';
function pBuild(spec) {
  const g = PB[spec.k](spec); g.position.set(spec.p[0], isFx(spec.k) ? 0 : FLOORY, spec.p[1]);
  if (!isFx(spec.k)) { g.rotation.y = spec.ry; g.scale.setScalar(spec.s); } return g;
}
function pSave() { try { localStorage.setItem('xmasPes3', JSON.stringify({ floor: floorType, items: pdecos.map(d => d.spec) })); } catch (e) { } }
const SINGLE = ['jesus', 'estrella'];
function pAdd(spec, anim = true, save = true) {
  if (anim && window.NavidadSonidos) window.NavidadSonidos.campana();
  if (SINGLE.includes(spec.k)) for (let i = pdecos.length - 1; i >= 0; i--) if (pdecos[i].spec.k === spec.k) { pDecoGroup.remove(pdecos[i].g); pdecos.splice(i, 1); }
  const g = pBuild(spec); g.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  pDecoGroup.add(g); pdecos.push({ spec, g });
  if (anim && !isFx(spec.k)) { g.userData.baseS = spec.s; g.scale.setScalar(.05); ppop.push({ g, t: 0 }); }
  if (save) pSave(); pGoals();
}
function pRemove(root) { const i = pdecos.findIndex(d => d.g === root); if (i >= 0) { firePool.forEach(x => { if (x.parent === root) { x.userData.used = false; x.intensity = 0; pes.add(x); } }); pDecoGroup.remove(root); pdecos.splice(i, 1); pSave(); pGoals(); } }

const pgameEl = document.createElement('div'); pgameEl.id = 'pgame'; pgameEl.style.display = 'none';
pgameEl.innerHTML = `
<div id="pgTitle"><h2>🏠 Arma tu pesebre</h2><p>Elige una pieza y haz clic dentro del establo o en el patio · arrastra para girar · rueda para acercar</p></div>
<div id="pgoals"></div>
<div id="pgTools"><button id="pUndo">↩️ Deshacer</button><button id="pErase">🗑️ Borrar</button><button id="pAuto">🎲 Auto-armar</button><button id="pClear">🧹 Limpiar</button>
<button id="pDone" class="primary" disabled>🌟 ¡Terminar pesebre!</button><a id="pBack">← Volver al paisaje</a></div>
<div id="ppalette"><div id="ptabs"></div><div id="pitems"></div><div id="pcolors"></div>
<div id="popts"><label>Tamaño <input id="pSize" type="range" min=".6" max="1.8" step=".05" value="1"></label><label>Rotación <input id="pRot" type="range" min="-180" max="180" step="5" value="0"></label></div></div>`;
document.body.appendChild(pgameEl);
const hintEl = document.createElement('div'); hintEl.id = 'hint'; hintEl.style.display = 'none'; document.body.appendChild(hintEl);

function pPalette() {
  const tabs = $('ptabs'); tabs.innerHTML = '';
  Object.keys(PCATS).forEach(c => { const b = document.createElement('button'); b.textContent = PNAMES[c]; b.className = psel.cat === c ? 'on' : ''; b.onclick = () => { psel.cat = c; pPalette(); }; tabs.appendChild(b); });
  const items = $('pitems'); items.innerHTML = '';
  PCATS[psel.cat].forEach(([k, n, e]) => {
    const isF = k.startsWith('f_'), b = document.createElement('button'); b.className = 'item' + ((isF ? floorType === k.slice(2) : psel.k === k && !psel.erase) ? ' on' : ''); b.innerHTML = `<span>${e}</span><small>${n}</small>`;
    b.onclick = () => { if (isF) { setFloor(k.slice(2)); pPalette(); return; } psel.k = k; psel.erase = false; $('pErase').classList.remove('on'); removePGhost(); pPalette(); };
    items.appendChild(b);
  });
  const cols = $('pcolors'); cols.innerHTML = ''; if (psel.cat === 'piso') return;
  PCOLORS.forEach(([h, n]) => { const b = document.createElement('button'); b.className = 'sw' + (psel.c === h ? ' on' : '') + (h ? '' : ' auto'); if (h) b.style.background = h; b.title = n; b.onclick = () => { psel.c = h; removePGhost(); pPalette(); }; cols.appendChild(b); });
  const ci = document.createElement('input'); ci.type = 'color'; ci.value = psel.c || '#ffffff'; ci.oninput = () => { psel.c = ci.value; removePGhost(); }; cols.appendChild(ci);
}
const ANIMALS = ['buey', 'mula', 'oveja', 'vaca', 'caballo', 'cerdo', 'cabra', 'perro', 'gato', 'conejo', 'camello', 'patos', 'gallina', 'gallina2', 'paloma', 'peces', 'estanque'];
const PGOALS = [['Sagrada Familia', 3], ['Animales', 3], ['Pastores/Reyes', 3], ['Agua', 1], ['Luces', 3], ['Estrella', 1], ['Decoración', 3]];
function pGoals() {
  const ks = pdecos.map(d => d.spec.k), n = a => ks.filter(k => a.includes(k)).length, has = k => ks.includes(k) ? 1 : 0;
  const v = [has('jesus') + has('maria') + has('jose'), n(ANIMALS.filter(a => a !== 'estanque' && a !== 'peces')) + n(['estanque', 'peces']), n(['pastor', 'pastora', 'rey1', 'rey2', 'rey3']), n(['estanque', 'peces', 'bebedero', 'arroyo']), n(['luces', 'guirnalda', 'farol', 'antorcha', 'velas', 'luciernagas', 'fogata']), n(['estrella']), n(['heno', 'barril', 'cerca', 'carreta', 'pozo', 'pino', 'arbusto', 'roca', 'regalos'])];
  let ok = true, html = '<b>Objetivos</b>'; PGOALS.forEach(([nm, need], i) => { const d = v[i] >= need; ok = ok && d; html += `<div class="${d ? 'ok' : ''}">${d ? '✅' : '⬜'} ${nm}: ${Math.min(v[i], need)}/${need}${v[i] > need ? ' (+' + (v[i] - need) + ')' : ''}</div>`; });
  html += `<small>Total: ${pdecos.length} piezas · piso: ${floorType}</small>`; $('pgoals').innerHTML = html; $('pDone').disabled = !ok;
}
let pghost = null, pghostKey = '';
function removePGhost() { if (pghost) { pghost.parent && pghost.parent.remove(pghost); pghost = null; pghostKey = ''; } }
function pHit(e) {
  setRay(e); const h = ray.intersectObject(pickPlane, false)[0]; if (!h) return null; const l = pes.worldToLocal(h.point.clone());
  if (l.x < -8.6 || l.x > 8.6 || l.z < -4.0 || l.z > 14.6) return null; return [l.x, l.z];
}
function pSpec(p) { return { k: psel.k, c: psel.c, s: psel.s, rot: psel.rot, p, ry: faceAng(p[0], p[1]) + psel.rot * Math.PI / 180 }; }
function pGhost(e) {
  if (e.buttons || psel.erase || psel.cat === 'piso') { removePGhost(); return; }
  const p = pHit(e); if (!p) { removePGhost(); return; }
  const spec = pSpec(p), key = [spec.k, spec.c, spec.s, spec.rot, Math.round(p[0] * 3), Math.round(p[1] * 3)].join('|');
  if (key !== pghostKey) { removePGhost(); const used = firePool.map(x => x.userData.used); pghost = pBuild(spec); firePool.forEach((x, i) => { if (x.userData.used && !used[i]) { x.userData.used = false; pes.add(x); x.intensity = 0; } }); makeGhost(pghost); pes.add(pghost); pghostKey = key; }
}
function pClick(e) {
  if (psel.erase) { setRay(e); const hit = ray.intersectObjects(pDecoGroup.children, true)[0]; if (!hit) return; let o = hit.object; while (o.parent && o.parent !== pDecoGroup) o = o.parent; pRemove(o); return; }
  if (psel.cat === 'piso') return; const p = pHit(e); if (!p) return; pAdd(pSpec(p)); removePGhost();
}
$('pSize').oninput = e => { psel.s = +e.target.value; removePGhost(); }; $('pRot').oninput = e => { psel.rot = +e.target.value; removePGhost(); };
$('pUndo').onclick = () => { const d = pdecos.pop(); if (d) { firePool.forEach(x => { if (x.parent === d.g) { x.userData.used = false; x.intensity = 0; pes.add(x); } }); pDecoGroup.remove(d.g); pSave(); pGoals(); } };
$('pErase').onclick = () => { psel.erase = !psel.erase; $('pErase').classList.toggle('on', psel.erase); cvs.style.cursor = psel.erase ? 'not-allowed' : 'crosshair'; removePGhost(); pPalette(); };
$('pClear').onclick = () => { if (pdecos.length && confirm('¿Quitar todas las piezas?')) { firePool.forEach(x => { x.userData.used = false; x.intensity = 0; pes.add(x); }); pdecos.splice(0).forEach(d => pDecoGroup.remove(d.g)); pSave(); pGoals(); } };
$('pAuto').onclick = () => {
  const L = [['jesus', 0, -2.9], ['maria', -1.4, -2.4], ['jose', 1.5, -2.4], ['buey', -3.2, -2.6], ['mula', 3.3, -2.6], ['oveja', -2.2, 1.2], ['oveja', 1.6, 2.2], ['cabra', 4.6, 1.2], ['vaca', -5, -1.5], ['caballo', 6, 2.5], ['pastor', -4.5, 3.4], ['pastora', 4.8, 3.6], ['rey1', -3, 6.8], ['rey2', 0, 7.8], ['rey3', 3, 6.8], ['angel', 0, -3.8], ['estrella', 0, -3.4], ['gallina', -5.5, 5.2], ['patos', 5.5, 7.5], ['estanque', -5.5, 9.8], ['arroyo', 4.5, 11.5], ['peces', 6.8, 5.6], ['paloma', 2.6, 3], ['perro', -1.5, 4.2], ['gato', 2.2, -.9], ['luces', 0, 3.4], ['guirnalda', 0, -3.9], ['farol', -3.4, 13.4], ['farol', 3.4, 13.4], ['fogata', -7, 1.5], ['velas', 1.1, -1.2], ['heno', -4.8, -3], ['heno', 4.9, -3.1], ['barril', 6.8, -2.8], ['carreta', -6.8, 6], ['pozo', 7, 9.5], ['arbusto', -7.5, 8], ['regalos', -1.2, 1.2], ['luciernagas', 0, 10.5], ['antorcha', -2.4, 14]];
  L.forEach(([k, x, z]) => pAdd({ k, c: null, s: 1, rot: 0, p: [x, z], ry: faceAng(x, z) }, true, false)); pSave();
};
$('pDone').onclick = () => setMode('scene'); $('pBack').onclick = () => setMode('scene');

/* ---------- Modos / camara / interaccion ---------- */
const tw = { t: 0, pos: new Vector3(), tar: new Vector3() };
function flyTo(p, t, instant) { if (instant) { camera.position.copy(p); controls.target.copy(t); controls.update(); return; } tw.pos.copy(p); tw.tar.copy(t); tw.t = 2.4; }
let prevMode = '';
function setMode(m, instant = false) {
  prevMode = mode; mode = m; const g = m === 'game', p = m === 'pes', sc = m === 'scene';
  gameEl.style.display = g ? 'block' : 'none'; pgameEl.style.display = p ? 'block' : 'none'; $('ui').style.display = sc ? 'block' : 'none'; hintEl.style.display = 'none';
  hideList.forEach(o => { o.visible = !g; }); msgr.setModo(m); pant.setModo(m); bail.setModo(m); lucesC.setModo(m); removeGhost(); removePGhost(); cvs.style.cursor = (g || p) ? 'crosshair' : 'grab';
  const sh = moon.shadow.camera, ext = p ? 22 * PES_SCALE * 0.8 : 36;
  if (p) { moon.target.position.copy(HOUSE); moon.position.copy(HOUSE).addScaledVector(MOON_DIR, 120); } else { moon.target.position.set(0, 0, 0); moon.position.copy(MOON_DIR).multiplyScalar(120); }
  sh.left = -ext; sh.right = ext; sh.top = ext; sh.bottom = -ext; sh.updateProjectionMatrix(); moon.target.updateMatrixWorld();
  if (g) { controls.autoRotate = false; controls.maxDistance = 38; controls.minDistance = 4; flyTo(new Vector3(11, 8, 17), new Vector3(0, 7, 0), instant); }
  else if (p) { houseState.target = 1; controls.autoRotate = false; controls.maxDistance = 40 * PES_SCALE; controls.minDistance = 3; flyTo(pes.localToWorld(new Vector3(0, 9, 22)), pes.localToWorld(new Vector3(0, 1.6, 4)), instant); }
  else {
    controls.maxDistance = 140; controls.minDistance = 4; controls.autoRotate = true; flyTo(new Vector3(19, 7.5, 27), new Vector3(0, 6.5, 0), instant);
    hintEl.innerHTML = pdecos.length ? '🏠 ¡Tu pesebre está listo! Toca la casa para seguir armándolo' : '🏠 <b>Paso 2:</b> toca la casa para abrirla y armar el pesebre';
    if (prevMode === 'game') { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
  }
}
function hoverHouse(e) { setRay(e); const h = ray.intersectObject(houseG, true)[0]; houseState.hover = h ? 1 : 0; const hm = msgr.tocado(ray); msgr.hover(!!hm); const hp = !hm && pant.tocado(ray); const hb = !hm && !hp && bail.tocado && bail.tocado(ray); cvs.style.cursor = (h || hm || hp || hb) ? 'pointer' : 'grab'; }
function clickScene(e) {
  setRay(e);
  if (ray.intersectObject(houseG, true)[0]) { setMode('pes'); return; }
  const hm = msgr.tocado(ray);
  if (hm === 'panel') { controls.autoRotate = true; flyTo(new Vector3(19, 7.5, 27), new Vector3(0, 6.5, 0)); }
  else if (hm === 'objeto') { const v = msgr.vista(); controls.autoRotate = false; if (v && camera.position.distanceTo(v.pos) > 6) flyTo(v.pos, v.tar); msgr.siguiente(); }
  else if (pant.tocado(ray)) { pant.clic(); }
  else if (bail.tocado) { const bp = bail.tocado(ray); if (bp && bail.clic) bail.clic(bp); }
}
cvs.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; });
cvs.addEventListener('pointerup', e => { if (!down) return; const d = down; down = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && d.b === 0 && performance.now() - d.t < 500) { if (mode === 'game') handleClick(e); else if (mode === 'pes') pClick(e); else clickScene(e); } });
cvs.addEventListener('pointermove', e => { if (mode === 'game') updateGhost(e); else if (mode === 'pes') pGhost(e); else hoverHouse(e); });
cvs.addEventListener('pointerleave', () => { removeGhost(); removePGhost(); });
$('btnDeco').onclick = () => setMode('game'); /* btnPes ahora es 'Volver al paisaje' (más abajo) */
hintEl.onclick = () => setMode('pes');

scene.traverse(o => { if (o.isMesh && o !== sky && !o.userData.noCast && o !== pickPlane && o !== treeTarget && !(o.material && o.material.transparent)) { o.castShadow = true; o.receiveShadow = true; } });
sky.castShadow = false; houseHB.castShadow = false;

renderPalette(); pPalette();
try { JSON.parse(localStorage.getItem('xmasDecos3') || '[]').forEach(s => addDeco(s, false, false)); } catch (e) { }
try { const s = JSON.parse(localStorage.getItem('xmasPes3') || 'null'); if (s) { setFloor(s.floor || 'paja', false); s.items.filter(i => !(i.k === 'pino' && Math.abs(i.p[0]) > 7.5 && i.p[1] > 12.5)).forEach(i => pAdd(i, false, false)); } else setFloor('paja', false); } catch (e) { setFloor('paja', false); }
{ const up = document.querySelector('#ui p'); if (up) up.textContent = 'Arrastra para rotar · Rueda para zoom'; }
{
  const st = document.createElement('style');
  st.textContent = 'body.hud-off #ui,body.hud-off #game,body.hud-off #pgame,body.hud-off #hint,body.hud-off #vidPanel,body.hud-off #nvx-panel,body.hud-off #mxFab,body.hud-off #nv-contador{display:none!important}' +
    '#hudToggle{position:fixed;left:12px;top:12px;z-index:65;padding:8px 14px;border:1px solid rgba(255,211,107,.5);border-radius:14px;background:rgba(10,16,40,.82);color:#fff4dc;font:inherit;font-size:.78rem;cursor:pointer;backdrop-filter:blur(8px);transition:.2s}' +
    '#hudToggle:hover{background:rgba(255,211,107,.2)}' +
    '.nv-nav-row{border-top:1px solid rgba(255,211,107,.22);padding-top:6px;margin-top:2px}' +
    '@media(max-width:700px){#hudToggle{top:auto;bottom:12px;right:12px;left:auto}}';
  document.head.appendChild(st);
  const hb = document.createElement('button'); hb.id = 'hudToggle'; hb.type = 'button'; hb.title = 'Atajo: tecla H'; document.body.appendChild(hb);
  const aplicar = off => { document.body.classList.toggle('hud-off', off); hb.textContent = off ? 'Mostrar interfaz (H)' : 'Ocultar interfaz (H)'; try { localStorage.setItem('xmasHudOff', off ? '1' : '0'); } catch (e) { } };
  hb.onclick = () => aplicar(!document.body.classList.contains('hud-off'));
  let ini = false; try { ini = localStorage.getItem('xmasHudOff') === '1'; } catch (e) { }
  aplicar(ini);

  // Botón de sonido sintetizado
  const bSfx = $('btnSfx');
  if (bSfx && window.NavidadSonidos) {
    const syncSfx = () => {
      const on = window.NavidadSonidos.isEnabled();
      bSfx.textContent = on ? 'Sonido: Sí' : 'Sonido: No';
      bSfx.setAttribute('aria-pressed', on);
    };
    syncSfx();
    bSfx.onclick = () => { window.NavidadSonidos.setEnabled(!window.NavidadSonidos.isEnabled()); syncSfx(); };
  }

  // Modo Foto / Captura Postal PNG
  const bFoto = $('btnFoto');
  if (bFoto) {
    bFoto.onclick = () => {
      try {
        composer.render();
        const src = renderer.domElement;
        const out = document.createElement('canvas');
        out.width = src.width; out.height = src.height;
        const c = out.getContext('2d');
        c.drawImage(src, 0, 0);
        const pad = Math.round(Math.min(out.width, out.height) * 0.025);
        c.strokeStyle = 'rgba(255, 211, 107, 0.85)';
        c.lineWidth = Math.max(3, Math.round(pad * 0.25));
        c.strokeRect(pad, pad, out.width - pad * 2, out.height - pad * 2);
        const fs = Math.max(22, Math.round(out.height * 0.042));
        c.font = 'italic ' + fs + 'px Georgia, serif';
        c.fillStyle = '#fff4dc';
        c.textAlign = 'right';
        c.shadowColor = 'rgba(0,0,0,0.85)';
        c.shadowBlur = 12;
        c.fillText('Feliz Navidad · Un pequeño mundo de luz', out.width - pad * 1.8, out.height - pad * 1.6);
        const a = document.createElement('a');
        a.download = 'postal-navidad-3d.png';
        a.href = out.toDataURL('image/png');
        a.click();
        if (window.NavidadSonidos) window.NavidadSonidos.destello();
      } catch (e) { console.error('Error al capturar postal:', e); }
    };
  }

  // Navegación rápida entre zonas (1-5)
  function irZona(z) {
    if (mode !== 'scene') setMode('scene', true);
    if (z === 'arbol') { controls.autoRotate = true; flyTo(new Vector3(19, 7.5, 27), new Vector3(0, 6.5, 0)); }
    else if (z === 'casa') { controls.autoRotate = false; flyTo(new Vector3(HOUSE.x - 14, groundY(HOUSE.x, HOUSE.z) + 7.5, HOUSE.z + 18), new Vector3(HOUSE.x, groundY(HOUSE.x, HOUSE.z) + 2.5, HOUSE.z)); }
    else if (z === 'pantalla') { const v = pant.vista(); if (v) { controls.autoRotate = false; flyTo(v.pos, v.tar); } }
    else if (z === 'mensajes') { const v = msgr.vista(); if (v) { controls.autoRotate = false; flyTo(v.pos, v.tar); } }
    else if (z === 'baile') { controls.autoRotate = false; flyTo(new Vector3(DANCE_POS.x + 11, groundY(DANCE_POS.x, DANCE_POS.z) + 5.5, DANCE_POS.z + 11), new Vector3(DANCE_POS.x, groundY(DANCE_POS.x, DANCE_POS.z) + 2, DANCE_POS.z)); }
  }
  document.querySelectorAll('[data-cam]').forEach(btn => {
    btn.onclick = () => irZona(btn.dataset.cam);
  });

  // Atajos de teclado globales (H, Espacio, 1-5)
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('.nv-inicio:not(.nv-salir), #mxModal:not([hidden]), .nvx-modal, .nvx-sw, .nv-visor:not([hidden]), .nv-premio')) return;
    if (e.key === 'h' || e.key === 'H') { e.preventDefault(); aplicar(!document.body.classList.contains('hud-off')); }
    else if (e.code === 'Space' && mode === 'scene') { e.preventDefault(); controls.autoRotate = !controls.autoRotate; }
    else if (e.key === '1') irZona('arbol');
    else if (e.key === '2') irZona('casa');
    else if (e.key === '3') irZona('pantalla');
    else if (e.key === '4') irZona('mensajes');
    else if (e.key === '5') irZona('baile');
  });
}
// Módulos que cargan aparte: si alguno falla, el resto de la escena sigue funcionando.
let msgr = { tocado: () => null, hover() {}, siguiente() {}, vista: () => null, update() {}, setModo() {} };
import('./mensajes3d.js')
  .then(m => { msgr = m.crearMensajero({ scene, camera, groundY, pos: MSG_POS }); msgr.setModo(mode); })
  .catch(e => console.error('El monumento de mensajes no cargó (revisa js/mensajes3d.js, js/objetos3d.js y js/objetos3d_extra.js):', e));
let pant = { tocado: () => false, clic() {}, abrirPanel() {}, vista: () => null, update() {}, setModo() {}, tieneVideo: () => false };
import('./pantalla.js')
  .then(m => { pant = m.crearPantalla({ scene, camera, groundY, pos: PANT_POS, mirar: new Vector3(0, 0, 0) }); pant.setModo(mode); })
  .catch(e => console.error('La pantalla gigante no cargó (revisa js/pantalla.js):', e));
let bail = { setModo() {}, update() {} }, lucesC = { setModo() {}, update() {} };
import('./bailarines.js')
  .then(m => {
    bail = m.crearBailarines({
      scene, groundY, pos: DANCE_POS, centro: RING_C, limite: RING_R - 12,
      obstaculos: [
        { x: 0, z: 0, r: 22 },
        { x: HOUSE.x, z: HOUSE.z, r: 22 },
        { x: HOUSE.x * .7, z: HOUSE.z * .7, r: 24 },
        { x: PANT_POS.x, z: PANT_POS.z, r: 24 },
        { x: MSG_POS.x, z: MSG_POS.z, r: 14 }
      ]
    }); bail.setModo(mode);
    lucesC = m.crearLucesCirculo({ scene, groundY, centro: RING_C, radio: RING_R }); lucesC.setModo(mode);
  })
  .catch(e => console.error('Los bailarines no cargaron (revisa js/bailarines.js):', e));
{
  const bv = $('btnPes'); bv.textContent = 'Volver al paisaje'; bv.classList.remove('pes');
  bv.onclick = () => { if (mode !== 'scene') { setMode('scene'); return; } controls.autoRotate = true; flyTo(new Vector3(19, 7.5, 27), new Vector3(0, 6.5, 0)); };
}
updateGoals(); pGoals(); setMode('game', true);

/* ---------- Animacion ---------- */
const clock = new THREE.Clock(), lc = new Color(), tmp = new Vector3();
function gallop(d, t, amp, ph) { d.userData.legs.forEach((l, i) => { const p = t * 7 + ph + (i < 2 ? 0 : Math.PI * .8) + (i % 2) * .5; l.up.rotation.x = Math.sin(p) * .75 * amp; l.low.rotation.x = (.5 + .5 * Math.sin(p + 1.1)) * amp; }); }
let tabOculta = false;
document.addEventListener('visibilitychange', () => {
  tabOculta = document.hidden;
  if (!tabOculta) clock.getDelta();
});
function animate() {
  requestAnimationFrame(animate);
  if (tabOculta) return;
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  snowLayers.forEach(l => l.material.uniforms.uT.value = t); glitter.material.uniforms.uT.value = t;
  for (let i = 0; i < houseBulbs.length; i++) { const k = lightsOn ? .5 + .5 * Math.sin(t * 3 + i) : .03; lc.copy(houseBulbs[i]).multiplyScalar(k * 3); houseHB.setColorAt(i, lc); }
  houseHB.instanceColor.needsUpdate = true;
  warm1.intensity = (lightsOn ? 60 : 4) + Math.sin(t * 3.1) * 5; warm2.intensity = lightsOn ? 40 : 3;
  lightMats.forEach(m => { const k = lightsOn ? 2.0 + 1.0 * Math.sin(t * 2.2 + m.userData.ph) : .15; m.color.copy(m.userData.base).multiplyScalar(Math.max(.2, k)); });
  waterBump.offset.set(t * .02, t * .015);
  houseState.open += (houseState.target - houseState.open) * Math.min(1, dt * 2.2); frontWall.position.y = -4.3 * (houseState.open * houseState.open * (3 - 2 * houseState.open));
  houseWallMat.emissiveIntensity += ((mode === 'scene' ? houseState.hover * (.22 + Math.sin(t * 6) * .08) + .04 * (1 + Math.sin(t * 2)) : 0) - houseWallMat.emissiveIntensity) * .2;
  if (mode !== 'game') {
    folkList.forEach(f => { const p = t * 2 + f.userData.ph; f.position.y = groundY(f.position.x, f.position.z) + Math.max(0, Math.sin(p)) * .06; f.rotation.z = Math.sin(p) * .03; if (f.userData.ry0 === undefined) { f.userData.ry0 = f.rotation.y; f.userData.s0 = f.scale.x; } f.rotation.y = f.userData.ry0 + Math.sin(t * .5 + f.userData.ph) * .22; f.scale.y = f.userData.s0 * (1 + Math.sin(t * 1.8 + f.userData.ph) * .015); });
    groundDeer.forEach(d => { d.userData.head.rotation.x = 1.9 + Math.max(0, Math.sin(t * .6 + d.userData.ph)) * .5; if (d.userData.ry0 === undefined) { d.userData.ry0 = d.rotation.y; d.userData.y0 = d.position.y; } d.rotation.y = d.userData.ry0 + Math.sin(t * .35 + d.userData.ph) * .12; d.position.y = d.userData.y0 + Math.sin(t * 1.3 + d.userData.ph) * .02; gallop(d, t * .25, .07, d.userData.ph); });
    if (window.__muneco) window.__muneco.rotation.z = Math.sin(t * 1.1) * .035;
    const a = t * .16, Rr = 34;
    sleighGroup.position.set(Math.cos(a) * Rr, 17 + Math.sin(t * .9) * 1.4, Math.sin(a) * Rr); sleighGroup.rotation.set(0, -a, Math.sin(t * .9) * .05); sleighGroup.rotateX(Math.cos(t * .9) * .03);
    flyDeer.forEach(d => { gallop(d, t, 1, d.userData.ph); d.position.y = Math.sin(t * 7 + d.userData.ph) * .05; if (d.userData.noseLight) d.userData.noseLight.intensity = 14 + Math.sin(t * 5) * 3; });
    tmp.set(0, 1.3, -2.3); sleighGroup.localToWorld(tmp);
    for (let k = 0; k < 3; k++) { const i = trailI++ % TR; trailPos[i * 3] = tmp.x + R(-.6, .6); trailPos[i * 3 + 1] = tmp.y + R(-.4, .4); trailPos[i * 3 + 2] = tmp.z + R(-.6, .6); trailLife[i] = 1; }
    for (let i = 0; i < TR; i++) { trailLife[i] = Math.max(0, trailLife[i] - dt * .35); trailPos[i * 3 + 1] -= dt * .5; const l = trailLife[i]; trailCol[i * 3] = 1.6 * l; trailCol[i * 3 + 1] = 1.3 * l; trailCol[i * 3 + 2] = .6 * l; }
    trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
    smoke.forEach(s => { s.userData.t = (s.userData.t + dt * .08) % 1; const u = s.userData.t; s.position.set(chimneyTop.x + u * 2.5 + Math.sin(u * 6 + s.id) * .3, chimneyTop.y + u * 7, chimneyTop.z); s.scale.setScalar(.8 + u * 3.5); s.material.opacity = Math.sin(u * Math.PI) * .5; });
    pdecos.forEach(({ g }) => { if (g.userData.tick) g.userData.tick(t); if (g.userData.head && g.userData.psi) g.userData.head.rotation.x = g.userData.psi + Math.max(0, Math.sin(t * .6 + g.position.x)) * .3; });
  }
  for (let i = ppop.length - 1; i >= 0; i--) { const p = ppop[i]; p.t += dt * 2.2; const x = Math.min(1, p.t), s = 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); p.g.scale.setScalar(Math.max(.05, s) * p.g.userData.baseS); if (x >= 1) { p.g.scale.setScalar(p.g.userData.baseS); ppop.splice(i, 1); } }
  for (let i = popping.length - 1; i >= 0; i--) { const p = popping[i]; p.t += dt * 2.2; const x = Math.min(1, p.t), s = 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); p.g.scale.setScalar(Math.max(.05, s)); if (x >= 1) { p.g.scale.setScalar(1); popping.splice(i, 1); } }
  decos.forEach(d => { if (d.g.userData.spin) d.g.userData.spin.rotation.y = Math.sin(t * .8) * .5; });
  if (tw.t > 0) { tw.t -= dt; const f = 1 - Math.exp(-dt * 3.5); camera.position.lerp(tw.pos, f); controls.target.lerp(tw.tar, f); }
  msgr.update(dt, t); pant.update(dt, t); bail.update(dt, t); lucesC.update(dt, t); controls.update(); composer.render();
  if (!window._ready) { window._ready = 1; const l = $('loading'); if (l) l.remove(); }
}
animate();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });
