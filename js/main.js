import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ------------------------------------------------------------------ data */
const GROUPS = {
  me:       { name:'Me',       color:'#ffffff' },
  ideas:    { name:'Ideas',    color:'#ff6ad5' },
  projects: { name:'Projects', color:'#4fd8ff' },
  reading:  { name:'Reading',  color:'#ffd166' },
  people:   { name:'People',   color:'#6dff9c' },
  journal:  { name:'Journal',  color:'#b08cff' },
  code:     { name:'Code',     color:'#ff9a4a' },
  health:   { name:'Health',   color:'#ff5a6e' },
};
const SEED = {
  ideas:    [['Floating cities','What if neighbourhoods drifted like islands and docked when friends met?'],
             ['Dream journal app','Voice-record dreams at 6am, auto-tag recurring symbols.'],
             ['Ambient music generator','Weather + time of day → generative soundscape.'],
             ['Garden robot','Tiny rover that waters plants based on soil sensors.'],
             ['Memory palace game','Walk through rooms where each object holds a fact.']],
  projects: [['Mind Island','This! A 3D second brain: cabin = places, sky = thoughts.'],
             ['Portfolio v3','Make it feel like a place, not a page.'],
             ['Plant tracker','Log watering + light; nudge me before they droop.'],
             ['Weekend game jam','Theme: "small worlds". 48 hours.']],
  reading:  [['Thinking, Fast and Slow','System 1 vs System 2. Notice when I am guessing.'],
             ['Building a Second Brain','Capture → Organize → Distill → Express.'],
             ['The Design of Everyday Things','Affordances and signifiers. Doors should explain themselves.'],
             ['Dune','Fear is the mind-killer. Reread the desert chapters.'],
             ['Atomic Habits','Make it obvious, attractive, easy, satisfying.']],
  people:   [['Mom','Call on Sundays. Ask about the garden.'],
             ['Ari — mentor','Monthly coffee. Asked me: what would you build for fun?'],
             ['Book club','Next pick: Dune Messiah.'],
             ['Design friends','Share Mind Island prototype for feedback.']],
  journal:  [['Morning pages','Three pages, no editing, before the phone.'],
             ['Gratitude','Small things count: warm tea, good light.'],
             ['Weekly review','Sunday evening: empty inboxes, pick 3 priorities.'],
             ['Big goals 2027','Ship one thing people love. Run a half marathon.']],
  code:     [['Three.js','Scenes, cameras, renderers. Instancing for many objects.'],
             ['Shaders','Fragment shaders paint pixels; vertex shaders move points.'],
             ['Force layouts','Repulsion between nodes + springs along links.'],
             ['TypeScript tips','Prefer unions to enums; satisfies is great.'],
             ['Git cheatsheet','git switch -c, git restore, git log --oneline --graph']],
  health:   [['Sleep log','Best nights: no screens after 22:30.'],
             ['Running plan','3 runs a week, one long. Build up 10% per week.'],
             ['Meditation','10 minutes, breath counting to ten.'],
             ['Recipes','Miso soup, dal, overnight oats.']],
};
const HUB_NOTES = {
  me:'The centre of everything. Each colour is a part of my life; lines are how thoughts connect.',
  ideas:'Seeds. Half-formed, allowed to be silly.', projects:'Things I am actively building.',
  reading:'Books and what stuck with me.', people:'The people who shape my thinking.',
  journal:'Reflection, reviews and goals.', code:'Technical notes and snippets.', health:'Body and mind maintenance.'
};
const CROSS = [['Mind Island','Three.js'],['Mind Island','Force layouts'],['Mind Island','Building a Second Brain'],
  ['Mind Island','Memory palace game'],['Plant tracker','Garden robot'],['Atomic Habits','Weekly review'],
  ['Atomic Habits','Running plan'],['Morning pages','Dream journal app'],['Book club','Dune'],['Ari — mentor','Portfolio v3'],
  ['Shaders','Floating cities'],['Meditation','Gratitude'],['Weekend game jam','Memory palace game'],
  ['Design friends','Mind Island'],['Sleep log','Dream journal app'],['Ambient music generator','Shaders']];

const STORE_KEY = 'mindisland.v1';
let store = { edits:{}, added:[] };
try { store = { ...store, ...JSON.parse(localStorage.getItem(STORE_KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {} };

/* seeded random so the layout is the same every visit */
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ------------------------------------------------------------------ renderer / scene */
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.id = 'labels';
document.body.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#04050b');
scene.fog = new THREE.FogExp2('#04050b', 0.0065);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(9, 6, 13);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.target.set(0, 2, 0); controls.minDistance = 2; controls.maxDistance = 140;
controls.autoRotateSpeed = 0.35;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.55, 0.78);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* lights */
scene.add(new THREE.HemisphereLight('#7f8cff', '#2a3a18', 0.55));
const moon = new THREE.DirectionalLight('#aabaff', 1.1);
moon.position.set(-14, 22, 10); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left:-14, right:14, top:14, bottom:-14, near:1, far:60 });
scene.add(moon);

/* ------------------------------------------------------------------ helpers */
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness:0.8, metalness:0, ...o });
function box(w, h, d, color, x, y, z, parent, o) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cyl(rt, rb, h, color, x, y, z, parent, seg = 16, o) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function sphere(r, color, x, y, z, parent, o) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(color, { flatShading:true, ...o }));
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.55)');
  gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function glow(color, size, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, color, transparent:true, opacity,
    blending:THREE.AdditiveBlending, depthWrite:false }));
  s.scale.setScalar(size); return s;
}

/* ------------------------------------------------------------------ sky */
{
  const n = 3500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(160 + Math.random() * 200);
    pos.set([v.x, v.y, v.z], i * 3);
    const c = new THREE.Color().setHSL(0.6 + Math.random() * 0.15, 0.4, 0.6 + Math.random() * 0.4);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size:1.1, vertexColors:true, fog:false, transparent:true, opacity:.85 })));
}
/* floating dust near the island */
const dust = (() => {
  const n = 400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(Math.random() - .5) * 50, Math.random() * 30 - 8, (Math.random() - .5) * 50], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size:.12, color:'#cdd6ff', transparent:true, opacity:.6, depthWrite:false }));
  scene.add(p); return p;
})();

/* ------------------------------------------------------------------ island */
const island = new THREE.Group(); scene.add(island);
{
  const grass = cyl(10.5, 10, 0.8, '#4f9a3c', 0, -0.4, 0, island, 56);
  grass.material.flatShading = true;
  const rockG = new THREE.ConeGeometry(10, 11, 28, 6);
  const p = rockG.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 5.4) { p.setX(i, p.getX(i) * (0.85 + rand() * 0.3)); p.setZ(i, p.getZ(i) * (0.85 + rand() * 0.3)); p.setY(i, y + (rand() - .5) * 0.8); }
  }
  rockG.computeVertexNormals();
  const rock = new THREE.Mesh(rockG, mat('#6b4a33', { flatShading:true }));
  rock.rotation.x = Math.PI; rock.position.y = -6.3; rock.receiveShadow = true; island.add(rock);
  /* dirt band */
  cyl(10.05, 9.6, 1.2, '#5a3b27', 0, -1.3, 0, island, 56).material.flatShading = true;

  /* pond */
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), mat('#3fa9ff', { roughness:.1, metalness:.2, emissive:'#0b3a77' }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(-6.3, 0.02, 4.2); island.add(pond);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; sphere(.28, '#8a8f99', -6.3 + Math.cos(a) * 1.95, .1, 4.2 + Math.sin(a) * 1.95, island); }

  /* trees */
  const tree = (x, z, s) => {
    cyl(.18 * s, .25 * s, 1.4 * s, '#6a4428', x, .7 * s, z, island, 8);
    sphere(1.0 * s, '#2f7d34', x, 1.9 * s, z, island);
    sphere(.75 * s, '#3c9440', x + .4 * s, 2.5 * s, z - .2 * s, island);
  };
  [[-8, -3, 1.2], [7.6, 4.8, 1], [-4, -7.6, 1.3], [8.2, -3.8, .9], [3, 8.2, .8], [-8.6, 1.2, .8]].forEach(t => tree(...t));

  /* mushrooms */
  const mush = (x, z, s, color) => {
    cyl(.18 * s, .25 * s, 1 * s, '#efe6d6', x, .5 * s, z, island, 10);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.7 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(color));
    cap.position.set(x, 1 * s, z); cap.castShadow = true; island.add(cap);
    for (let i = 0; i < 5; i++) {
      const a = rand() * 6.28, r = .3 + rand() * .3;
      sphere(.07 * s, '#ffffff', x + Math.cos(a) * r * s, 1 * s + Math.sqrt(Math.max(0, .49 - r * r * .9)) * s, z + Math.sin(a) * r * s, island);
    }
  };
mush(2.6, -8.4, 2.2, '#9b6bff'); mush(7.4, 7, .9, '#e8443a'); mush(-7, 6.8, 1, '#e8443a'); mush(-2.8, 8.6, .8, '#e8443a'); mush(6.5, -6.5, 1.2, '#ff7ad9');

  /* flowers + grass tufts */
  for (let i = 0; i < 90; i++) {
    const a = rand() * 6.28, r = 5.4 + rand() * 4.6, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x + 6.3, z - 4.2) < 2.3) continue;
    if (rand() < .4) sphere(.11, ['#ffd166', '#ff6ad5', '#ffffff', '#ff8a5c'][i % 4], x, .2, z, island, { emissive:'#221100' });
    else { const t = new THREE.Mesh(new THREE.ConeGeometry(.12, .45, 4), mat('#5fb544', { flatShading:true })); t.position.set(x, .22, z); island.add(t); }
  }
}

/* waterfalls */
const fallTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#7cc8ff'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${.2 + Math.random() * .6})`; g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 3, 20 + Math.random() * 60); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const falls = [];
[[-8.1, 5.6, .95], [9.1, -1.2, -1.6]].forEach(([x, z, rot]) => {
  const tex = fallTex.clone(); tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 12), new THREE.MeshBasicMaterial({ map:tex, transparent:true, opacity:.75, side:THREE.DoubleSide, depthWrite:false }));
  m.position.set(x, -6, z); m.rotation.y = rot; island.add(m); falls.push(tex);
  const mist = glow('#9fd6ff', 4, .35); mist.position.set(x, -11.5, z); island.add(mist);
});

/* ------------------------------------------------------------------ cabin */
const cabin = new THREE.Group(); scene.add(cabin);
const hotspots = [];   // { group, title, node, marker }
const WOOD = '#a8693a', DARK = '#1b1d24';
const W = 9, D = 7, H = 4.4;
box(W + .4, .4, D + .4, '#7a4a28', 0, .2, 0, cabin);
/* floor planks */
for (let i = 0; i < 12; i++) box(W, .02, D / 12 - .03, i % 2 ? '#b8773f' : '#a86a36', 0, .41, -D / 2 + D / 24 + i * D / 12, cabin);
/* frame posts */
for (const x of [-W / 2, 0, W / 2]) for (const z of [-D / 2, D / 2]) box(.14, H, .14, DARK, x, .4 + H / 2, z, cabin);
for (const z of [-D / 2, D / 2]) box(W, .14, .14, DARK, 0, .4 + H, z, cabin);
for (const x of [-W / 2, W / 2]) box(.14, .14, D, DARK, x, .4 + H, 0, cabin);
for (const x of [-W / 2, W / 2]) box(.14, H, .14, DARK, x, .4 + H / 2, 0, cabin);
box(W, .1, .1, DARK, 0, .4 + H / 2, D / 2, cabin);
/* glass */
const glass = new THREE.MeshPhysicalMaterial({ color:'#a9dcff', transparent:true, opacity:.1, roughness:.05, metalness:0, depthWrite:false, side:THREE.DoubleSide });
const pane = (w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; cabin.add(m); };
pane(W, H, 0, .4 + H / 2, -D / 2); pane(W, H, 0, .4 + H / 2, D / 2);
pane(D, H, -W / 2, .4 + H / 2, 0, Math.PI / 2); pane(D, H, W / 2, .4 + H / 2, 0, Math.PI / 2);
{ const r = new THREE.Mesh(new THREE.PlaneGeometry(W, D), glass); r.rotation.x = -Math.PI / 2; r.position.y = .4 + H; cabin.add(r); }
/* loft */
const LY = 2.55;
box(W - .2, .22, 3, WOOD, 0, LY, -D / 2 + 1.6, cabin);
for (let x = -W / 2 + .3; x <= W / 2 - .2; x += .55) box(.05, .7, .05, DARK, x, LY + .45, -D / 2 + 3.05, cabin);
box(W - .2, .06, .08, DARK, 0, LY + .8, -D / 2 + 3.05, cabin);
/* inner stairs to loft (right side) */
for (let i = 0; i < 7; i++) box(1.1, .16, .42, WOOD, W / 2 - .75, .5 + i * .31, -D / 2 + 3.3 + (6 - i) * .38, cabin);
/* front steps */
for (let i = 0; i < 3; i++) box(2.4, .15, .5, '#8b5530', 0, .32 - i * .14, D / 2 + .45 + i * .48, cabin);
/* chimney */
cyl(.18, .18, 2.6, '#2a2a2e', 3.2, 3.9, 2.2, cabin);

/* rug */
{ const r = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), mat('#8e1f2c', { roughness:1 }));
  r.rotation.x = -Math.PI / 2; r.position.set(-.4, .43, 1.6); r.receiveShadow = true; cabin.add(r);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.1), mat('#b3333f', { roughness:1 }));
  b.rotation.x = -Math.PI / 2; b.position.set(-.4, .435, 1.6); cabin.add(b); }

function hotspot(title, node, build, markerY = 1.2) {
  const g = new THREE.Group(); build(g); cabin.add(g);
  g.traverse(o => { if (o.isMesh) o.userData.hot = g; });
  const box3 = new THREE.Box3().setFromObject(g), c = box3.getCenter(new THREE.Vector3());
  const marker = new THREE.Mesh(new THREE.TorusGeometry(.16, .04, 8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(GROUPS[node].color).multiplyScalar(2.5) }));
  marker.position.set(c.x, box3.max.y + .45, c.z); cabin.add(marker);
  const h = { group:g, title, node, marker, center:c }; g.userData.hotspot = h; hotspots.push(h); return h;
}

/* desk + monitor  → Code */
const screenTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#071226'; g.fillRect(0, 0, 256, 160);
  const cols = ['#4fd8ff', '#ff9a4a', '#b08cff', '#6dff9c', '#ffd166'];
  for (let y = 12; y < 150; y += 11) { let x = 10 + (Math.random() * 3 | 0) * 12; while (x < 230 && Math.random() < .8) { const w = 10 + Math.random() * 40; g.fillStyle = cols[Math.random() * 5 | 0]; g.fillRect(x, y, w, 5); x += w + 6; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
hotspot('Desk — Code notes', 'code', g => {
  box(2.6, .1, 1.1, '#7a4a28', 0, 1.25, 0, g);
  for (const x of [-1.2, 1.2]) for (const z of [-.45, .45]) box(.08, .85, .08, DARK, x, .82, z, g);
  box(1.3, .8, .06, '#111', 0, 1.82, -.3, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .7), new THREE.MeshBasicMaterial({ map:screenTex, color:'#bfd' }));
  scr.position.set(0, 1.82, -.265); g.add(scr);
  box(.1, .3, .1, '#111', 0, 1.42, -.32, g);
  box(.7, .03, .25, '#333', 0, 1.31, .15, g);
  cyl(.08, .07, .18, '#ffd166', .9, 1.39, .1, g, 10);
  box(.6, .5, .6, '#3d3f4c', 0, .7, .75, g); box(.6, .6, .08, '#3d3f4c', 0, 1.1, 1.05, g);
  g.position.set(-2.6, 0, -.6);
});
/* bookshelf → Reading */
hotspot('Bookshelf', 'reading', g => {
  box(.45, 2.9, 2.2, '#5d3a22', 0, 1.85, 0, g);
  const bc = ['#e8443a', '#ffd166', '#4fd8ff', '#6dff9c', '#b08cff', '#ff9a4a', '#f2efe6', '#2e6bd8'];
  for (let s = 0; s < 4; s++) {
    box(.47, .05, 2.2, '#3f2615', 0, .6 + s * .7, 0, g);
    let z = -1;
    while (z < .95) { const w = .08 + rand() * .1, h = .38 + rand() * .22; box(.3, h, w, bc[(rand() * 8) | 0], .02, .63 + s * .7 + h / 2, z + w / 2, g); z += w + .015; }
  }
  g.position.set(W / 2 - .45, 0, 1.6);
});
/* armchair + lamp → Journal */
const lampLight = new THREE.PointLight('#ffb066', 18, 12, 1.6); lampLight.position.set(-2.9, 2.4, 2.6); lampLight.castShadow = true; cabin.add(lampLight);
hotspot('Reading chair — Journal', 'journal', g => {
  box(1.2, .45, 1.1, '#d9a441', 0, .75, 0, g);
  box(1.2, .9, .25, '#d9a441', 0, 1.3, -.45, g);
  box(.2, .55, 1.1, '#c8923a', -.6, 1.05, 0, g); box(.2, .55, 1.1, '#c8923a', .6, 1.05, 0, g);
  box(.5, .06, .7, '#f2efe6', .1, 1.02, .1, g); // open notebook
  cyl(.03, .03, 1.9, DARK, -1.1, 1.35, -.2, g, 6);
  cyl(.15, .3, .35, '#f4e3c1', -1.1, 2.35, -.2, g, 14, { emissive:'#ffb066', emissiveIntensity:1.4 });
  g.position.set(-1.8, 0, 2.2); g.rotation.y = .5;
});
/* stove → Health */
const fire = new THREE.PointLight('#ff7a2a', 10, 7, 1.6); fire.position.set(3.2, 1.2, 2.6); cabin.add(fire);
hotspot('Wood stove — Health', 'health', g => {
  box(.9, 1, .8, '#26262b', 0, .95, 0, g, { metalness:.5, roughness:.4 });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.5, .35), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3a').multiplyScalar(2) }));
  win.position.set(0, .95, .41); g.add(win);
  for (let i = 0; i < 3; i++) cyl(.08, .08, .6, '#7a4a28', -.8, .5 + i * .16, .1 * i, g, 8).rotation.z = Math.PI / 2;
  g.position.set(3.2, 0, 2.2);
});
/* loft: terrarium desk → Ideas */
hotspot('Terrarium — Ideas', 'ideas', g => {
  box(2.4, .1, 1, '#7a4a28', 0, 1.05, 0, g);
  for (const x of [-1.1, 1.1]) box(.08, 1, .9, DARK, x, .5, 0, g);
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.1, .7, .6), new THREE.MeshPhysicalMaterial({ color:'#cfefff', transparent:true, opacity:.22, roughness:0, depthWrite:false }));
  t.position.set(0, 1.45, 0); g.add(t);
  box(1.1, .1, .6, '#4a3020', 0, 1.15, 0, g);
  sphere(.22, '#3fa34a', -.25, 1.32, 0, g); sphere(.28, '#2f8a3c', .2, 1.36, .05, g); sphere(.08, '#ffd166', .35, 1.6, -.1, g, { emissive:'#ffaa00', emissiveIntensity:2 });
  g.position.set(-1.2, LY + .11, -D / 2 + 1.1);
});
/* loft: picture frame → People */
hotspot('Photo wall — People', 'people', g => {
  box(1, 1.2, .06, '#f2efe6', 0, 1.2, 0, g);
  const c = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), new THREE.MeshBasicMaterial({ color:'#4fc8ff' })); c.position.set(0, 1.2, .04); g.add(c);
  box(.8, .9, .06, '#f2efe6', 1.1, 1.05, 0, g);
  const c2 = new THREE.Mesh(new THREE.CircleGeometry(.2, 24), new THREE.MeshBasicMaterial({ color:'#ff6ad5' })); c2.position.set(1.1, 1.05, .04); g.add(c2);
  g.position.set(1.4, LY + .11, -D / 2 + .12);
});
/* loft beanbag + big plant → Projects (whiteboard) */
hotspot('Whiteboard — Projects', 'projects', g => {
  box(1.8, 1.1, .05, '#f7f7fb', 0, 1.4, 0, g);
  const sticky = ['#ffd166', '#ff6ad5', '#4fd8ff', '#6dff9c'];
  for (let i = 0; i < 6; i++) box(.25, .25, .02, sticky[i % 4], -.6 + (i % 3) * .55, 1.6 - (i / 3 | 0) * .4, .04, g);
  for (const x of [-.8, .8]) box(.05, 1.4, .05, DARK, x, .7, .1, g);
  g.position.set(-W / 2 + .5, .4, -1.2); g.rotation.y = Math.PI / 2;
});
/* decor plants */
const plant = (x, y, z, s = 1) => { cyl(.25 * s, .18 * s, .4 * s, '#c96f3c', x, y + .2 * s, z, cabin, 10); sphere(.4 * s, '#3c9440', x, y + .65 * s, z, cabin); sphere(.3 * s, '#2f7d34', x + .2 * s, y + .9 * s, z - .1 * s, cabin); };
plant(-W / 2 + .5, .4, 3, 1.2); plant(W / 2 - .5, .4, -1, 1); plant(-W / 2 + .5, LY + .11, -D / 2 + .5, .9); plant(3.4, LY + .11, -D / 2 + .5, 1.1); plant(1.6, .4, 3.1, .8);
box(1.4, .5, 1, '#5a6bff', 3.1, LY + .36, -D / 2 + 1.7, cabin);  // loft couch
/* warm interior light */
const roomLight = new THREE.PointLight('#ffc98a', 14, 14, 1.4); roomLight.position.set(0, 4, 0); cabin.add(roomLight);
cabin.position.y = 0;

/* ------------------------------------------------------------------ knowledge graph */
const graph = new THREE.Group(); scene.add(graph);
const nodes = [], byId = new Map(), links = [];
const addNode = (id, label, group, note, hub = false) => {
  const n = { id, label, group, note, hub, pos:new THREE.Vector3(), links:new Set() }; nodes.push(n); byId.set(id, n); return n;
};
const linkKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const linkSet = new Set();
const addLink = (a, b) => { const k = linkKey(a, b); if (a === b || linkSet.has(k)) return; linkSet.add(k); links.push({ a, b }); byId.get(a).links.add(b); byId.get(b).links.add(a); };

const ME = addNode('me', 'Me', 'me', HUB_NOTES.me, true);
ME.pos.set(0, 15, 0); ME.fixed = true;
const hubKeys = Object.keys(SEED);
hubKeys.forEach((g, i) => {
  const hub = addNode('hub:' + g, GROUPS[g].name, g, HUB_NOTES[g], true);
  const a = i / hubKeys.length * Math.PI * 2;
  hub.pos.set(Math.cos(a) * 21, 9 + Math.sin(i * 1.9) * 5, Math.sin(a) * 21);
  addLink('me', hub.id);
  SEED[g].forEach(([label, note]) => {
    const n = addNode(label, label, g, note);
    n.pos.copy(hub.pos).add(new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(4 + rand() * 3));
    addLink(hub.id, n.id);
  });
});
CROSS.forEach(([a, b]) => addLink(a, b));

/* force relax */
(function relax(iter = 260) {
  const C = new THREE.Vector3(0, 4, 0), d = new THREE.Vector3();
  for (let it = 0; it < iter; it++) {
    const f = nodes.map(() => new THREE.Vector3());
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      d.subVectors(nodes[i].pos, nodes[j].pos); const l = Math.max(d.length(), .6);
      const k = 30 / (l * l); d.multiplyScalar(k / l); f[i].add(d); f[j].sub(d);
    }
    for (const { a, b } of links) {
      const A = byId.get(a), B = byId.get(b), ia = nodes.indexOf(A), ib = nodes.indexOf(B);
      d.subVectors(B.pos, A.pos); const l = d.length(), rest = (A.hub && B.hub) ? 20 : 5.5;
      d.multiplyScalar((l - rest) * 0.06 / Math.max(l, .01)); f[ia].add(d); f[ib].sub(d);
    }
    nodes.forEach((n, i) => {
      if (n.fixed) return;
      d.subVectors(n.pos, C); const r = d.length();
      if (r < 15) f[i].add(d.clone().multiplyScalar((15 - r) * .3 / r));   // keep clear of the island
      f[i].y += (8 - n.pos.y) * .004;
      n.pos.add(f[i].clampLength(0, 1.2));
    });
  }
})();

function attachVisual(n) {
  const col = new THREE.Color(GROUPS[n.group].color);
  const r = n.id === 'me' ? 1.1 : n.hub ? .7 : .3 + Math.min(n.links.size, 6) * .03;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(n.hub ? 2.6 : 1.9), transparent:true }));
  mesh.position.copy(n.pos); mesh.userData.node = n; graph.add(mesh);
  const g = glow(col, r * (n.hub ? 9 : 7), n.hub ? .55 : .4); mesh.add(g);
  const div = document.createElement('div');
  div.className = 'label' + (n.hub ? ' hub' : '');
  div.innerHTML = `<span class="dot" style="background:${GROUPS[n.group].color}"></span>${n.label}`;
  div.addEventListener('click', e => { e.stopPropagation(); select(n.id, true); });
  const lab = new CSS2DObject(div); lab.position.set(0, r + .45, 0); mesh.add(lab);
  Object.assign(n, { mesh, glowS:g, div, color:col, r, phase:rand() * 6.28 });
}
function attachLink(l) {
  const A = byId.get(l.a), B = byId.get(l.b);
  const g = new THREE.BufferGeometry().setFromPoints([A.pos, B.pos]);
  const c = (B.hub && !A.hub ? B : A).color;
  const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color:c, transparent:true, opacity:.22, blending:THREE.AdditiveBlending, depthWrite:false }));
  graph.add(line); l.line = line;
}
nodes.forEach(attachVisual); links.forEach(attachLink);

/* anchors: cabin object → its hub */
const anchors = hotspots.map(h => {
  const hub = byId.get('hub:' + h.node), from = h.marker.position.clone();
  const curve = new THREE.QuadraticBezierCurve3(from, from.clone().lerp(hub.pos, .5).add(new THREE.Vector3(0, 6, 0)), hub.pos);
  const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
  const line = new THREE.Line(g, new THREE.LineDashedMaterial({ color:hub.color, dashSize:.4, gapSize:.3, transparent:true, opacity:.35, blending:THREE.AdditiveBlending, depthWrite:false }));
  line.computeLineDistances(); scene.add(line); return { h, line, curve };
});

/* restore user-added + edits */
for (const a of store.added) {
  if (byId.has(a.id) || !byId.has(a.parent)) continue;
  const n = addNode(a.id, a.label, a.group, a.note); n.pos.fromArray(a.pos); attachVisual(n);
  addLink(a.parent, a.id); attachLink(links[links.length - 1]);
}
for (const [id, e] of Object.entries(store.edits)) { const n = byId.get(id); if (!n) continue; if (e.label) setLabel(n, e.label); if (e.note != null) n.note = e.note; }
function setLabel(n, label) { n.label = label; n.div.innerHTML = `<span class="dot" style="background:${GROUPS[n.group].color}"></span>${label}`; }

/* signal pulses walking the graph */
const pulses = Array.from({ length:46 }, () => {
  const s = glow('#ffffff', .9, .9); graph.add(s);
  const l = links[(rand() * links.length) | 0];
  return { s, from:l.a, to:l.b, t:rand(), speed:.25 + rand() * .45 };
});
function stepPulse(p, dt) {
  p.t += dt * p.speed;
  if (p.t >= 1) {
    const nb = [...byId.get(p.to).links]; p.from = p.to; p.to = nb[(Math.random() * nb.length) | 0] ?? p.from; p.t = 0;
  }
  const A = byId.get(p.from), B = byId.get(p.to);
  p.s.position.lerpVectors(A.pos, B.pos, p.t); p.s.material.color.copy(B.color);
  p.s.material.opacity = (selected && !(highlight.has(p.from) && highlight.has(p.to))) ? .12 : .9;
}

/* ------------------------------------------------------------------ selection & UI */
let selected = null; const highlight = new Set();
const panel = document.getElementById('panel'), pTitle = document.getElementById('pTitle'), pBody = document.getElementById('pBody');
const pGroup = document.getElementById('pGroup'), pLinks = document.getElementById('pLinks');

function select(id, fly = false) {
  const n = byId.get(id); if (!n) return;
  selected = n; highlight.clear(); highlight.add(id); n.links.forEach(x => highlight.add(x));
  panel.classList.remove('hidden');
  pGroup.textContent = GROUPS[n.group].name; pGroup.style.background = GROUPS[n.group].color;
  pTitle.textContent = n.label; pBody.value = n.note || '';
  pLinks.innerHTML = '';
  [...n.links].map(x => byId.get(x)).sort((a, b) => b.hub - a.hub).forEach(m => {
    const b = document.createElement('button'); b.innerHTML = `<span class="dot" style="display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;background:${GROUPS[m.group].color}"></span>${m.label}`;
    b.onclick = () => select(m.id, true); pLinks.appendChild(b);
  });
  if (fly) {
    const dir = camera.position.clone().sub(n.pos).normalize();
    flyTo(n.pos.clone().add(dir.multiplyScalar(n.hub ? 16 : 10)), n.pos);
  }
}
function deselect() { selected = null; highlight.clear(); panel.classList.add('hidden'); }
document.getElementById('close').onclick = deselect;
pBody.addEventListener('input', () => { if (!selected) return; selected.note = pBody.value; (store.edits[selected.id] ??= {}).note = pBody.value; save(); });
pTitle.addEventListener('input', () => { if (!selected) return; const t = pTitle.textContent.trim(); if (!t) return; setLabel(selected, t); (store.edits[selected.id] ??= {}).label = t; save(); refreshList(); });
pTitle.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pTitle.blur(); } });

document.getElementById('addForm').addEventListener('submit', e => {
  e.preventDefault(); const inp = document.getElementById('addInput'), label = inp.value.trim();
  if (!label || !selected) return;
  const parent = selected, group = parent.group === 'me' ? 'ideas' : parent.group;
  const id = 'u:' + Date.now();
  const n = addNode(id, label, group, '');
  const out = parent.pos.clone().sub(new THREE.Vector3(0, 4, 0)).normalize();
  n.pos.copy(parent.pos).add(out.add(new THREE.Vector3().randomDirection().multiplyScalar(.8)).normalize().multiplyScalar(4.5));
  attachVisual(n); addLink(parent.id, id); attachLink(links[links.length - 1]);
  n.mesh.scale.setScalar(.01); n.born = performance.now();
  store.added.push({ id, label, group, note:'', parent:parent.id, pos:n.pos.toArray() }); save();
  inp.value = ''; refreshList(); select(id, true);
});

const dl = document.getElementById('nodeList');
function refreshList() { dl.innerHTML = nodes.map(n => `<option value="${n.label.replace(/"/g, '&quot;')}">`).join(''); }
refreshList();
document.getElementById('search').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; const q = e.target.value.trim().toLowerCase(); if (!q) return;
  const n = nodes.find(n => n.label.toLowerCase() === q) || nodes.find(n => n.label.toLowerCase().includes(q));
  if (n) { stopTour(); select(n.id, true); e.target.blur(); }
});
document.getElementById('legend').innerHTML = Object.entries(GROUPS).filter(([k]) => k !== 'me')
  .map(([k, g]) => `<span data-g="${k}"><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;background:${g.color}"></span>${g.name}</span>`).join('');
document.getElementById('legend').addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) { stopTour(); select('hub:' + g, true); } });

/* ------------------------------------------------------------------ camera moves */
let fly = null;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function flyTo(pos, target, dur = 1.8) {
  fly = { p0:camera.position.clone(), t0:controls.target.clone(), p1:pos.clone(), t1:target.clone(), s:performance.now(), d:dur * 1000 };
}
const VIEWS = {
  inside: [new THREE.Vector3(7.5, 5.5, 11), new THREE.Vector3(0, 1.8, 0)],
  brain:  [new THREE.Vector3(0, 26, 62), new THREE.Vector3(0, 7, 0)],
};
document.getElementById('bInside').onclick = () => { stopTour(); deselect(); flyTo(...VIEWS.inside); };
document.getElementById('bBrain').onclick = () => { stopTour(); deselect(); flyTo(...VIEWS.brain, 2.4); };

function focusHotspot(h) {
  const c = new THREE.Box3().setFromObject(h.group).getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(c.x * .2, 0, 1).normalize();
  if (Math.abs(c.x) > 3.5) dir.set(-Math.sign(c.x), 0, .6).normalize();
  flyTo(c.clone().add(dir.multiplyScalar(4.2)).add(new THREE.Vector3(0, 1.4, 0)), c);
  select('hub:' + h.node);
  activeAnchor = h;
}
let activeAnchor = null;

/* tour */
let tour = null;
const bTour = document.getElementById('bTour');
function stopTour() { if (tour) { clearTimeout(tour); tour = null; bTour.classList.remove('on'); bTour.textContent = '▶ Tour'; } }
bTour.onclick = () => {
  if (tour) return stopTour();
  bTour.classList.add('on'); bTour.textContent = '■ Stop';
  const steps = [
    () => { deselect(); flyTo(...VIEWS.inside); },
    ...hotspots.slice(0, 4).map(h => () => focusHotspot(h)),
    () => { deselect(); activeAnchor = null; flyTo(...VIEWS.brain, 3); },
    ...['hub:projects', 'Mind Island', 'hub:reading', 'hub:ideas', 'me'].map(id => () => select(id, true)),
    () => { deselect(); flyTo(...VIEWS.brain, 2.5); },
  ];
  let i = 0; const next = () => { steps[i++ % steps.length](); tour = setTimeout(next, 3600); }; next();
};

/* ------------------------------------------------------------------ picking */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let hovered = null, downAt = null, lastInput = performance.now();
const pickables = () => [...nodes.map(n => n.mesh), ...hotspots.flatMap(h => { const a = []; h.group.traverse(o => o.isMesh && a.push(o)); return a; })];
function pick(e) {
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables(), false)[0];
  if (!hit) return null;
  if (hit.object.userData.node) return { node:hit.object.userData.node };
  return { hot:hit.object.userData.hot.userData.hotspot };
}
function setHover(h) {
  if (hovered?.hot) hovered.hot.group.traverse(o => o.isMesh && o.material.emissive && o.material.emissive.setHex(0x000000));
  hovered = h;
  if (h?.hot) h.hot.group.traverse(o => o.isMesh && o.material.emissive && o.material.emissive.setHex(0x2a2a40));
  renderer.domElement.style.cursor = h ? 'pointer' : '';
}
renderer.domElement.addEventListener('pointermove', e => { lastInput = performance.now(); controls.autoRotate = false; setHover(pick(e)); });
renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; lastInput = performance.now(); fly = null; controls.enabled = true; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  stopTour(); const h = pick(e);
  if (!h) { deselect(); activeAnchor = null; return; }
  if (h.node) { activeAnchor = null; select(h.node.id, true); } else focusHotspot(h.hot);
});
addEventListener('wheel', () => { lastInput = performance.now(); fly = null; }, { passive:true });
addEventListener('keydown', e => { if (e.key === 'Escape') { deselect(); stopTour(); } });

/* ------------------------------------------------------------------ loop */
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
function frame() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, now = performance.now();

  if (fly) {
    controls.enabled = false;
    const k = Math.min(1, (now - fly.s) / fly.d), e = ease(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    camera.position.y += Math.sin(Math.PI * e) * fly.p0.distanceTo(fly.p1) * .08;
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (k >= 1) { fly = null; controls.enabled = true; }
  }
  controls.autoRotate = !fly && !tour && now - lastInput > 9000;
  controls.update();

  /* island bob */
  island.position.y = cabin.position.y = Math.sin(t * .5) * .15;
  falls.forEach(tx => tx.offset.y += dt * .9);
  dust.rotation.y += dt * .01;
  fire.intensity = 9 + Math.sin(t * 13) * 1.2 + Math.sin(t * 7.3) * .8;

  /* nodes */
  const dimming = !!selected;
  for (const n of nodes) {
    const hi = highlight.has(n.id), hov = hovered?.node === n;
    let s = 1 + Math.sin(t * 1.6 + n.phase) * .07;
    if (hi) s *= n === selected ? 1.6 : 1.25; if (hov) s *= 1.3;
    if (n.born) { const k = Math.min(1, (now - n.born) / 700); s *= ease(k); if (k >= 1) n.born = 0; }
    n.mesh.scale.setScalar(s);
    const target = dimming && !hi ? .18 : 1;
    n.mesh.material.opacity += (target - n.mesh.material.opacity) * .15;
    n.glowS.material.opacity = n.mesh.material.opacity * (n.hub ? .55 : .4) * (hi && dimming ? 1.6 : 1);
    const dist = tmp.copy(n.pos).distanceTo(camera.position);
    const showLabel = n.hub || hi || hov || dist < 22;
    n.div.style.opacity = showLabel ? (dimming && !hi ? .25 : 1) : 0;
    n.div.style.pointerEvents = showLabel ? 'auto' : 'none';
  }
  for (const l of links) {
    const on = highlight.has(l.a) && highlight.has(l.b) && (l.a === selected?.id || l.b === selected?.id);
    const target = dimming ? (on ? .95 : .05) : .22;
    l.line.material.opacity += (target - l.line.material.opacity) * .15;
  }
  for (const a of anchors) {
    a.line.material.opacity = activeAnchor === a.h ? .9 : (dimming ? .08 : .3);
    a.line.material.dashOffset = -t * (activeAnchor === a.h ? 2 : .6);
    a.h.marker.position.y = a.h.center.y + .9 + Math.sin(t * 2 + a.h.center.x) * .12 + island.position.y;
    a.h.marker.lookAt(camera.position);
  }
  pulses.forEach(p => stepPulse(p, dt));

  composer.render();
  labelRenderer.render(scene, camera);
  requestAnimationFrame(frame);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
});

/* intro: start close to the cabin, then pull back to reveal the brain */
camera.position.set(3.5, 3.6, 7.5); controls.target.set(-1, 2, 0);
document.getElementById('loading').style.opacity = 0;
setTimeout(() => document.getElementById('loading').remove(), 700);
setTimeout(() => flyTo(...VIEWS.inside, 2.2), 600);
frame();
