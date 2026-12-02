export const SAVE_KEY = 'cacamochi.refuge.v4';
export const LEGACY_KEY = 'cacamochi.v3.save';
export const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n));
export const xpNeeded = level => 70 + level * 30;
export const STAT_KEYS = ['hunger', 'fun', 'hygiene', 'energy', 'affection', 'discipline'];
export const EVOLUTIONS = [
  { level: 1, name: 'Bouseau', title: 'Apprenti de la cuvette', color: '#ad7b52' },
  { level: 4, name: 'Skatour', title: 'Éclaireur des urinoirs', color: '#a27c49' },
  { level: 7, name: 'Cacabra', title: 'Chevalier du siphon', color: '#8a8b55' },
  { level: 10, name: 'Skalibur', title: 'Seigneur des fosses', color: '#799d87' },
  { level: 14, name: 'Thanabouse', title: 'Oracle des latrines', color: '#9685ae' },
  { level: 18, name: 'Crottal', title: 'Empereur des égouts', color: '#b59a58' },
];
export const evolution = state => [...EVOLUTIONS].reverse().find(e => state.level >= e.level);
export const ACTIONS = [
  { id: 'feed', name: 'Nourrir', icon: 'food', hint: '+22 satiété · +6 énergie', xp: 8, effects: { hunger: 22, energy: 6, hygiene: -3 }, speech: 'Un festin digne du roi des égouts !' },
  { id: 'play', name: 'Jouer', icon: 'game', hint: '+20 bonheur · −8 énergie', xp: 12, effects: { fun: 20, energy: -8, hunger: -5 }, speech: 'Encore ! Encore !' },
  { id: 'wash', name: 'Laver', icon: 'bubbles', hint: '+28 propreté · −3 énergie', xp: 7, effects: { hygiene: 28, energy: -3 }, speech: 'Propre comme un sou neuf. Enfin, presque.' },
  { id: 'nap', name: 'Reposer', icon: 'bed', hint: '+26 énergie · +5 bonheur', xp: 8, effects: { energy: 26, fun: 5, hunger: -5 }, speech: 'Juste cinq petites minutes…' },
  { id: 'train', name: 'Entraîner', icon: 'train', hint: '+16 rigueur · −12 énergie', xp: 16, effects: { discipline: 16, energy: -12, fun: -4 }, speech: 'Un jour, je soulèverai une bouche d’égout.' },
  { id: 'cuddle', name: 'Câliner', icon: 'heart', hint: '+16 complicité · +8 bonheur', xp: 6, effects: { affection: 16, fun: 8 }, speech: 'Mon endroit préféré ? Juste à côté de toi.' },
];
export const LOCATIONS = [
  { id: 'garden', name: 'Le jardin des oubliés', short: 'Jardin des oubliés', level: 1, duration: 30, energy: 10, coins: 35, xp: 20, icon: 'sprout', souvenir: 'Trèfle des canalisations', description: 'Sous les pavés, un petit jardin qui n’attendait que vous.' },
  { id: 'canal', name: 'Les canaux de jade', short: 'Canaux de jade', level: 3, duration: 60, energy: 18, coins: 65, xp: 35, icon: 'bubbles', souvenir: 'Perle du siphon', description: 'L’eau scintille. Quelque chose brille tout au fond…' },
  { id: 'grotto', name: 'La grotte des murmures', short: 'Grotte des murmures', level: 6, duration: 90, energy: 25, coins: 100, xp: 55, icon: 'mushroom', souvenir: 'Cristal chuchoteur', description: 'Des champignons lumineux et de très vieux secrets.' },
];
export const SHOP = [
  { id: 'fern', name: 'Fougère vagabonde', price: 65, type: 'decor', icon: 'plant', description: 'Un peu de verdure à côté du petit pont.' },
  { id: 'lantern', name: 'Lanterne des lucioles', price: 90, type: 'decor', icon: 'sun', description: 'Une lumière rassurante, même au fond du trou.' },
  { id: 'mushrooms', name: 'Colonie lumineuse', price: 120, type: 'decor', icon: 'mushroom', description: 'Trois nouveaux voisins. Ils brillent dans le noir.' },
  { id: 'feast', name: 'Festin du dimanche', price: 35, type: 'care', icon: 'food', description: '+35 satiété, +15 bonheur. Fait maison.', effects: { hunger: 35, fun: 15 } },
  { id: 'tonic', name: 'Rosée de minuit', price: 45, type: 'care', icon: 'bolt', description: '+40 énergie. Pour les grandes journées.', effects: { energy: 40 } },
  { id: 'soap', name: 'Savon de rivière', price: 30, type: 'care', icon: 'bubbles', description: '+40 propreté, +8 complicité. Ça mousse !', effects: { hygiene: 40, affection: 8 } },
];
export const MISSIONS = [
  { id: 'feed', name: 'Le bonheur est dans le bol', description: 'Servir 3 repas', goal: 3, reward: 25 },
  { id: 'wash', name: 'Une beauté des égouts', description: 'Prendre 2 bains', goal: 2, reward: 20 },
  { id: 'explore', name: 'Le goût de l’aventure', description: 'Terminer 1 exploration', goal: 1, reward: 35 },
];
const today = now => new Date(now).toLocaleDateString('en-CA');
export function initialState(now = Date.now()) {
  return { version: 4, name: '', level: 1, xp: 0, coins: 120, stars: 0, hunger: 72, fun: 80, hygiene: 65, energy: 84, affection: 40, discipline: 35, createdAt: now, lastSavedAt: now, dailyDate: today(now), dailyActions: [], dailyClaimed: false, missionProgress: { feed: 0, wash: 0, explore: 0 }, missionClaimed: [], inventory: [], equipped: [], souvenirs: [], visited: ['garden'], biome: 'garden', expedition: null, totalActions: 0, gamesPlayed: 0, records: { flies: 0, memory: 0 }, path: '', traits: [], log: [{ text: 'Un petit Bouseau pose ses valises au jardin des oubliés.', time: now, type: 'sprout' }], settings: { sound: false, night: false, low: false } };
}
const finite = (n, fallback, min = 0, max = 1e9) => typeof n === 'number' && Number.isFinite(n) ? clamp(n, min, max) : fallback;
const strings = (value, allowed) => Array.isArray(value) ? [...new Set(value.filter(x => typeof x === 'string' && (!allowed || allowed.includes(x))))].slice(0, 100) : [];
export function normalizeState(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Sauvegarde invalide.');
  const s = initialState(now);
  for (const key of STAT_KEYS) s[key] = finite(raw[key], s[key], 0, 100);
  s.name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
  for (const key of ['level', 'xp', 'coins', 'stars', 'totalActions', 'gamesPlayed']) s[key] = Math.floor(finite(raw[key], s[key], key === 'level' ? 1 : 0, key === 'level' ? 100 : 1e7));
  s.createdAt = finite(raw.createdAt, now, 0, now);
  s.lastSavedAt = finite(raw.lastSavedAt, now, 0, now);
  s.dailyDate = typeof raw.dailyDate === 'string' ? raw.dailyDate.slice(0, 20) : today(now);
  s.dailyActions = strings(raw.dailyActions, ACTIONS.map(a => a.id));
  s.dailyClaimed = raw.dailyClaimed === true;
  for (const m of MISSIONS) s.missionProgress[m.id] = finite(raw.missionProgress?.[m.id], 0, 0, m.goal);
  s.missionClaimed = strings(raw.missionClaimed, MISSIONS.map(m => m.id));
  s.inventory = strings(raw.inventory, SHOP.filter(i => i.type === 'decor').map(i => i.id));
  s.equipped = strings(raw.equipped, s.inventory);
  s.souvenirs = strings(raw.souvenirs, LOCATIONS.map(l => l.souvenir));
  s.visited = strings(raw.visited, LOCATIONS.map(l => l.id));
  if (!s.visited.includes('garden')) s.visited.push('garden');
  s.biome = s.visited.includes(raw.biome) ? raw.biome : 'garden';
  const destination = LOCATIONS.find(l => l.id === raw.expedition?.id);
  if (destination && Number.isFinite(raw.expedition?.endsAt)) s.expedition = { id: destination.id, endsAt: finite(raw.expedition.endsAt, now, 0, now + destination.duration * 1000) };
  s.path = ['chaos', 'saint', 'balanced'].includes(raw.path || raw.evolutionPath) ? raw.path || raw.evolutionPath : '';
  s.traits = strings(raw.traits, ['gourmand', 'showman', 'stoic']);
  s.records.flies = finite(raw.records?.flies, 0, 0, 10000);
  s.records.memory = finite(raw.records?.memory, 0, 0, 1000);
  if (Array.isArray(raw.log)) s.log = raw.log.filter(l => l && typeof l.text === 'string').slice(0, 50).map(l => ({ text: l.text.slice(0, 240), time: finite(l.time, now, 0, now), type: typeof l.type === 'string' ? l.type.slice(0, 20) : 'book' }));
  for (const key of ['sound', 'night', 'low']) s.settings[key] = raw.settings?.[key] === true;
  return s;
}
export class Game {
  constructor(raw, now = Date.now()) {
    this.state = raw ? normalizeState(raw, now) : initialState(now);
    this.cooldowns = {};
    this.lastTick = now;
    this.storageAvailable = true;
    this.advance(now);
  }
  get s() { return this.state; }
  log(text, type = 'sparkles') { this.s.log.unshift({ text, time: Date.now(), type }); this.s.log = this.s.log.slice(0, 50); }
  addXp(amount) {
    this.s.xp += amount;
    const old = evolution(this.s);
    while (this.s.xp >= xpNeeded(this.s.level) && this.s.level < 100) {
      this.s.xp -= xpNeeded(this.s.level); this.s.level++; this.s.stars++; this.s.coins += 15;
      this.log(`Niveau ${this.s.level} ! +15 pièces et une étoile.`, 'trophy');
    }
    if (evolution(this.s) !== old) this.log(`${old.name} devient ${evolution(this.s).name}. Une nouvelle aventure commence !`, 'sparkles');
    if (this.s.level >= 6 && !this.s.path) {
      this.s.path = this.s.hygiene + this.s.discipline > this.s.fun + this.s.hunger + 30 ? 'saint' : this.s.fun + this.s.hunger > this.s.hygiene + this.s.discipline + 30 ? 'chaos' : 'balanced';
      this.log('Une voie d’évolution se dessine. Découvre-la dans la collection.', 'sprout');
    }
  }
  bounds() { for (const k of STAT_KEYS) this.s[k] = clamp(this.s[k]); }
  unlockTraits() {
    const choices = { gourmand: this.s.hunger >= 92, showman: this.s.fun >= 90 && this.s.affection >= 70, stoic: this.s.discipline >= 85 };
    for (const [id, ready] of Object.entries(choices)) if (ready && !this.s.traits.includes(id)) { this.s.traits.push(id); this.log(`Nouveau trait : ${id === 'gourmand' ? 'Gourmand des égouts' : id === 'showman' ? 'Âme de fête' : 'Sage du siphon'}.`, 'sparkles'); }
  }
  advance(now = Date.now()) {
    const mins = clamp((now - this.s.lastSavedAt) / 60000, 0, 480);
    const rates = { hunger: this.s.traits.includes('gourmand') ? 1.4 : 1.1, fun: .65, hygiene: .55, energy: this.s.traits.includes('stoic') ? .45 : .65, affection: .1, discipline: .05 };
    for (const key of STAT_KEYS) this.s[key] = Math.max(15, this.s[key] - rates[key] * mins);
    if (this.s.dailyDate !== today(now)) {
      this.s.dailyDate = today(now); this.s.dailyActions = []; this.s.dailyClaimed = false;
      this.s.missionProgress = { feed: 0, wash: 0, explore: 0 }; this.s.missionClaimed = [];
    }
    this.s.lastSavedAt = now;
    this.bounds();
  }
  care(id, now = Date.now()) {
    const a = ACTIONS.find(a => a.id === id);
    if (!a) return { ok: false, message: 'Ce soin n’existe pas.' };
    if (this.s.expedition) return { ok: false, message: 'Ton compagnon est en exploration. Il revient bientôt !' };
    if (now < (this.cooldowns[id] || 0)) return { ok: false, message: 'Un petit instant, il en profite encore !' };
    if (['play', 'train'].includes(id) && this.s.energy < 15) return { ok: false, message: 'Un peu de repos avant de se dépenser.' };
    this.advance(now);
    for (const [k, v] of Object.entries(a.effects)) this.s[k] += id === 'feed' && k === 'hunger' && this.s.traits.includes('gourmand') ? v * 1.25 : v;
    const xp = this.s.traits.includes('showman') && ['play', 'cuddle'].includes(id) ? Math.round(a.xp * 1.2) : a.xp;
    this.addXp(xp); this.s.coins += 3; this.s.totalActions++;
    if (!this.s.dailyActions.includes(id)) this.s.dailyActions.push(id);
    if (id in this.s.missionProgress) this.s.missionProgress[id]++;
    this.cooldowns[id] = now + 2400;
    this.bounds(); this.unlockTraits();
    this.log(`${a.name} : ${a.speech}`, a.icon);
    return { ok: true, message: `+${xp} XP · +3 pièces`, speech: a.speech };
  }
  claimDaily() {
    this.advance();
    if (this.s.dailyClaimed || this.s.dailyActions.length < 4) return { ok: false, message: 'Fais quatre soins différents pour recevoir ton cadeau.' };
    this.s.dailyClaimed = true; this.s.coins += 40; this.addXp(25);
    this.log('Les petits rituels du jour sont terminés. +40 pièces, +25 XP.', 'gift');
    return { ok: true, message: 'Bravo ! +40 pièces et +25 XP.' };
  }
  claimMission(id) {
    this.advance();
    const m = MISSIONS.find(m => m.id === id);
    if (!m || this.s.missionClaimed.includes(id) || this.s.missionProgress[id] < m.goal) return { ok: false, message: 'Cette envie n’est pas encore accomplie.' };
    this.s.missionClaimed.push(id); this.s.coins += m.reward; this.addXp(12);
    this.log(`Envie accomplie : ${m.name}. +${m.reward} pièces.`, 'flag');
    return { ok: true, message: `Envie accomplie ! +${m.reward} pièces et +12 XP.` };
  }
  buy(id) {
    const item = SHOP.find(i => i.id === id);
    if (!item) return { ok: false, message: 'Cet objet n’existe pas.' };
    if (item.type === 'decor' && this.s.inventory.includes(id)) {
      this.s.equipped = this.s.equipped.includes(id) ? this.s.equipped.filter(x => x !== id) : [...this.s.equipped, id];
      return { ok: true, message: this.s.equipped.includes(id) ? 'Un petit recoin encore plus accueillant.' : 'Décoration rangée dans ta collection.' };
    }
    if (this.s.coins < item.price) return { ok: false, message: `Encore ${item.price - this.s.coins} pièces pour cet objet.` };
    if (item.type === 'care' && this.s.expedition) return { ok: false, message: 'Attends le retour de ton compagnon pour lui offrir ça.' };
    this.s.coins -= item.price;
    if (item.type === 'decor') { this.s.inventory.push(id); this.s.equipped.push(id); }
    else { for (const [k, v] of Object.entries(item.effects)) this.s[k] += v; this.bounds(); this.unlockTraits(); }
    this.log(`Un nouvel achat : ${item.name}.`, item.icon);
    return { ok: true, message: `${item.name} ${item.type === 'decor' ? 'installée dans le refuge' : 'offert à ton compagnon'} !` };
  }
  startExpedition(id, now = Date.now()) {
    this.advance(now);
    const l = LOCATIONS.find(l => l.id === id);
    if (!l || this.s.level < l.level) return { ok: false, message: `Ce lieu se débloque au niveau ${l?.level || 1}.` };
    if (this.s.expedition) return { ok: false, message: 'Une aventure à la fois !' };
    if (this.s.energy < l.energy) return { ok: false, message: `Il faut ${l.energy} points d’énergie pour partir.` };
    this.s.energy -= l.energy; this.s.expedition = { id, endsAt: now + l.duration * 1000 };
    this.log(`Départ en exploration : ${l.name}.`, 'compass');
    return { ok: true, message: `À bientôt ! Retour dans ${l.duration} secondes.` };
  }
  finishExpedition(now = Date.now()) {
    if (!this.s.expedition || now < this.s.expedition.endsAt) return { ok: false, message: 'L’exploration continue…' };
    const l = LOCATIONS.find(l => l.id === this.s.expedition.id);
    this.s.expedition = null; this.s.coins += l.coins; this.addXp(l.xp); this.s.fun += 12; this.s.missionProgress.explore++;
    const first = !this.s.souvenirs.includes(l.souvenir);
    if (first) { this.s.souvenirs.push(l.souvenir); this.s.stars++; }
    if (!this.s.visited.includes(l.id)) this.s.visited.push(l.id);
    this.s.biome = l.id; this.bounds();
    this.log(`Retour de ${l.name} : +${l.coins} pièces, +${l.xp} XP${first ? ` et ${l.souvenir}` : ''}.`, 'compass');
    return { ok: true, message: `De retour ! +${l.coins} pièces · +${l.xp} XP${first ? ' · un nouveau souvenir !' : ''}` };
  }
  rewardGame(id, score) {
    if (!['flies', 'memory'].includes(id)) return { ok: false, message: 'Épreuve inconnue.' };
    score = Math.floor(clamp(Number(score) || 0, 0, id === 'flies' ? 40 : 20));
    const coins = score * (id === 'flies' ? 4 : 9), xp = score * (id === 'flies' ? 3 : 7);
    this.s.coins += coins; this.addXp(xp); this.s.fun += Math.min(20, score * 2); this.s.energy -= 5; this.s.gamesPlayed++;
    this.s.records[id] = Math.max(this.s.records[id], score); this.bounds(); this.unlockTraits();
    this.log(`${id === 'flies' ? 'Chasse aux lucioles' : 'Mémoire des champignons'} : ${score} points, +${coins} pièces.`, 'game');
    return { ok: true, message: `${score} points ! +${coins} pièces · +${xp} XP` };
  }
  serialize() { return JSON.stringify(this.s); }
}
export function loadGame(storage, now = Date.now()) {
  let game;
  try {
    const current = storage.getItem(SAVE_KEY);
    if (current) { const data = JSON.parse(current); if (data.version !== 4) throw new Error('Version inconnue.'); game = new Game(data, now); }
    else {
      const old = JSON.parse(storage.getItem(LEGACY_KEY) || 'null');
      if (old?.version === 3) {
        game = new Game({ ...old, version: 4, log: undefined, createdAt: now, lastSavedAt: now }, now);
        game.log('Ton ancien compagnon a trouvé son nouveau refuge. Bienvenue à la maison !', 'home');
        game.migrated = true;
      }
    }
  } catch { game = new Game(undefined, now); game.loadError = true; }
  return game || new Game(undefined, now);
}
