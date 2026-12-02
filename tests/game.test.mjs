import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, initialState, normalizeState, loadGame, SAVE_KEY, LEGACY_KEY, xpNeeded } from '../src/game.js';

const now = Date.now();
test('les récompenses quotidiennes exigent quatre soins différents et ne sont versées qu’une fois', () => {
  const g = new Game(undefined, now);
  for (let i = 0; i < 4; i++) g.care('cuddle', now + i * 3000);
  assert.equal(g.s.dailyActions.length, 1);
  assert.equal(g.claimDaily().ok, false);
  ['feed', 'wash', 'nap'].forEach((id, i) => g.care(id, now + 15000 + i * 3000));
  const before = g.s.coins; assert.equal(g.claimDaily().ok, true); assert.equal(g.s.coins, before + 40);
  assert.equal(g.claimDaily().ok, false); assert.equal(g.s.coins, before + 40);
});
test('un achat ne crée ni dette ni double débit et une décoration peut être rangée', () => {
  const g = new Game(undefined, now);
  assert.equal(g.buy('mushrooms').ok, true); assert.equal(g.s.coins, 0);
  assert.equal(g.buy('tonic').ok, false); assert.equal(g.s.coins, 0);
  assert.ok(g.s.equipped.includes('mushrooms'));
  assert.equal(g.buy('mushrooms').ok, true); assert.ok(!g.s.equipped.includes('mushrooms'));
  assert.equal(g.buy('mushrooms').ok, true); assert.equal(g.s.coins, 0);
});
test('une exploration coûte de l’énergie et rapporte une seule récompense après son délai', () => {
  const g = new Game(undefined, now), energy = g.s.energy;
  assert.equal(g.startExpedition('grotto', now).ok, false);
  assert.equal(g.startExpedition('garden', now).ok, true); assert.equal(g.s.energy, energy - 10);
  assert.equal(g.care('feed', now).ok, false);
  assert.equal(g.startExpedition('garden', now).ok, false);
  assert.equal(g.finishExpedition(now + 29000).ok, false);
  const coins = g.s.coins; assert.equal(g.finishExpedition(now + 30001).ok, true);
  assert.equal(g.s.coins, coins + 35); assert.equal(g.s.souvenirs.length, 1); assert.equal(g.s.stars, 1);
  assert.equal(g.finishExpedition(now + 60000).ok, false); assert.equal(g.s.coins, coins + 35);
});
test('la progression débloque niveaux, évolutions et voie et borne les besoins', () => {
  const g = new Game(undefined, now); g.addXp(2500);
  assert.ok(g.s.level >= 7); assert.ok(g.s.path); assert.ok(g.s.stars > 0);
  assert.ok(g.s.xp < xpNeeded(g.s.level));
  for (let i = 0; i < 20; i++) g.care('feed', now + i * 3000);
  assert.equal(g.s.hunger, 100); assert.ok(g.s.hygiene >= 0); assert.ok(g.s.traits.includes('gourmand'));
});
test('les missions sont réclamées une seule fois', () => {
  const g = new Game(undefined, now); [0, 3000, 6000].forEach(t => g.care('feed', now + t));
  const coins = g.s.coins; assert.equal(g.claimMission('feed').ok, true); assert.equal(g.s.coins, coins + 25);
  assert.equal(g.claimMission('feed').ok, false);
});
test('une longue absence reste douce et un nouveau jour renouvelle les rituels', () => {
  const raw = initialState(now - 3 * 86400000); raw.dailyActions = ['feed', 'wash', 'nap', 'cuddle']; raw.dailyClaimed = true;
  const g = new Game(raw, now); assert.equal(g.s.dailyClaimed, false); assert.deepEqual(g.s.dailyActions, []);
  for (const k of ['hunger', 'energy', 'fun', 'hygiene']) assert.ok(g.s[k] >= 15);
});
test('la lecture des sauvegardes rejette les nombres et objets importés invalides', () => {
  const normalized = normalizeState({ level: Infinity, coins: -90, hunger: 999, energy: NaN, inventory: ['fern', 'unknown'], equipped: ['mushrooms'], expedition: { id: 'bad', endsAt: now }, name: '<img>' }, now);
  assert.equal(normalized.level, 1); assert.equal(normalized.coins, 0); assert.equal(normalized.hunger, 100); assert.equal(normalized.energy, 84);
  assert.deepEqual(normalized.inventory, ['fern']); assert.deepEqual(normalized.equipped, []); assert.equal(normalized.expedition, null);
});
test('une partie v3 est reprise sans supprimer son original ; une sauvegarde abîmée ne bloque pas le jeu', () => {
  const values = new Map([[LEGACY_KEY, JSON.stringify({ version: 3, level: 7, coins: 234, stars: 4, xp: 28, hunger: 90, traits: ['stoic'] })]]);
  const storage = { getItem: key => values.get(key) || null };
  const g = loadGame(storage, now); assert.equal(g.migrated, true); assert.equal(g.s.level, 7); assert.equal(g.s.coins, 234); assert.ok(values.has(LEGACY_KEY));
  values.set(SAVE_KEY, '{bad-json'); const fresh = loadGame(storage, now); assert.equal(fresh.loadError, true); assert.equal(fresh.s.level, 1);
});
test('les gains des mini-jeux sont bornés et le record persiste', () => {
  const g = new Game(undefined, now); g.rewardGame('flies', 8); assert.equal(g.s.records.flies, 8);
  g.rewardGame('flies', 3); assert.equal(g.s.records.flies, 8);
  g.rewardGame('memory', -4); assert.equal(g.s.records.memory, 0);
  const loaded = new Game(JSON.parse(g.serialize()), now); assert.equal(loaded.s.records.flies, 8);
});
