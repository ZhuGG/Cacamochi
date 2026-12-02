import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { World } from '../src/world.js';

function fixture() {
  const world = Object.create(World.prototype);
  Object.assign(world, {
    time: 0, reduced: false, state: { expedition: null }, actionQueue: [], activity: null,
    petRoot: new THREE.Group(), pet: new THREE.Group(), effectGroup: new THREE.Group(),
    arms: [new THREE.Group(), new THREE.Group()], feet: [new THREE.Group(), new THREE.Group()],
    eyes: [new THREE.Group(), new THREE.Group()], dumbbell: new THREE.Group(), wateringCan: new THREE.Group(),
    toyBall: new THREE.Group(), foodPellets: Array.from({ length: 9 }, () => new THREE.Group()),
    el: { dataset: {} }, onInteract: () => {}, beginEffects: () => {},
  });
  world.petRoot.position.set(.05, .25, .6);
  return world;
}
test('un bain passe par le pont puis revient à son point de départ', () => {
  const world = fixture(); world.react('wash'); const job = world.activity;
  assert.equal(job.action, 'wash');
  assert.ok(job.points.some(p => p.x < -1.5 && p.y > .45 && p.z === .22));
  world.time = job.travel; world.animateActivity(world.time, .016, true);
  assert.equal(job.phase, 'act'); assert.ok(world.petRoot.position.distanceTo(job.target) < .001);
  world.time += job.duration; world.animateActivity(world.time, .016, true);
  assert.equal(job.phase, 'return');
  world.time += job.travel + .01; world.animateActivity(world.time, .016, true);
  assert.equal(world.activity, null);
  assert.ok(world.petRoot.position.distanceTo(new THREE.Vector3(.05, .25, .6)) < .001);
});
test('les soins successifs sont animés dans l’ordre et la gamelle se vide pendant le repas', () => {
  const world = fixture(); world.react('feed'); world.react('nap');
  assert.equal(world.activity.action, 'feed'); assert.equal(world.actionQueue[0].action, 'nap');
  const job = world.activity;
  world.time = job.travel; world.animateActivity(world.time, .016, true);
  world.time += job.duration; world.animateActivity(world.time, .016, true);
  assert.ok(world.foodPellets.every(p => !p.visible));
  world.time += job.travel; world.animateActivity(world.time, .016, true);
  assert.equal(world.activity.action, 'nap');
  world.cancelActivities(); assert.equal(world.activity, null); assert.equal(world.actionQueue.length, 0);
});
test('une interaction sans déplacement conserve des coordonnées finies', () => {
  const world = fixture(), point = new THREE.Vector3(1, .25, 2);
  for (const p of [0, .5, 1]) assert.deepEqual(world.sampleRoute([point, point], p).toArray(), point.toArray());
});
