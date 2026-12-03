import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { evolution } from './game.js';
import { buildDistinctBiomes } from './environments.js';

const UP = new THREE.Vector3(0, 1, 0);
const palette = { garden: { bg: 0xdce8df, stone: 0xa2ad89, brick: 0xb8bea0, water: 0x6daaa0, leaf: 0x708849, glow: 0xc3df96 }, canal: { bg: 0xd4e5e3, stone: 0x92ad9d, brick: 0xadbfb0, water: 0x439d9f, leaf: 0x60917f, glow: 0x9fe0c6 }, grotto: { bg: 0xdedce5, stone: 0x96939e, brick: 0xb1a6b0, water: 0x8789b2, leaf: 0x7d8c97, glow: 0xcbacdf } };

export class World {
  constructor(container, state, onInteract) {
    this.el = container; this.onInteract = onInteract; this.state = state; this.time = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, state.settings.low ? 1 : 1.8));
    this.renderer.shadowMap.enabled = !state.settings.low; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Diorama du refuge. Glisser pour tourner, molette pour zoomer. Les soins sont accessibles sous le décor.');
    this.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onInteract('contextlost'); });
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-7, 7, 5, -5, .1, 80);
    this.camera.position.set(12, 10.5, 15);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1, 0); this.controls.enableDamping = true; this.controls.dampingFactor = .06;
    this.controls.minPolarAngle = Math.PI / 5; this.controls.maxPolarAngle = Math.PI / 2.8;
    this.controls.minAzimuthAngle = -.45; this.controls.maxAzimuthAngle = 1.25;
    this.controls.enablePan = false; this.controls.minZoom = .75; this.controls.maxZoom = 1.65;
    this.controls.update(); this.controls.saveState();
    this.hemi = new THREE.HemisphereLight(0xfffce9, 0x829c80, 2); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2ce, 3.2); this.sun.position.set(-5, 10, 7); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); this.sun.shadow.normalBias = .045; this.sun.shadow.bias = -.0002; this.sun.shadow.radius = 3; this.scene.add(this.sun);
    const fill = new THREE.DirectionalLight(0xc8e9dc, 1.5); fill.position.set(7, 5, -3); this.scene.add(fill);
    this.room = new THREE.Group(); this.scene.add(this.room);
    this.matCache = new Map(); this.interactables = []; this.sway = []; this.glows = []; this.bubbles = []; this.flies = []; this.decor = {};
    this.actionQueue = []; this.activity = null; this.idleAt = 8;
    this.buildRoom(); this.buildBiomes(); this.buildPet(); this.buildParticles();
    this.ray = new THREE.Raycaster(); this.pointer = new THREE.Vector2(); this.down = { x: 0, y: 0 };
    this.renderer.domElement.addEventListener('pointerdown', e => { this.down = { x: e.clientX, y: e.clientY }; });
    this.renderer.domElement.addEventListener('pointerup', e => this.pick(e));
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container);
    this.resize(); this.sync(state);
    this.lastFrame = 0; this.renderer.setAnimationLoop(ms => this.animate(ms));
  }
  mat(color, extra = {}) {
    const key = `${color}:${JSON.stringify(extra)}`;
    if (!this.matCache.has(key)) this.matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: .88, ...extra }));
    return this.matCache.get(key);
  }
  mesh(geo, mat, pos, parent = this.room, cast = true) {
    const m = new THREE.Mesh(geo, typeof mat === 'number' || typeof mat === 'string' ? this.mat(mat) : mat);
    if (pos) m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  }
  box(w, h, d, color, pos, parent, radius = .045) { return this.mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 3, h / 3, d / 3)), color, pos, parent); }
  ball(r, color, pos, parent, scale) { const m = this.mesh(new THREE.SphereGeometry(r, 20, 14), color, pos, parent); if (scale) m.scale.set(...scale); return m; }
  tube(points, radius, color, parent, segments = 36) { return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), segments, radius, 10, false), color, null, parent); }
  cylinder(rt, rb, h, color, pos, parent, segments = 16) { return this.mesh(new THREE.CylinderGeometry(rt, rb, h, segments), color, pos, parent); }
  group(pos, parent = this.room) { const g = new THREE.Group(); if (pos) g.position.set(...pos); parent.add(g); return g; }
  labelObject(group, id) { group.userData.interaction = id; this.interactables.push(group); return group; }
  buildRoom() {
    // A thick, rounded cutaway plinth keeps the whole scene legible as a miniature.
    this.base = this.box(9.2, .75, 7.3, 0x9ea889, [0, -.55, 0], undefined, .3);
    this.box(9.04, .18, 7.15, 0xc2c9ad, [0, -.13, 0], undefined, .14);
    this.floor = this.box(8.9, .18, 7.02, 0xadb99a, [0, .01, 0], undefined, .12);
    // Individual paving stones, with quiet deterministic irregularity.
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) {
      if (x < -1 && z > -.5) continue;
      const tone = [0xc1c7ae, 0xb7c0a3, 0xc8cbb1, 0xbcc4a8][Math.abs(x * 13 + z * 7) % 4];
      this.box(.91, .095, .91, tone, [x, .145 + Math.sin(x * 5 + z) * .012, z], undefined, .075);
    }
    // The back wall is open in the middle: a real barrel arch and its tunnel.
    this.wallBricks = [];
    for (let row = 0; row < 7; row++) for (let col = 0; col < 10; col++) {
      const x = -4.13 + col * .91 + (row % 2) * .22, y = .37 + row * .43;
      if (x > 4.25 || (Math.abs(x + .4) < 1.25 && y < 2.02)) continue;
      const color = [0xb2b998, 0xbfc4a5, 0xa6b18f, 0xb8bfa0][(row * 3 + col * 7) % 4];
      this.wallBricks.push(this.box(.86, .4, .55, color, [x, y, -3.25], undefined, .045));
    }
    for (let side of [-1, 1]) for (let r = 0; r < 4; r++) this.box(.39, .39, .78, 0xa1ad8c, [-.4 + side * 1.3, .39 + r * .4, -3.18], undefined, .035);
    for (let i = 0; i < 13; i++) {
      const a = i / 12 * Math.PI;
      const b = this.box(.4, .42, .78, i % 2 ? 0xb2bb9d : 0xa7b28f, [-.4 + Math.cos(a) * 1.3, 1.6 + Math.sin(a) * 1.3, -3.18], undefined, .035);
      b.rotation.z = a - Math.PI / 2;
    }
    const archShape = new THREE.Shape(); archShape.moveTo(-1.04, 0); archShape.lineTo(1.04, 0); archShape.lineTo(1.04, 1.46); archShape.absarc(0, 1.46, 1.04, 0, Math.PI, false); archShape.lineTo(-1.04, 0);
    const tunnel = this.mesh(new THREE.ShapeGeometry(archShape), this.mat(0x465b4b), [-.4, .15, -3.62]);
    tunnel.receiveShadow = false;
    for (let i = -2; i < 3; i++) this.box(.045, 2.1, .055, 0x6d8066, [-.4 + i * .32, 1.2, -3.53]);
    this.box(2.2, .07, .08, 0x78876a, [-.4, 1.45, -3.5]);
    // A short return wall gives depth without ever hiding the companion.
    for (let r = 0; r < 3; r++) for (let j = 0; j < 5; j++) this.wallBricks.push(this.box(.55, .4, .87, (r + j) % 2 ? 0xb3bd9e : 0xa9b394, [4.23, .37 + r * .43, -2.58 + j * .9]));
    this.box(9.2, .18, .77, 0xcbd0b5, [0, 3.2, -3.23], undefined, .07);
    // Embedded water basin with gently moving surface.
    this.box(2.75, .16, 3.4, 0x779c88, [-2.95, .15, 1.62], undefined, .2);
    this.waterMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x6daaa0) }, uNight: { value: 0 } },
      vertexShader: 'varying vec3 vPos; uniform float uTime; void main(){vPos=position;vec3 p=position;p.z+=sin(p.x*3.+uTime)*.016+cos(p.y*4.+uTime*.8)*.012;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying vec3 vPos;uniform float uTime;uniform vec3 uColor;uniform float uNight;void main(){float w=sin(vPos.x*13.+vPos.y*7.+uTime*.7)*cos(vPos.y*17.-uTime*.45);float light=smoothstep(.72,.98,w)*.16;vec3 c=uColor+light+sin(vPos.x*2.+vPos.y*3.)*.025;c*=1.-uNight*.28;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.water = this.mesh(new THREE.PlaneGeometry(2.52, 3.18, 28, 32), this.waterMaterial, [-2.95, .25, 1.62]); this.water.rotation.x = -Math.PI / 2; this.water.castShadow = false;
    this.labelObject(this.water, 'wash');
    for (let side of [-1, 1]) this.box(.15, .16, 3.45, 0xaebda1, [-2.95 + side * 1.4, .27, 1.62], undefined, .045);
    this.box(2.9, .17, .15, 0xb6c1a8, [-2.95, .27, 3.36]);
    for (let i = 0; i < 5; i++) {
      const pad = this.cylinder(.25 - i * .014, .22 - i * .014, .035, 0x7b9b65, [-3.65 + (i % 3) * .49, .28, 2.2 + Math.floor(i / 3) * .56]);
      pad.rotation.y = i; this.ball(.065, 0xe7d8aa, [pad.position.x, .32, pad.position.z]);
    }
    // Small bridge with uneven boards and rope rails.
    const bridge = this.group([-2.9, .43, .22]);
    for (let i = 0; i < 9; i++) this.box(.3, .12, 1.12, i % 2 ? 0xa38c65 : 0xb39b74, [-1.4 + i * .35, Math.sin(i / 8 * Math.PI) * .12, 0], bridge, .04);
    for (let x of [-1.48, 1.48]) for (let z of [-.61, .61]) {
      this.cylinder(.065, .075, .7, 0x8e805e, [x, .28, z], bridge);
      this.ball(.085, 0xb6a27c, [x, .66, z], bridge);
    }
    for (let z of [-.61, .61]) this.tube([[-1.48, .55, z], [0, .35, z], [1.48, .55, z]], .025, 0xd4c59c, bridge);
    // The old pipe bends into the pool, collars and tiny rivets included.
    const copper = this.mat(0xa58b61, { roughness: .65, metalness: .3 });
    this.tube([[-4.12, 2.9, -2.9], [-4.12, 1.4, -2.9], [-4.12, .95, -2.2], [-3.55, .95, -1.65], [-3.55, .64, -.6]], .18, copper);
    for (let y of [1.5, 2.4]) this.cylinder(.225, .225, .13, 0x8b7c58, [-4.12, y, -2.9]);
    const pipeEnd = this.cylinder(.23, .23, .12, 0x8b7c58, [-3.55, .62, -.6]);
    this.cylinder(.15, .15, .008, 0x466557, [-3.55, .552, -.6]);
    this.tube([[-3.55, .54, -.6], [-3.55, .3, -.6], [-3.55, .26, -.6]], .065, this.mat(0xa9ded0, { transparent: true, opacity: .6 }));
    const valve = this.mesh(new THREE.TorusGeometry(.24, .038, 8, 20), 0x935e47, [-4.12, 2.22, -2.64]);
    this.box(.44, .04, .04, 0x935e47, [-4.12, 2.22, -2.64]); this.box(.04, .44, .04, 0x935e47, [-4.12, 2.22, -2.64]); this.labelObject(valve, 'wash');
    // A resting nook, bowl and crooked wooden sign make this a home.
    const bed = this.bed = this.group([2.4, .25, -1.6]); bed.rotation.y = -.25;
    this.box(1.9, .18, 1.3, 0x8b795a, [0, 0, 0], bed, .16);
    this.box(1.7, .18, 1.1, 0xa7b77c, [0, .15, 0], bed, .2);
    this.box(.65, .15, .9, 0xd8d7b3, [.49, .28, 0], bed, .15);
    for (let x of [-.82, .82]) this.box(.13, .46, 1.25, 0x958465, [x, .17, 0], bed, .05);
    this.labelObject(bed, 'nap');
    const bowl = this.bowl = this.group([1.62, .25, 1.83]);
    this.cylinder(.36, .29, .2, 0xc3a377, [0, .06, 0], bowl);
    this.cylinder(.29, .29, .025, 0x6c6144, [0, .165, 0], bowl);
    this.foodPellets = [];
    for (let i = 0; i < 9; i++) this.foodPellets.push(this.ball(.065, i % 2 ? 0xad8454 : 0xd6ac60, [Math.cos(i * 2.4) * .19, .2, Math.sin(i * 2.4) * .19], bowl));
    this.labelObject(bowl, 'feed');
    const sign = this.group([1.1, .35, -2.45]); sign.rotation.y = -.15;
    this.box(.09, 1.12, .1, 0x8d7f59, [0, .28, 0], sign);
    this.box(1.15, .45, .11, 0xb6a47b, [0, .75, 0], sign, .04);
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 192;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#b6a47b'; ctx.fillRect(0, 0, 512, 192); ctx.fillStyle = '#536346'; ctx.font = 'bold 64px Trebuchet MS'; ctx.textAlign = 'center'; ctx.fillText('chez nous', 256, 116);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const board = this.mesh(new THREE.PlaneGeometry(1.04, .39), new THREE.MeshBasicMaterial({ map: tex }), [0, .75, .061], sign); board.castShadow = false;
    // Lantern attached to the arch.
    this.tube([[1.25, 2.65, -3], [1.25, 2.9, -2.65], [1.25, 2.5, -2.65]], .035, 0x6e7c56);
    this.lantern([1.25, 2.1, -2.65], .7);
    // Greenery deliberately grows out of the brickwork and paving joints.
    this.plant([-3.7, .2, 2.85], 1.1); this.gardenPlant = this.plant([3.5, .2, 2.65], 1.1); this.labelObject(this.gardenPlant, 'plant'); this.plant([3.85, .2, -.55], .8);
    this.plant([-2.9, 3.22, -3.25], .65); this.plant([3.4, 3.22, -3.25], .8);
    for (let i = 0; i < 10; i++) {
      const x = -3.1 + i * .68, y = 2.9 - Math.sin(i * .6) * .5;
      if (i < 4 || i > 7) this.leaf([x, y, -2.88], .26, i * .7, this.room);
    }
    for (let i = 0; i < 20; i++) {
      const x = Math.sin(i * 13.1) * 3.8, z = Math.cos(i * 7.4) * 2.9;
      if ((x < -1.6 && z > -.5) || (Math.abs(x) < 1.3 && Math.abs(z) < 1.2)) continue;
      this.grass([x, .2, z], .18 + (i % 3) * .07);
    }
    this.mushroom([3.24, .2, 1.6], .7, 0xc0ad83); this.mushroom([3.72, .2, 1.96], .45, 0xcbb998); this.mushroom([2.9, .2, 2.1], .4, 0xc8b389);
    this.crate([-2.8, .45, -2.2], .65); this.crate([-3.5, .46, -1.5], .55);
    this.toyBall = this.group([2.85, .45, .72]);
    this.ball(.255, 0x93a878, [0, 0, 0], this.toyBall);
    this.mesh(new THREE.TorusGeometry(.255, .035, 8, 24), 0xd5cfa5, [0, 0, 0], this.toyBall).rotation.y = .3;
    this.labelObject(this.toyBall, 'play');
    // Purchasable objects exist in the same 3D space.
    this.decor.fern = this.plant([-1.38, .2, 2.7], 1.15, true);
    this.decor.lantern = this.lantern([3.65, .9, -.1], 1);
    const mushrooms = this.group([1.3, .2, 2.88]);
    this.mushroom([0, 0, 0], .8, 0x8bbcab, mushrooms); this.mushroom([.4, 0, .1], .45, 0xa9c8a4, mushrooms); this.mushroom([-.35, 0, .25], .5, 0x9db7c7, mushrooms);
    this.decor.mushrooms = mushrooms;
    this.memoryGarden = this.group([-.9, .2, 1.65]);
    this.memoryCaps = [];
    [0x9caf72, 0x86b7ad, 0xbd9e81, 0xa49bb4].forEach((color, i) => {
      const m = this.mushroom([i * .68 - .5, 0, 0], .7, color, this.memoryGarden);
      m.userData.interaction = `pad${i}`;
      this.memoryCaps.push(m.children.find(c => c.geometry?.type === 'SphereGeometry'));
    });
    this.memoryGarden.visible = false;
  }
  buildBiomes() {
    this.garden = this.group([0, 0, 0]);
    const common = new Set([this.garden, this.bed, this.bowl, this.toyBall, this.memoryGarden, ...Object.values(this.decor)]);
    for (const child of [...this.room.children]) if (!common.has(child)) this.garden.add(child);
    this.environments = { garden: this.garden, ...buildDistinctBiomes(this) };
  }
  leaf(pos, size, angle, parent) {
    const l = this.ball(1, this.mat(0x7e9858), pos, parent, [size * .4, size, size * .14]);
    l.rotation.set(Math.sin(angle) * .6, angle, Math.cos(angle) * .6); return l;
  }
  plant(pos, size = 1, pot = false, parent = this.room) {
    const g = this.group(pos, parent); g.scale.setScalar(size);
    if (pot) { this.cylinder(.26, .2, .38, 0xb28e6b, [0, .19, 0], g); this.cylinder(.29, .29, .09, 0xbfa07b, [0, .38, 0], g); }
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7, h = .35 + (i % 3) * .15, off = pot ? .4 : 0;
      this.tube([[0, off, 0], [Math.sin(a) * .12, off + h * .65, Math.cos(a) * .12], [Math.sin(a) * .32, off + h, Math.cos(a) * .32]], .013, 0x7a8a4d, g, 8);
      this.leaf([Math.sin(a) * .29, off + h, Math.cos(a) * .29], .3 + (i % 2) * .1, a, g);
    }
    this.sway.push(g); return g;
  }
  grass(pos, h) {
    const g = this.group(pos);
    for (let i = 0; i < 4; i++) { const blade = this.mesh(new THREE.ConeGeometry(.035, h, 3), 0x879a65, [i * .06 - .09, h / 2, (i % 2) * .06], g); blade.rotation.z = (i - 1.5) * .23; }
    return g;
  }
  mushroom(pos, size, color, parent = this.room) {
    const g = this.group(pos, parent); g.scale.setScalar(size);
    this.cylinder(.09, .12, .48, 0xd5d3ad, [0, .24, 0], g);
    const cap = this.mesh(new THREE.SphereGeometry(.38, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), this.mat(color, { emissive: color, emissiveIntensity: .12 }), [0, .48, 0], g);
    this.cylinder(.38, .38, .035, 0xd0d5b3, [0, .48, 0], g);
    for (let i = 0; i < 5; i++) { const a = i * 2.4; this.ball(.04, 0xf0ebcc, [Math.cos(a) * .22, .71 + Math.sin(i) * .04, Math.sin(a) * .22], g, [1.3, .4, 1]); }
    this.glows.push(cap); this.labelObject(g, 'mushroom'); return g;
  }
  lantern(pos, size, parent = this.room) {
    const g = this.group(pos, parent); g.scale.setScalar(size);
    this.box(.4, .08, .4, 0x78845c, [0, .44, 0], g); this.box(.4, .08, .4, 0x78845c, [0, 0, 0], g);
    this.box(.31, .37, .31, this.mat(0xffe6a1, { emissive: 0xffd77a, emissiveIntensity: .7, roughness: .6 }), [0, .22, 0], g);
    for (const x of [-.19, .19]) for (const z of [-.19, .19]) this.box(.035, .42, .035, 0x78845c, [x, .22, z], g);
    const light = new THREE.PointLight(0xffd590, 1, 2.8, 2); light.position.set(0, .3, 0); g.add(light);
    this.labelObject(g, 'lantern'); return g;
  }
  crate(pos, size) {
    const g = this.group(pos); g.rotation.y = .17;
    this.box(size, size, size, 0xa9946c, [0, 0, 0], g);
    for (let i of [-1, 1]) { this.box(size * .12, size, .04, 0xc3ae82, [i * size * .35, 0, size / 2], g); this.box(size, size * .12, .04, 0xc3ae82, [0, i * size * .35, size / 2 + .01], g); }
    this.labelObject(g, 'crate'); return g;
  }
  buildPet() {
    this.petRoot = this.group([.05, .25, .6]); this.petRoot.rotation.y = .45;
    this.pet = this.group([0, 0, 0], this.petRoot);
    this.petMat = this.mat(0xad7b52, { roughness: .9 });
    // A smooth lathed silhouette with a curling tip: recognizable, tactile, original.
    const profile = [[0, 0], [.45, 0], [.7, .07], [.8, .2], [.79, .37], [.66, .52], [.64, .62], [.68, .75], [.6, .9], [.43, 1.02], [.41, 1.12], [.45, 1.24], [.32, 1.4], [.18, 1.47], [.13, 1.58], [.08, 1.7], [0, 1.77]];
    this.mesh(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 64), this.petMat, [0, 0, 0], this.pet);
    this.ball(.18, this.petMat, [.16, 1.62, 0], this.pet, [1, .7, .8]);
    this.tube([[.05, 1.55, 0], [.22, 1.67, .01], [.19, 1.86, 0], [.05, 1.99, -.02]], .095, this.petMat, this.pet, 18);
    this.eyes = [];
    for (const x of [-.24, .24]) {
      const eye = this.ball(.086, 0x293d32, [x, .77, .603], this.pet, [1, 1.28, .48]);
      this.eyes.push(eye); this.ball(.024, 0xfff8d5, [x - .018, .803, .645], this.pet);
      this.ball(.1, this.mat(0xcf947d, { roughness: 1 }), [x * 1.75, .61, .565], this.pet, [1, .45, .17]);
    }
    this.tube([[-.1, .585, .669], [0, .54, .69], [.1, .585, .669]], .024, 0x39402a, this.pet, 12);
    this.arms = [-1, 1].map(side => this.ball(.14, this.petMat, [side * .69, .31, .15], this.pet, [.7, 1.35, .9]));
    this.feet = [-.3, .3].map(x => this.ball(.19, this.petMat, [x, .05, .35], this.pet, [1, .45, 1.2]));
    this.dumbbell = this.group([0, .6, .75], this.pet);
    const bar = this.cylinder(.045, .045, 1.2, 0x778775, [0, 0, 0], this.dumbbell); bar.rotation.z = Math.PI / 2;
    for (let side of [-1, 1]) for (let i = 0; i < 2; i++) { const disc = this.cylinder(.19 + i * .04, .19 + i * .04, .1, 0x77917f, [side * (.4 + i * .12), 0, 0], this.dumbbell); disc.rotation.z = Math.PI / 2; }
    this.dumbbell.visible = false;
    this.wateringCan = this.group([0, .7, .65], this.pet);
    this.cylinder(.2, .19, .32, 0x86afa0, [0, 0, 0], this.wateringCan);
    this.mesh(new THREE.TorusGeometry(.23, .035, 8, 24), 0x6a9486, [0, .05, -.13], this.wateringCan).rotation.x = .5;
    this.tube([[0, -.05, .12], [0, .05, .35], [0, .2, .5]], .045, 0x86afa0, this.wateringCan);
    this.ball(.075, 0xc3d7c3, [0, .2, .5], this.wateringCan, [1.4, .4, 1.4]);
    this.tube([[0, .2, .52], [0, 0, .7], [0, -.5, .82]], .015, this.mat(0xa6ddd4, { transparent: true, opacity: .7 }), this.wateringCan);
    this.wateringCan.visible = false;
    this.accessories = this.group(null, this.pet);
    // Little leaf worn like an explorer's badge.
    this.leaf([.38, 1.16, .37], .16, 1.2, this.pet);
    this.labelObject(this.petRoot, 'pet');
    this.effectGroup = this.group([0, 0, 0]);
    this.aura = this.mesh(new THREE.RingGeometry(.87, .9, 48), this.mat(0xdce6ad, { transparent: true, opacity: .6, side: THREE.DoubleSide }), [.05, .225, .6]); this.aura.rotation.x = -Math.PI / 2; this.aura.castShadow = false;
  }
  buildParticles() {
    const positions = new Float32Array(45 * 3);
    for (let i = 0; i < 45; i++) { positions[i * 3] = Math.sin(i * 12.2) * 4.5; positions[i * 3 + 1] = .8 + Math.abs(Math.sin(i * 5.3)) * 3; positions[i * 3 + 2] = Math.cos(i * 8.6) * 3; }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const ctx = c.getContext('2d'); const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16); grad.addColorStop(0, '#fffde5'); grad.addColorStop(.2, '#fffde5aa'); grad.addColorStop(1, '#fffde500'); ctx.fillStyle = grad; ctx.fillRect(0, 0, 32, 32);
    this.particles = new THREE.Points(geometry, new THREE.PointsMaterial({ size: .13, map: new THREE.CanvasTexture(c), transparent: true, opacity: .7, depthWrite: false, color: 0xfff9c0 })); this.room.add(this.particles);
  }
  setPetStage(state) {
    const evo = evolution(state); if (this.stage === evo.name) return; this.stage = evo.name;
    this.petMat.color.set(evo.color);
    this.accessories.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.accessories.clear();
    if (state.level >= 4) {
      // Scarf, then horns, crest, crystals and a crown with each evolution.
      const scarf = this.mesh(new THREE.TorusGeometry(.48, .085, 8, 36), 0x788c5f, [0, .99, 0], this.accessories); scarf.rotation.x = Math.PI / 2;
      this.box(.18, .48, .09, 0x788c5f, [.48, .83, .1], this.accessories);
    }
    if (state.level >= 7) for (const x of [-.37, .37]) { const horn = this.mesh(new THREE.ConeGeometry(.13, .4, 12), 0xd8d3ad, [x, 1.5, 0], this.accessories); horn.rotation.z = x * -1.2; }
    if (state.level >= 10) this.mesh(new THREE.OctahedronGeometry(.15), this.mat(0xdce7ad, { metalness: .3, roughness: .3 }), [0, 1.2, .47], this.accessories);
    if (state.level >= 14) for (let i = 0; i < 5; i++) this.mesh(new THREE.OctahedronGeometry(.12), this.mat(0xcbb6df, { emissive: 0x9583be, emissiveIntensity: .3 }), [Math.cos(i * 1.3) * .8, 1 + Math.sin(i) * .25, Math.sin(i * 1.3) * .4], this.accessories);
    if (state.level >= 18) {
      this.cylinder(.35, .3, .17, 0xd6b85f, [0, 1.64, 0], this.accessories);
      for (let i = 0; i < 5; i++) this.mesh(new THREE.ConeGeometry(.085, .28, 5), 0xd6b85f, [Math.cos(i * 1.257) * .28, 1.84, Math.sin(i * 1.257) * .28], this.accessories);
    }
  }
  sync(state) {
    this.state = state; this.setPetStage(state);
    const colors = palette[state.biome] || palette.garden;
    if (this.biome !== state.biome) {
      this.cancelActivities();
      for (const [id, environment] of Object.entries(this.environments)) environment.visible = id === state.biome;
      this.biome = state.biome; this.base.material.color.set(colors.stone); this.floor.material.color.set(colors.stone);
      this.el.dataset.biome = state.biome;
      this.wallBricks.forEach((b, i) => { b.material = this.mat(new THREE.Color(colors.brick).offsetHSL(0, 0, (i % 4) * .015 - .02).getHex()); });
      this.waterMaterial.uniforms.uColor.value.set(colors.water);
    }
    this.scene.background = new THREE.Color(state.settings.night ? 0x283d42 : colors.bg);
    const cave = state.biome === 'grotto';
    this.hemi.intensity = state.settings.night ? 1.1 : cave ? 1.6 : 2; this.sun.intensity = state.settings.night ? .6 : cave ? 1.5 : 3.2;
    this.sun.color.set(state.settings.night || cave ? 0xafcddc : 0xfff2ce);
    this.renderer.toneMappingExposure = state.settings.night ? 1.1 : 1;
    this.waterMaterial.uniforms.uNight.value = state.settings.night ? 1 : 0;
    this.renderer.shadowMap.enabled = !state.settings.low;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, state.settings.low ? 1 : 1.8));
    for (const [id, g] of Object.entries(this.decor)) g.visible = state.equipped.includes(id);
    if (state.expedition && this.activity) this.cancelActivities();
    this.petRoot.visible = !state.expedition;
    this.aura.visible = !state.expedition;
  }
  react(action, symptom = null) {
    if (!this.petRoot || this.state.expedition) return;
    this.actionQueue.push({ action, symptom });
    if (!this.activity) this.startActivity();
  }
  canAcceptAction() { return this.actionQueue.length < 5; }
  cancelActivities() {
    if (this.bowl) this.bowl.position.z = 1.83;
    this.actionQueue = []; this.activity = null;
    if (this.petRoot) { this.petRoot.position.set(.05, .25, .6); this.petRoot.rotation.y = .45; this.resetPose(); this.clearEffects(); }
    if (this.toyBall) { this.toyBall.position.set(2.85, .45, .72); this.toyBall.rotation.set(0, 0, 0); }
    this.idleAt = this.time + 9;
    this.el.dataset.activity = 'idle'; this.onInteract('activity:idle');
  }
  environmentInteract(action, object) {
    if (!this.canAcceptAction() || this.state.expedition) return;
    this.actionQueue.push({ action, object });
    if (!this.activity) this.startActivity();
  }
  startActivity() {
    const task = this.actionQueue.shift(); if (!task) return;
    const home = new THREE.Vector3(.05, .25, .6);
    const targets = { refuseBowl: [1.32, .25, 1.05], inspectPaws: [.05, .25, .6], feed: [1.32, .25, 1.05], nap: [2.4, .52, -1.6], play: [1.6, .25, .72], train: [.2, .25, 1.4], cuddle: [.05, .25, .6], wash: [-2.95, .3, 1.15], wheel: [-.95, .25, -1.2], boat: [-2.95, .35, 1.15], plant: [2.65, .25, 2.25], crystal: [1.75, .25, 2.05], wander: [Math.sin(this.time) * .55 + 1, .25, -.3] };
    let target = new THREE.Vector3(...(targets[task.action] || targets.cuddle));
    if (task.object && ['plant', 'crystal'].includes(task.action)) {
      const objectPos = task.object.getWorldPosition(new THREE.Vector3());
      target.set(THREE.MathUtils.clamp(objectPos.x - .8, -1.15, 2.7), .25, THREE.MathUtils.clamp(objectPos.z, -1.7, 2.35));
    }
    const points = [this.petRoot.position.clone()];
    if (['wash', 'boat'].includes(task.action)) points.push(new THREE.Vector3(-1.1, .25, .55), new THREE.Vector3(-1.55, .51, .22), new THREE.Vector3(-2.95, .56, .22));
    else if (task.action === 'nap') points.push(new THREE.Vector3(1.4, .25, -.3), new THREE.Vector3(2.4, .3, -.75));
    points.push(target);
    const length = points.reduce((sum, p, i) => sum + (i ? p.distanceTo(points[i - 1]) : 0), 0);
    this.activity = { ...task, points, target, home, phase: 'walk', started: this.time, travel: this.reduced ? .1 : Math.max(.25, length / 2.2), duration: task.action === 'nap' ? 4 : task.action === 'wander' ? 1.5 : 2.8 };
    if (task.action === 'feed') this.foodPellets.forEach(p => p.visible = true);
    this.el.dataset.activity = `${task.action}:walk`; this.onInteract(`activity:${task.action}:walk`);
  }
  resetPose() {
    this.pet.position.set(0, 0, 0); this.pet.rotation.set(0, 0, 0); this.pet.scale.set(1, 1, 1);
    this.arms.forEach((a, i) => { a.position.set(i ? .69 : -.69, .31, .15); a.rotation.set(0, 0, 0); });
    this.feet.forEach(f => f.position.y = .05); this.eyes.forEach(e => e.scale.y = 1.28);
    this.dumbbell.visible = false;
    this.wateringCan.visible = false;
  }
  beginEffects(action) {
    this.clearEffects();
    if (action === 'refuseBowl' || action === 'inspectPaws') return;
    if (action === 'nap') {
      if (!this.sleepMaterial) {
        const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d'); ctx.font = 'bold 100px Trebuchet MS'; ctx.fillStyle = '#e2e8cd'; ctx.textAlign = 'center'; ctx.fillText('z', 64, 100);
        this.sleepMaterial = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
      }
      for (let i = 0; i < 3; i++) { const sprite = new THREE.Sprite(this.sleepMaterial); sprite.position.set(.4 + i * .15, 1.2 + i * .4, 0); sprite.scale.setScalar(.3 + i * .07); sprite.userData.startY = sprite.position.y; this.effectGroup.add(sprite); }
      return;
    }
    if (this.activity?.symptom === 'nausea') {
      for (let i = 0; i < 9; i++) {
        const drop = this.ball(.04 + i % 3 * .012, 0xb5c575, [0, .6, .65], this.effectGroup);
        drop.castShadow = false;
      }
      return;
    }
    const color = ['wash', 'plant'].includes(action) ? 0xc9f0e5 : action === 'cuddle' ? 0xd5a18e : action === 'feed' ? 0xdec180 : 0xe0e5ae;
    for (let i = 0; i < 15; i++) {
      let b;
      if (action === 'cuddle') {
        const heart = new THREE.Shape(); heart.moveTo(0, .1); heart.bezierCurveTo(-.5, .5, -.8, -.1, 0, -.65); heart.bezierCurveTo(.8, -.1, .5, .5, 0, .1);
        b = this.mesh(new THREE.ShapeGeometry(heart), this.mat(color, { side: THREE.DoubleSide }), [Math.cos(i * 2.4) * .8, .7 + i * .1, Math.sin(i * 2.4) * .8], this.effectGroup, false); b.scale.setScalar(.18);
      } else b = this.ball(.04 + i % 4 * .025, this.mat(color, { transparent: true, opacity: .7, roughness: .1 }), [Math.cos(i * 2.4) * .8, .4 + i * .08, Math.sin(i * 2.4) * .8], this.effectGroup);
      b.userData = { startY: b.position.y, phase: i * .7 }; b.castShadow = false;
    }
  }
  sampleRoute(points, p) {
    const lengths = []; let total = 0;
    for (let i = 1; i < points.length; i++) { const length = points[i].distanceTo(points[i - 1]); lengths.push(length); total += length; }
    let distance = THREE.MathUtils.clamp(p, 0, 1) * total;
    for (let i = 0; i < lengths.length; i++) {
      if (distance <= lengths[i] || i === lengths.length - 1) return new THREE.Vector3().lerpVectors(points[i], points[i + 1], lengths[i] > 0 ? Math.min(1, distance / lengths[i]) : 1);
      distance -= lengths[i];
    }
    return points.at(-1).clone();
  }
  animateActivity(t, dt, moving) {
    const job = this.activity;
    if (!job) {
      if (!this.flyGame && !this.memoryGarden.visible && !this.state.expedition && t > this.idleAt && moving) { this.actionQueue.push({ action: 'wander' }); this.startActivity(); }
      return;
    }
    const elapsed = t - job.started;
    if (job.phase === 'walk' || job.phase === 'return') {
      const p = Math.min(1, elapsed / job.travel), smooth = p * p * (3 - 2 * p);
      const next = this.sampleRoute(job.points, smooth), ahead = this.sampleRoute(job.points, Math.min(1, smooth + .02));
      this.petRoot.position.copy(next);
      if (ahead.distanceToSquared(next) > .00001) {
        const desired = Math.atan2(ahead.x - next.x, ahead.z - next.z);
        this.petRoot.rotation.y += Math.atan2(Math.sin(desired - this.petRoot.rotation.y), Math.cos(desired - this.petRoot.rotation.y)) * Math.min(1, dt * 12);
      }
      if (moving) {
        const step = Math.sin(elapsed * 15), bounce = Math.abs(step) * .07 * Math.sin(Math.PI * p);
        this.pet.position.y = bounce; this.pet.rotation.z = step * .055;
        this.pet.scale.set(1 + bounce * .35, 1 - bounce * .45, 1 + bounce * .35);
        this.feet.forEach((foot, i) => { foot.position.y = .05 + Math.max(0, Math.sin(elapsed * 15 + i * Math.PI)) * .1; });
        this.arms.forEach((arm, i) => arm.rotation.x = Math.sin(elapsed * 15 + i * Math.PI) * .5);
      }
      if (p >= 1) {
        this.resetPose();
        if (job.phase === 'return') {
          this.activity = null; this.clearEffects(); this.petRoot.rotation.y = .45; this.el.dataset.activity = 'idle'; this.onInteract('activity:idle'); this.idleAt = t + 9;
          if (this.actionQueue.length) this.startActivity();
        } else {
          job.phase = 'act'; job.started = t; this.beginEffects(job.action);
          const facing = job.action === 'feed' ? .35 : job.action === 'nap' ? 1.5 : job.action === 'wheel' ? -2.6 : ['plant', 'crystal'].includes(job.action) ? Math.PI / 2 : .45;
          this.petRoot.rotation.y = facing;
          this.el.dataset.activity = `${job.action}:act`; this.onInteract(`activity:${job.action}:act`);
        }
      }
      return;
    }
    const p = Math.min(1, elapsed / job.duration), pulse = moving ? Math.sin(elapsed * 7) : 0;
    this.effectGroup.position.copy(this.petRoot.position);
    this.effectGroup.children.forEach((b, i) => {
      if (job.symptom === 'nausea') {
        const flight = (p - .38) * 2.8 - i * .045;
        b.visible = flight > 0 && flight < 1;
        b.position.set(.22 + i * .014, .56 + flight * .22 - flight ** 2 * .7, .66 + flight * .58);
        return;
      }
      b.position.y = job.action === 'plant' ? 1.1 - (elapsed * 1.3 + i * .1) % 1 : b.userData.startY + (moving ? (elapsed * .45 + i * .03) % 1 : .2);
      if (job.action === 'cuddle' && b.isMesh) b.quaternion.copy(this.camera.quaternion);
    });
    if (job.action === 'refuseBowl') {
      this.petRoot.rotation.y = .35;
      this.arms.forEach(arm => { arm.rotation.x = -1.3; });
      const push = Math.sin(Math.PI * p);
      this.bowl.position.z = 1.83 + push * .34;
      this.pet.rotation.z = moving ? Math.sin(p * Math.PI * 4) * .09 : 0;
    } else if (job.action === 'inspectPaws') {
      const lookAtWater = THREE.MathUtils.smoothstep(p, .35, .7);
      this.petRoot.rotation.y = .45 - lookAtWater * 1.8;
      this.pet.rotation.x = .22 * (1 - lookAtWater);
      this.arms.forEach(arm => { arm.rotation.x = -1.2 + lookAtWater * .8; });
    } else if (job.action === 'feed') {
      this.pet.rotation.x = .18 + pulse * .045; this.pet.scale.y = 1 - Math.abs(pulse) * .05;
      this.foodPellets.forEach((pellet, i) => pellet.visible = i >= Math.floor(p * this.foodPellets.length));
      this.arms.forEach((arm, i) => { arm.rotation.x = -.9; arm.rotation.z = (i ? -1 : 1) * .3; });
    } else if (['wash', 'boat'].includes(job.action)) {
      this.petRoot.position.y = .25 + (moving ? Math.sin(elapsed * 4) * .06 : 0); this.pet.rotation.z = pulse * .065;
      this.pet.scale.set(1.03, .95, 1.03); this.arms.forEach((arm, i) => { arm.rotation.z = (i ? -1 : 1) * (.8 + pulse * .3); });
      if (job.action === 'boat') this.environmentMotion.find(m => m.kind === 'boat').object.rotation.z = pulse * .08;
    } else if (job.action === 'nap') {
      this.pet.scale.set(1.03, .66 + (moving ? Math.sin(elapsed * 2) * .025 : 0), 1.05); this.pet.rotation.z = .2;
      this.eyes.forEach(e => e.scale.y = .09); this.arms.forEach((arm, i) => arm.rotation.z = (i ? -1 : 1) * .5);
    } else if (job.action === 'play') {
      const rolling = moving ? Math.sin(p * Math.PI * 2) : 0;
      this.toyBall.position.set(2.85 + rolling * .5, .45 + Math.abs(rolling) * .2, .72 + Math.sin(p * Math.PI) * .65);
      this.toyBall.rotation.z = -p * Math.PI * 4;
      this.petRoot.position.x = job.target.x + rolling * .18; this.pet.position.y = Math.abs(pulse) * .12;
      this.arms[1].rotation.x = -1.1 + pulse * .4;
    } else if (job.action === 'train') {
      this.dumbbell.visible = true; this.dumbbell.position.y = .65 + (pulse + 1) * .38;
      this.arms.forEach((arm, i) => { arm.position.x = (i ? 1 : -1) * (.66 - .22 * (pulse + 1) / 2); arm.position.y = this.dumbbell.position.y; arm.rotation.x = -1.2; }); this.pet.scale.y = 1 - Math.abs(pulse) * .05;
    } else if (job.action === 'wheel') {
      this.canalLever.rotation.z = -p * Math.PI * 3; this.wheelBoost = t + 8;
      this.arms[0].rotation.x = -1.7; this.pet.rotation.z = pulse * .08;
    } else if (job.action === 'plant') {
      this.wateringCan.visible = true; this.wateringCan.rotation.x = .25;
      this.arms[1].rotation.x = -1.1; this.pet.rotation.z = .12;
      const plant = job.object || this.gardenPlant;
      plant.scale.setScalar((plant.userData.baseScale ||= plant.scale.x) * (1 + Math.sin(p * Math.PI) * .18));
      this.effectGroup.position.set(plant.position.x, .1, plant.position.z);
    } else if (job.action === 'crystal') {
      this.crystalResonance = t + 4; this.arms[1].rotation.x = -1.8; this.pet.position.y = Math.abs(pulse) * .04;
    } else if (job.action === 'cuddle') {
      this.pet.rotation.z = pulse * .06; this.arms.forEach((arm, i) => arm.rotation.z = (i ? -1 : 1) * (1.1 + pulse * .15)); this.eyes.forEach(e => e.scale.y = .15);
    } else if (job.action === 'wander') { this.pet.rotation.z = Math.sin(elapsed * 2) * .08; }
    if (p >= 1) {
      this.resetPose(); this.clearEffects();
      this.toyBall.position.set(2.85, .45, .72); this.toyBall.rotation.set(0, 0, 0);
      job.phase = 'return'; job.started = t; job.points = [...job.points].reverse();
      this.el.dataset.activity = `${job.action}:return`; this.onInteract(`activity:${job.action}:return`);
    }
  }
  clearEffects() { this.effectGroup.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.effectGroup.clear(); }
  pick(event) {
    if (Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y) > 6) return;
    const rect = this.el.getBoundingClientRect(); this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    // Hidden decorations and the absent pet must never intercept clicks.
    const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const targets = this.flyGame ? this.flies : this.interactables;
    const hits = this.ray.intersectObjects(targets.filter(visible), true).filter(h => visible(h.object));
    if (!hits.length) return;
    let o = hits[0].object; while (o && !o.userData.interaction) o = o.parent;
    if (o?.userData.interaction === 'fly') { const idx = this.flies.indexOf(o); if (idx >= 0) { this.flies.splice(idx, 1); this.disposeGroup(o); this.onInteract('fly', o); } }
    else if (o) this.onInteract(o.userData.interaction, o);
  }
  disposeGroup(group) { group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); group.removeFromParent(); }
  startFlies() { this.cancelActivities(); this.flyGame = true; this.flyCount = 0; this.nextFly = 0; this.controls.enabled = false; this.resetCamera(); }
  endFlies() { this.flyGame = false; this.flies.forEach(f => this.disposeGroup(f)); this.flies = []; this.controls.enabled = true; }
  showMemory(visible) { if (visible) this.cancelActivities(); this.memoryGarden.visible = visible; this.memoryCaps.forEach(m => { if (m) m.userData.lit = false; }); }
  flashMemory(index, lit) { const m = this.memoryCaps[index]; if (m) m.userData.lit = lit; }
  spawnFly() {
    if (this.flies.length >= 7) return;
    const golden = ++this.flyCount % 4 === 0;
    const g = this.group([0, 0, 0]); g.userData = { interaction: 'fly', golden, born: this.time, phase: Math.random() * Math.PI * 2, radius: .8 + Math.random() * 2 };
    const glow = golden ? 0xffb52c : 0x82e0aa;
    if (golden) this.mesh(new THREE.TorusGeometry(.24, .025, 6, 24), this.mat(glow, { emissive: glow }), [0, 0, 0], g, false);
    this.ball(golden ? .16 : .12, this.mat(glow, { emissive: glow, emissiveIntensity: 1.5 }), [0, 0, 0], g, [1, 1, 1.3]);
    for (let side of [-1, 1]) { const wing = this.ball(.16, this.mat(0xf3f4df, { transparent: true, opacity: .75 }), [side * .14, .04, 0], g, [1, .13, .6]); wing.rotation.z = side * .3; }
    this.ball(.34, this.mat(0xffffff, { visible: false }), [0, 0, 0], g);
    this.flies.push(g);
  }
  resetCamera() { this.controls.reset(); }
  resize() {
    const { width, height } = this.el.getBoundingClientRect(); if (!width || !height) return;
    const aspect = width / height, h = Math.max(9.8, 11.6 / aspect);
    this.camera.left = -h * aspect / 2; this.camera.right = h * aspect / 2; this.camera.top = h / 2; this.camera.bottom = -h / 2; this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
  photo() {
    this.renderer.render(this.scene, this.camera);
    const a = document.createElement('a'); a.download = `cacamochi-refuge-${new Date().toISOString().slice(0, 10)}.png`; a.href = this.renderer.domElement.toDataURL('image/png'); a.click();
  }
  animate(ms) {
    if (document.hidden) return;
    const interval = this.state.settings.low || this.reduced ? 1000 / 30 : 1000 / 60;
    if (ms - this.lastFrame < interval) return;
    const dt = Math.min((ms - this.lastFrame) / 1000, .1); this.lastFrame = ms; this.time += dt;
    const t = this.time, moving = !this.reduced;
    this.controls.update();
    this.waterMaterial.uniforms.uTime.value = moving ? t : 0;
    if (moving) {
      this.sway.forEach((g, i) => { g.rotation.z = Math.sin(t * .7 + i) * .026; });
      this.particles.rotation.y = t * .012;
      this.pet.scale.set(1 + Math.sin(t * 2) * .018, 1 - Math.sin(t * 2) * .015, 1 + Math.sin(t * 2) * .018);
      if (!this.activity) this.petRoot.rotation.y = .45 + Math.sin(t * .65) * .09;
      const blink = Math.sin(t * .8) > .998 ? .1 : 1.28; this.eyes.forEach(e => { e.scale.y = blink; });
    }
    if (!this.activity) {
      this.pet.rotation.x = this.state.condition === 'blues' ? .16 : 0;
      this.pet.rotation.z = this.state.condition === 'tummy' ? -.09 : 0;
    }
    this.animateActivity(t, dt, moving);
    this.aura.position.set(this.petRoot.position.x, .225, this.petRoot.position.z);
    for (const motion of this.environmentMotion) {
      if (!motion.environment.visible) continue;
      if (motion.kind === 'wheel' && moving) motion.object.rotation.z += dt * (this.wheelBoost > t ? 1.8 : .3);
      if (motion.kind === 'boat' && moving) { motion.object.position.y = motion.y + Math.sin(t * 1.7) * .035; if (this.activity?.action !== 'boat') motion.object.rotation.z = Math.sin(t) * .018; }
      if (motion.kind === 'crystal') motion.object.children.forEach((c, i) => { if (c.material?.emissive) c.material.emissiveIntensity = this.crystalResonance > t ? 1.4 + Math.sin(t * 8 + i) * .4 : .3 + (moving ? Math.sin(t * .8 + i) * .08 : 0); });
    }
    const speech = this.el.parentElement.querySelector('#speech');
    if (speech) {
      const screen = this.petRoot.position.clone().add(new THREE.Vector3(0, 2.15, 0)).project(this.camera);
      speech.style.left = `${Math.max(100, Math.min(this.el.clientWidth - 100, (screen.x * .5 + .5) * this.el.clientWidth))}px`;
      speech.style.top = `${Math.max(95, (-screen.y * .5 + .5) * this.el.clientHeight)}px`;
      speech.style.visibility = this.petRoot.visible ? 'visible' : 'hidden';
    }
    this.glows.forEach((m, i) => { m.material.emissiveIntensity = m.userData.lit ? 2 : this.state.settings.night ? .7 + (moving ? Math.sin(t + i) * .15 : 0) : .08; });
    if (this.flyGame) {
      if (t > this.nextFly) { this.spawnFly(); this.nextFly = t + .8; }
      for (const f of [...this.flies]) {
        const a = t * .5 + f.userData.phase;
        f.position.set(Math.sin(a) * f.userData.radius, 1.1 + Math.sin(t * 1.4 + f.userData.phase) * .45, .7 + Math.cos(a * 1.4) * 1.4);
        f.rotation.y = -a;
        if (t - f.userData.born > 5.5) { this.flies.splice(this.flies.indexOf(f), 1); this.disposeGroup(f); }
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
