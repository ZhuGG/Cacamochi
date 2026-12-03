import test from 'node:test';
import assert from 'node:assert/strict';
import { catchFirefly } from '../src/minigames.js';
import { QUESTS, dailyBoard, LEGACY_BOARD } from '../src/quests.js';
import { Game, initialState, normalizeState, loadGame, SAVE_KEY, LEGACY_KEY, xpNeeded } from '../src/game.js';

const now = Date.now();
test('les anciennes envies restent encaissables et les journées renouvellent le tableau', () => {
  const raw = initialState(now);
  delete raw.board;
  raw.missionProgress.wash = 2;
  const g = new Game(raw, now);
  assert.deepEqual(g.s.board, LEGACY_BOARD);
  assert.equal(g.claimMission('wash').ok, true);
  assert.equal(g.claimMission('wash').ok, false);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  g.advance(+tomorrow);
  assert.deepEqual(g.s.board, dailyBoard(+tomorrow));
  assert.deepEqual(g.s.missionClaimed, []);
  const available = new Set();
  for (let i = 0; i < 40; i++) {
    const board = dailyBoard(new Date(2026, 11, 1 + i));
    assert.equal(new Set(board).size, 3);
    board.forEach(id => available.add(id));
  }
  assert.deepEqual([...available].sort(), Object.keys(QUESTS).filter(id => id !== 'feed').sort());
});

test('les points des mini-jeux progressent sur les envies actives, même après rechargement', () => {
  const g = new Game({ ...initialState(now), board: ['flies', 'memory', 'different'] }, now);
  g.rewardGame('flies', 4);
  assert.equal(g.claimMission('flies').ok, false);
  g.rewardGame('memory', 2);
  const restored = new Game(JSON.parse(g.serialize()));
  restored.rewardGame('flies', 7);
  assert.equal(restored.s.missionProgress.flies, 6);
  assert.equal(restored.claimMission('memory').ok, true);
  assert.equal(restored.claimMission('flies').ok, true);
  assert.equal(restored.claimMission('explore').ok, false);
});

test('les chapitres suivent les découvertes de la sauvegarde et paient une seule fois', () => {
  const g = new Game({ ...initialState(now), totalActions: 5, sketches: ['canal', 'grotto'], souvenirs: ['Perle du siphon'] }, now);
  assert.equal(g.claimChapter('settle').ok, false);
  g.buy('fern');
  assert.equal(g.claimChapter('postcard').ok, false);
  const coins = g.s.coins;
  assert.equal(g.claimChapter('settle').ok, true);
  assert.equal(g.s.coins, coins + 60);
  const restored = new Game(JSON.parse(g.serialize()));
  assert.equal(restored.claimChapter('settle').ok, false);
  assert.equal(restored.claimChapter('postcard').ok, true);
  assert.equal(restored.claimChapter('echo').ok, false);
  restored.rewardGame('memory', 2);
  assert.equal(restored.claimChapter('echo').ok, true);
  assert.deepEqual(restored.s.chapters, ['settle', 'postcard', 'echo']);
});

test('une luciole dorée et le bonus de série se cumulent, une pause casse la série', () => {
  let run = { lastCatch: null, chain: 0, score: 0 };
  run = catchFirefly(run, false, 0);
  run = catchFirefly(run, false, 1200);
  run = catchFirefly(run, true, 2500);
  assert.equal(run.score, 7);
  run = catchFirefly(run, true, 4500);
  assert.equal(run.score, 10);
  assert.equal(run.chain, 1);
});
test('les trois épisodes ont un déclencheur, une conséquence unique et un soin gratuit', () => {
  const scenarios = [
    { id: 'nausea', stats: { hunger: 98 }, key: 'hunger', expected: 82, remedy: 'nap' },
    { id: 'tummy', stats: { hygiene: 30 }, key: 'hygiene', expected: 27 - 15, remedy: 'wash' },
    { id: 'blues', stats: { fun: 30, affection: 30 }, key: 'fun', expected: 22, remedy: 'cuddle' },
  ];
  for (const { id, stats, key, expected, remedy } of scenarios) {
    const game = new Game({ ...initialState(now), ...stats }, now);
    if (id !== 'blues') {
      const beforeCoins = game.s.coins;
      assert.equal(game.care('feed', now).warning, id);
      assert.equal(game.s.condition, null);
      assert.equal(game.s.coins, beforeCoins);
      assert.equal(game.care('feed', now + 50).ok, false);
      game.care('feed', now + 650);
    }
    assert.equal(game.s.condition, id);
    assert.equal(game.s[key], Math.max(15, expected));
    const loaded = new Game(JSON.parse(game.serialize()), now);
    assert.equal(loaded.s[key], game.s[key]);
    assert.equal(loaded.s.condition, id);
    loaded.care(remedy, now);
    assert.equal(loaded.s.condition, null);
    loaded.s.fun = 20;
    loaded.s.affection = 20;
    loaded.advance(now + 60000);
    assert.equal(loaded.s.condition, null);
    loaded.advance(now + 31 * 60000);
    assert.equal(loaded.s.condition, 'blues');
  }
});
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
  const g = new Game({ ...initialState(now), hunger: 20 }, now);
  [0, 3000, 6000].forEach(t => g.care('feed', now + t));
  const coins = g.s.coins; assert.equal(g.claimMission('feed').ok, true); assert.equal(g.s.coins, coins + 25);
  assert.equal(g.claimMission('feed').ok, false);
});
test('une longue absence reste douce et un nouveau jour renouvelle les rituels', () => {
  const raw = initialState(now - 3 * 86400000); raw.dailyActions = ['feed', 'wash', 'nap', 'cuddle']; raw.dailyClaimed = true;
  const g = new Game(raw, now); assert.equal(g.s.dailyClaimed, false); assert.deepEqual(g.s.dailyActions, []);
  for (const k of ['hunger', 'energy', 'fun', 'hygiene']) assert.ok(g.s[k] >= 15);
});
test('huit heures coûtent 36 points de satiété, y compris au retour le lendemain', () => {
  for (const hours of [8, 24]) {
    const raw = initialState(now - hours * 3600000);
    const g = new Game(raw, now);
    assert.equal(g.s.hunger, raw.hunger - 36);
  }
});
test('un autre soin ou une longue hésitation annule l’insistance au repas', () => {
  const g = new Game({ ...initialState(now), hunger: 99 }, now);
  assert.equal(g.care('feed', now).warning, 'nausea');
  g.care('cuddle', now + 1000);
  assert.equal(g.care('feed', now + 2000).warning, 'nausea');
  assert.equal(g.care('feed', now + 23000).warning, 'nausea');
  assert.equal(g.s.condition, null);
});
test('chaque interaction du lieu ajoute un seul croquis et les volumes survivent à la reprise', () => {
  const g = new Game(undefined, now);
  g.s.settings.musicVolume = 0;
  g.s.settings.effectsVolume = 56;
  assert.equal(g.finishWish('wheel'), null);
  for (const [place, action] of [['garden', 'plant'], ['canal', 'wheel'], ['grotto', 'crystal']]) {
    g.s.biome = place;
    assert.ok(g.finishWish(action));
    assert.equal(g.finishWish(action), null);
  }
  const loaded = new Game(JSON.parse(g.serialize()), now);
  assert.deepEqual(loaded.s.sketches, ['garden', 'canal', 'grotto']);
  assert.equal(loaded.s.settings.musicVolume, 0);
  assert.equal(loaded.s.settings.effectsVolume, 56);
  const legacy = new Game({ version: 4, settings: { sound: true } }, now);
  assert.deepEqual(legacy.s.sketches, []);
  assert.equal(legacy.s.settings.musicVolume, 45);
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
