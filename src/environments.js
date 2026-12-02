import * as THREE from 'three';

// Every destination owns its geometry. Only the companion and personal belongings travel.
export function buildDistinctBiomes(w) {
  w.environmentMotion = [];
  return { canal: canal(w), grotto: grotto(w) };
}
function water(w, parent, x, z, width, depth, y = .2) {
  const mesh = w.mesh(new THREE.PlaneGeometry(width, depth, 24, 24), w.waterMaterial, [x, y, z], parent, false);
  mesh.rotation.x = -Math.PI / 2; w.labelObject(mesh, 'wash'); return mesh;
}
function canal(w) {
  const g = w.group([0, 0, 0]), stone = 0xb5c9c3, dark = 0x5d8986, trim = 0xd7d3b1;
  const box = (a, b, c, color, pos, radius = .045) => w.box(a, b, c, color, pos, g, radius);
  box(9.2, .7, 7.3, 0x668d87, [0, -.5, 0], .25);
  box(9.1, .14, 7.2, 0x8caaa0, [0, -.1, 0], .12);
  water(w, g, -2.95, 0, 2.95, 6.95, .18);
  water(w, g, .7, 2.99, 5.85, .95, .18);
  box(5.85, .32, 5.75, stone, [.68, .01, -.6], .12);
  // Patterned quays instead of the garden's paving and brick room.
  for (let x = -1; x <= 3; x++) for (let z = -3; z <= 2; z++) {
    box(.94, .06, .94, (x + z) % 2 ? 0xbed0c4 : 0x9ebfb3, [x + .2, .21, z + .15], .025);
    if ((x + z) % 3 === 0) { const inset = box(.23, .017, .23, 0xd6d2ad, [x + .2, .25, z + .15]); inset.rotation.y = Math.PI / 4; }
  }
  for (let z = -3; z <= 3; z++) box(.17, .24, .93, trim, [-1.75, .24, z]);
  box(9.1, .22, .18, dark, [0, .12, 3.48]);
  box(.18, .24, 7.2, dark, [-4.47, .12, 0]);
  // A pale aqueduct, three open arches, fluted piers and brass capitals.
  for (const x of [-4, -1.35, 1.3, 3.95]) {
    box(.66, .23, .9, trim, [x, .3, -2.95]);
    box(.48, 2.05, .6, stone, [x, 1.4, -2.95]);
    box(.7, .18, .84, trim, [x, 2.44, -2.95]);
    for (const offset of [-.13, .13]) box(.035, 1.8, .025, 0x8eaaa0, [x + offset, 1.37, -2.63]);
  }
  for (const center of [-2.67, -.02, 2.63]) for (let i = 0; i < 10; i++) {
    const a = i / 9 * Math.PI, b = box(.38, .36, .65, i % 2 ? trim : stone, [center + Math.cos(a) * 1.12, 2.4 + Math.sin(a) * 1.12, -2.95]);
    b.rotation.z = a - Math.PI / 2;
  }
  box(8.7, .24, .9, trim, [0, 3.71, -2.95], .06);
  // Actual water under the aqueduct, falling streams and a wheel on the left.
  box(2.5, .15, .95, dark, [-2.7, -.02, -2.75]);
  for (const x of [-3.1, -2.5]) w.tube([[x, .9, -2.55], [x, .6, -2.3], [x, .23, -2.2]], .065, w.mat(0xa6e0d4, { transparent: true, opacity: .7 }), g);
  const wheel = w.group([-3.5, 1.2, -1.7], g); wheel.rotation.y = Math.PI / 2;
  w.mesh(new THREE.TorusGeometry(.92, .075, 10, 32), 0x967f53, [0, 0, 0], wheel);
  w.cylinder(.12, .12, .5, 0x687b67, [0, 0, 0], wheel).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const spoke = w.box(.055, 1.74, .055, 0xc3ac77, [0, 0, 0], wheel); spoke.rotation.z = a;
    const paddle = w.box(.3, .15, .55, 0x99805b, [Math.cos(a) * .9, Math.sin(a) * .9, 0], wheel); paddle.rotation.z = a;
  }
  w.environmentMotion.push({ kind: 'wheel', object: wheel, environment: g });
  // Its reachable control is attached to the quay, so the pet can turn it.
  const lever = w.group([-1.38, .8, -1.4], g);
  w.cylinder(.09, .12, .9, 0x78978c, [0, -.2, 0], lever);
  const handle = w.mesh(new THREE.TorusGeometry(.25, .035, 8, 24), 0xbd995b, [0, .2, 0], lever);
  w.box(.42, .035, .04, 0xbd995b, [0, .2, 0], lever);
  w.labelObject(lever, 'wheel'); w.canalLever = handle;
  // A stone footbridge spans the water; no wooden garden bridge here.
  for (let i = 0; i < 9; i++) box(.35, .18, .95, i % 2 ? stone : trim, [-4.37 + i * .35, .4 + Math.sin(i / 8 * Math.PI) * .12, .22]);
  for (const z of [-.34, .78]) for (let i = 0; i < 5; i++) { box(.11, .56, .11, stone, [-4.35 + i * .72, .62, z]); box(.18, .1, .18, trim, [-4.35 + i * .72, .94, z]); }
  // A little moored boat bobs independently on the canal.
  const boat = w.group([-3.05, .25, 2.2], g); boat.rotation.y = -.25;
  w.ball(1, 0xa1845b, [0, .05, 0], boat, [.53, .2, .9]);
  w.ball(1, 0x6d8b7d, [0, .15, 0], boat, [.43, .14, .75]);
  for (const z of [-.38, .3]) w.box(.83, .06, .2, 0xc4a97b, [0, .26, z], boat);
  w.box(.06, .07, 1.5, 0xd2b991, [.27, .33, .05], boat).rotation.y = .3;
  w.environmentMotion.push({ kind: 'boat', object: boat, environment: g, y: .25 });
  w.labelObject(boat, 'boat');
  for (const x of [3.7, -.95]) w.lantern([x, .43, 2.3], .8, g);
  w.plant([3.65, .25, -2.05], .9, true, g);
  for (let i = 0; i < 7; i++) { const lily = w.cylinder(.17 + i % 2 * .05, .2, .02, 0x6ea18b, [-3.7 + (i % 3) * .45, .2, -1.5 + Math.floor(i / 3) * .48], g); lily.rotation.y = i; }
  g.visible = false; return g;
}
function grotto(w) {
  const g = w.group([0, 0, 0]), stone = 0x6e7789;
  const box = (a, b, c, color, pos, radius = .045) => w.box(a, b, c, color, pos, g, radius);
  box(9.1, .72, 7.2, 0x606a7c, [0, -.5, 0], .25);
  box(8.95, .2, 7.03, 0x859097, [0, -.03, 0], .2);
  // Faceted cliffs form a natural entrance, with a large amethyst at its mouth.
  for (let i = 0; i < 16; i++) {
    const x = -4.1 + (i % 8) * 1.17, y = .7 + Math.floor(i / 8) * 1.45;
    const rock = w.mesh(new THREE.DodecahedronGeometry(.82, 0), w.mat([stone, 0x7d8293, 0x787589, 0x8d8a9b][i % 4]), [x, y, -2.9 + Math.sin(i) * .2], g);
    rock.scale.set(.9, 1.15 + Math.sin(i * 3) * .3, .65); rock.rotation.set(i, i * .5, i * .2);
  }
  for (let i = 0; i < 6; i++) {
    const rock = w.mesh(new THREE.DodecahedronGeometry(.7, 0), 0x798193, [3.96, .45, -1.4 + i * .82], g); rock.scale.set(.65, .75 + (i % 3) * .4, 1); rock.rotation.set(.3, i, .6);
  }
  // Moss-covered stone circles replace the garden's regular paving.
  for (let i = 0; i < 24; i++) {
    const x = -1.2 + i % 5 * 1.03, z = -1.8 + Math.floor(i / 5) * 1.02;
    const tile = w.cylinder(.45, .48, .09, i % 2 ? 0xa2aea8 : 0x919ca5, [x, .13, z], g, 7); tile.rotation.y = i * .6;
  }
  const pool = w.ball(1, w.mat(0x5c829b, { roughness: .4 }), [-2.95, .12, 1.65], g, [1.32, .12, 1.64]);
  water(w, g, -2.95, 1.65, 2.22, 2.82, .25);
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * Math.PI * 2;
    const r = w.mesh(new THREE.DodecahedronGeometry(.25), 0x8d9da2, [-2.95 + Math.cos(a) * 1.28, .23, 1.65 + Math.sin(a) * 1.64], g); r.scale.y = .55;
  }
  for (let i = 0; i < 9; i++) box(.36, .09, .95, i % 2 ? 0x9b9e91 : 0xb2b4a1, [-4.3 + i * .35, .37, .22]);
  // Giant bioluminescent mushrooms: height, silhouette and lighting unique to this cave.
  const mushrooms = [[-3.35, .2, -1.1, 2.4, 0x9e98c4], [2.4, .2, -2.05, 2.9, 0x81bcae], [3.3, .2, -.8, 1.5, 0xa599be], [-1.9, .2, -2.1, 1.4, 0x99b9c9], [2.8, .2, 1.95, .9, 0xafa1c9]];
  for (const [x, y, z, scale, color] of mushrooms) {
    w.mushroom([x, y, z], scale, color, g);
    const light = new THREE.PointLight(color, 1.8, 3.5, 2); light.position.set(x, y + scale * .6, z); g.add(light);
  }
  // Crystal clusters have a real interaction: the pet touches them and they resonate.
  w.crystalClusters = [];
  for (const [x, z] of [[2.55, 2.35], [-3.9, -2], [.4, -2.3]]) {
    const cluster = w.group([x, .2, z], g);
    for (let i = 0; i < 5; i++) {
      const material = w.mat(i % 2 ? 0xafcbd3 : 0xb5a6d4, { emissive: i % 2 ? 0x6aa9b9 : 0x9176bc, emissiveIntensity: .35, roughness: .35, metalness: .15 });
      const c = w.mesh(new THREE.OctahedronGeometry(.25 + i % 2 * .06), material, [Math.cos(i * 2.4) * .26, .25 + (i % 3) * .14, Math.sin(i * 2.4) * .26], cluster);
      c.scale.y = 1.7 + i % 3 * .35; c.rotation.z = Math.cos(i * 2.4) * .3;
    }
    w.crystalClusters.push(cluster); w.labelObject(cluster, 'crystal');
    w.environmentMotion.push({ kind: 'crystal', object: cluster, environment: g });
  }
  // Stalagmites and strands of tiny glowing spores, no masonry or pipework.
  for (let i = 0; i < 9; i++) {
    const x = -4 + i * .95, h = .35 + (i % 3) * .25;
    w.mesh(new THREE.ConeGeometry(.15, h, 5), 0xa2a8b7, [x, h / 2 + 2.4, -2.8], g).rotation.z = Math.PI;
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.sin(i * 7.13) * 3.7, z = Math.cos(i * 4.7) * 2.5;
    if (x < -1.7 && z > 0) continue;
    w.ball(.045, w.mat(0xbdc8df, { emissive: 0x9badcf, emissiveIntensity: 1 }), [x, .3 + (i % 3) * .1, z], g);
  }
  g.visible = false; return g;
}
