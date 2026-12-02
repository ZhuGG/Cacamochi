import { icon, hydrateIcons } from './icons.js';
import { Game, loadGame, SAVE_KEY, ACTIONS, EVOLUTIONS, LOCATIONS, MISSIONS, SHOP, evolution, xpNeeded, normalizeState } from './game.js';
import { World } from './world.js';

const $ = s => document.querySelector(s);
const escape = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let game;
try { game = loadGame(localStorage); } catch { game = new Game(); game.storageAvailable = false; }
let world, modalView = '', currentGame = null, audio, soundNodes = [], toastTimer, speechTimer;
const timers = new Set();
const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
const s = () => game.s;
const showToast = message => { clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').classList.add('show'); toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 4200); };
function speak(text, duration = 4200) { clearTimeout(speechTimer); $('#speech span').textContent = text; $('#speech').classList.add('show'); speechTimer = setTimeout(() => $('#speech').classList.remove('show'), duration); }
function save() {
  try { localStorage.setItem(SAVE_KEY, game.serialize()); game.storageAvailable = true; }
  catch { game.storageAvailable = false; }
  $('#saveStatus').innerHTML = game.storageAvailable ? `${icon('check')} Progression sauvegardée` : 'Sauvegarde indisponible · exporte ta partie';
}
function result(r, reaction) {
  showToast(r.message);
  if (r.ok) { if (reaction) world?.react(reaction); if (r.speech) speak(r.speech); note(660, .12); render(); save(); }
  else note(220, .1);
  return r.ok;
}
function care(id) {
  if (currentGame) return showToast('Termine d’abord le mini-jeu.');
  if (world && !world.canAcceptAction()) return showToast('Il profite encore de ses attentions. Laisse-lui un petit instant.');
  const r = game.care(id); result(r, id);
  if (r.ok) { const button = $(`[data-care="${id}"]`); button.classList.add('cooling'); later(() => button.classList.remove('cooling'), 2400); }
}
const stats = [
  ['hunger', 'Satiété', 'food', '#b6b974'], ['fun', 'Bonheur', 'smile', '#a6b981'],
  ['hygiene', 'Propreté', 'bubbles', '#91b5aa'], ['energy', 'Énergie', 'bolt', '#bdba87'],
  ['discipline', 'Rigueur', 'train', '#b3ad90'],
];
function render() {
  const state = s(), evo = evolution(state), name = state.name || evo.name;
  $('#coins').textContent = state.coins.toLocaleString('fr-FR'); $('#stars').textContent = state.stars.toLocaleString('fr-FR');
  $('#day').textContent = 1 + Math.floor((Date.now() - state.createdAt) / 86400000);
  $('#petName').textContent = name; $('#level').textContent = state.level; $('#petTitle').textContent = evo.title;
  $('.avatar').textContent = name.charAt(0).toUpperCase(); $('.mission-heading h3').textContent = `Les envies de ${name}`;
  const lowest = Math.min(state.hunger, state.energy, state.hygiene, state.fun);
  $('#moodLabel').textContent = state.expedition ? 'Le nez dehors, le cœur léger' : lowest < 25 ? 'Un petit soin lui ferait du bien' : state.fun > 70 ? 'Heureux d’être avec toi' : 'Tranquille dans son petit coin';
  const next = EVOLUTIONS.find(e => e.level > state.level);
  $('.xp-label>span').innerHTML = next ? `Évolution au niv. ${next.level} ${icon('sparkles')}` : `Progression ${icon('sparkles')}`;
  $('#xpText').textContent = `${Math.floor(state.xp)} / ${xpNeeded(state.level)} XP`; $('#xpBar').style.width = `${Math.min(100, state.xp / xpNeeded(state.level) * 100)}%`;
  $('#stats').innerHTML = stats.map(([key, label, glyph, color]) => `<div class="stat-line" style="--stat:${state[key] < 25 ? '#bd9071' : color}">${icon(glyph)}<div><div class="stat-head"><span class="stat-name">${label}</span></div><div class="progress-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(state[key])}"><span style="width:${state[key]}%"></span></div></div><strong>${Math.round(state[key])}<span class="sr-only"> sur 100</span></strong></div>`).join('');
  $('#affectionValue').textContent = `${Math.round(state.affection)} %`;
  $('#affectionDots').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${i < Math.round(state.affection / 10) ? 'filled' : ''}"></span>`).join('');
  const daily = Math.min(4, state.dailyActions.length);
  $('#dailyCount').textContent = `${daily}/4`; $('#ritualChecks').innerHTML = Array.from({ length: 4 }, (_, i) => `<span class="${i < daily ? 'done' : ''}"></span>`).join('');
  $('#claimDaily').disabled = daily < 4 || state.dailyClaimed; $('#claimDaily').textContent = state.dailyClaimed ? 'Reçu !' : daily >= 4 ? 'Récupérer' : 'À toi de jouer';
  $('#missionTotal').textContent = `${state.missionClaimed.length} / 3`;
  $('#missions').innerHTML = MISSIONS.map(m => { const n = Math.min(m.goal, state.missionProgress[m.id]), claimed = state.missionClaimed.includes(m.id); return `<article class="mission-card"><span class="mission-check ${n >= m.goal ? 'done' : ''}">${n >= m.goal ? icon('check') : ''}</span><div><strong>${m.name}</strong><small>${m.description} · ${n}/${m.goal}</small></div>${n >= m.goal && !claimed ? `<button data-claim="${m.id}">Recevoir</button>` : `<span class="reward">${claimed ? icon('check') : `+${m.reward}`}</span>`}</article>`; }).join('');
  const l = LOCATIONS.find(l => l.id === state.biome); $('#locationLabel').textContent = l.name;
  $('.world-card').classList.toggle('night', state.settings.night);
  $('#weatherLabel').textContent = state.settings.night ? 'Les lucioles veillent' : state.biome === 'grotto' ? 'Lueur souterraine' : 'Douce éclaircie';
  $('#nightButton').innerHTML = icon(state.settings.night ? 'sun' : 'moon'); $('#nightButton').setAttribute('aria-label', state.settings.night ? 'Passer en ambiance de jour' : 'Passer en ambiance nocturne');
  $('#soundButton').innerHTML = icon(state.settings.sound ? 'volume' : 'volume-off'); $('#soundButton').setAttribute('aria-label', state.settings.sound ? 'Couper le son' : 'Activer le son');
  $('#exploreHint').textContent = state.expedition ? `En balade · retour dans ${secondsLeft()} s` : 'Les égouts cachent de beaux trésors.';
  world?.sync(state);
}
$('#careActions').innerHTML = ACTIONS.map(a => `<button class="care-button" data-care="${a.id}" title="${a.hint}"><span>${icon(a.icon)}</span>${a.name}</button>`).join('');
hydrateIcons();
document.addEventListener('click', e => {
  const careButton = e.target.closest('[data-care]'); if (careButton) return care(careButton.dataset.care);
  const claim = e.target.closest('[data-claim]'); if (claim) return result(game.claimMission(claim.dataset.claim));
  const nav = e.target.closest('[data-view]'); if (nav) { const view = nav.dataset.view; if (view === 'home') { $('#modal').close(); world?.resetCamera(); } else openView(view); }
});
$('.brand').addEventListener('click', e => { e.preventDefault(); $('#modal').close(); world?.resetCamera(); });
$('#claimDaily').addEventListener('click', () => result(game.claimDaily()));
$('#renameButton').addEventListener('click', () => openView('rename'));
$('#closeModal').addEventListener('click', () => $('#modal').close());
$('#modal').addEventListener('click', e => { if (e.target === $('#modal')) { const r = $('#modal').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('#modal').close(); } });
$('#modal').addEventListener('close', () => { modalView = ''; document.querySelectorAll('[data-view]').forEach(n => n.classList.toggle('active', n.dataset.view === 'home')); });
$('#nightButton').addEventListener('click', () => { s().settings.night = !s().settings.night; render(); save(); });
$('#soundButton').addEventListener('click', toggleSound);
$('#resetCamera').addEventListener('click', () => world?.resetCamera());
$('#photoButton').addEventListener('click', () => { if (world) { world.photo(); showToast('Un souvenir du refuge a été enregistré.'); } });
$('#fullscreenButton').addEventListener('click', () => { const expanded = $('.world-card').classList.toggle('expanded'); $('#fullscreenButton').setAttribute('aria-label', expanded ? 'Réduire le refuge' : 'Agrandir le refuge'); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('.world-card').classList.remove('expanded'); if (currentGame && !$('#modal').open) endMiniGame(true); }
  if (currentGame?.id === 'memory' && /^[1-4]$/.test(e.key) && !$('#modal').open) { e.preventDefault(); memoryInput(+e.key - 1); }
});
function secondsLeft() { return s().expedition ? Math.max(0, Math.ceil((s().expedition.endsAt - Date.now()) / 1000)) : 0; }
function openView(view) {
  if (currentGame) return showToast('Termine ou quitte le mini-jeu avant de partir.');
  modalView = view;
  const titles = { explore: 'Sous les pavés, l’aventure.', collection: 'Les petites merveilles.', shop: 'Le marché des trouvailles.', games: 'À toi de jouer.', journal: 'La vie, en petits moments.', settings: 'Comme à la maison.', rename: 'Un nom rien qu’à lui.' };
  $('#modalTitle').textContent = titles[view] || titles.explore;
  $('#modalEyebrow').textContent = { explore: 'UN MONDE À DÉCOUVRIR', collection: 'CHAQUE AVENTURE LAISSE UNE TRACE', shop: 'RIEN NE SE PERD, TOUT SE CHINE', games: 'LES ÉPREUVES DES ÉGOUTS', journal: 'LE JOURNAL DU REFUGE', settings: 'LES RÉGLAGES DU REFUGE', rename: 'TON COMPAGNON, TON HISTOIRE' }[view];
  document.querySelectorAll('[data-view]').forEach(n => n.classList.toggle('active', n.dataset.view === view));
  renderModal(); if (!$('#modal').open) $('#modal').showModal();
}
function renderModal() {
  const content = $('#modalContent'), state = s();
  if (modalView === 'explore') {
    content.innerHTML = `<p class="modal-intro">Envoie ton compagnon en balade. Il reviendra avec des pièces, de l’expérience et, la première fois, un souvenir du lieu. Le décor change à son retour.</p>${state.expedition ? `<div class="expedition-banner">${icon('compass')}<div><h3>Une petite aventure est en cours</h3><p id="expeditionCountdown">Retour dans ${secondsLeft()} secondes.</p></div><button class="primary-button" id="finishExpedition" ${secondsLeft() > 0 ? 'disabled' : ''}>${secondsLeft() > 0 ? 'En exploration' : 'Accueillir'}</button></div>` : ''}<div class="modal-grid">${LOCATIONS.map(l => { const locked = state.level < l.level; return `<article class="destination"><div class="destination-art">${icon(locked ? 'lock' : l.icon)}</div><h3>${l.short}</h3><p>${l.description}</p><div class="destination-meta"><span>${icon('clock')} ${l.duration} s</span><span>${icon('bolt')} ${l.energy}</span><span>${icon('coin')} +${l.coins}</span></div><button class="primary-button" data-expedition="${l.id}" ${locked || state.expedition ? 'disabled' : ''}>${locked ? `Niveau ${l.level}` : 'Partir en balade'}</button>${state.visited.includes(l.id) ? `<button class="visit-button secondary-button" data-biome="${l.id}" style="margin-top:8px;width:100%;font-size:10px" ${state.expedition ? 'disabled' : ''}>${state.biome === l.id ? 'Décor actuel' : 'Installer ce décor'}</button>` : ''}</article>`; }).join('')}</div><p class="inline-note">${icon('leaf')} Pas de risque de perdre ton compagnon. Un peu de repos et il sera prêt à repartir.</p>`;
    content.querySelectorAll('[data-expedition]').forEach(b => b.addEventListener('click', () => { if (result(game.startExpedition(b.dataset.expedition))) { speak('Je reviens avec de belles histoires !'); renderModal(); } }));
    content.querySelectorAll('[data-biome]').forEach(b => b.addEventListener('click', () => { if (!s().expedition) { s().biome = b.dataset.biome; render(); save(); renderModal(); showToast('Un nouvel horizon pour le refuge.'); } }));
    $('#finishExpedition')?.addEventListener('click', () => { if (result(game.finishExpedition())) { speak('Tu m’as manqué ! Regarde mes trouvailles.'); renderModal(); } });
  } else if (modalView === 'shop') {
    content.innerHTML = `<p class="modal-intro">Un refuge qui te ressemble, un compagnon aux petits soins. Tes décorations apparaissent directement dans le monde.</p><div class="modal-grid shop-grid">${SHOP.map(i => { const owned = state.inventory.includes(i.id), equipped = state.equipped.includes(i.id); return `<article class="shop-card"><div class="shop-art">${icon(i.icon)}</div><h3>${i.name}</h3><p>${i.description}</p><button class="primary-button" data-buy="${i.id}" ${!owned && state.coins < i.price ? 'disabled' : ''}>${owned ? icon(equipped ? 'check' : 'plant') + (equipped ? 'Ranger' : 'Installer') : icon('coin') + i.price + ' pièces'}</button></article>`; }).join('')}</div>`;
    content.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { if (result(game.buy(b.dataset.buy), 'cuddle')) renderModal(); }));
  } else if (modalView === 'collection') {
    const traitNames = { gourmand: 'Gourmand des égouts · repas +25 %, faim plus rapide', showman: 'Âme de fête · XP de jeu et câlins +20 %', stoic: 'Sage du siphon · énergie préservée plus longtemps' };
    content.innerHTML = `<p class="modal-intro">Chaque soin le fait grandir. Ses habitudes dessinent sa personnalité et, au niveau 6, sa voie d’évolution.</p><div class="collection-grid">${EVOLUTIONS.map(e => `<article class="evolution-card ${state.level < e.level ? 'locked' : ''}"><div class="evolution-shape" style="--evo-color:${e.color}"></div><h3>${e.name}</h3><p>${e.title}</p><span class="evo-tag">${state.level >= e.level ? icon('check') + ' Découvert' : icon('lock') + ' Niveau ' + e.level}</span></article>`).join('')}</div><div class="path-card"><strong>${state.path ? { chaos: 'Voie du joyeux chaos', saint: 'Voie de Saint-Siphon', balanced: 'Voie de l’équilibre' }[state.path] : 'Une personnalité en devenir'}</strong><br>${state.path ? 'Une voie née de vos habitudes au moment du niveau 6. Elle raconte votre histoire.' : 'La propreté et la rigueur, le bonheur et la gourmandise, ou un peu de tout : à vous d’écrire la suite.'}</div><h3 class="section-title">Ses petits traits</h3><div class="souvenir-list">${state.traits.length ? state.traits.map(t => `<span class="souvenir">${icon('sparkles')} ${traitNames[t]}</span>`).join('') : '<p class="modal-intro">Très gourmand, très joyeux ou très discipliné ? Ses traits apparaîtront en prenant soin de lui.</p>'}</div><h3 class="section-title">Souvenirs de voyage · ${state.souvenirs.length}/3</h3><div class="souvenir-list">${state.souvenirs.length ? state.souvenirs.map(t => `<span class="souvenir">${icon('gem')} ${escape(t)}</span>`).join('') : '<p class="modal-intro">Chaque première exploration rapporte un souvenir. Le premier t’attend au jardin.</p>'}</div>`;
  } else if (modalView === 'journal') {
    content.innerHTML = `<p class="modal-intro">${state.totalActions} attentions, ${state.souvenirs.length} souvenirs, ${state.gamesPlayed} parties. Et une belle histoire qui continue.</p><ul class="journal-list">${state.log.map(l => `<li><span class="journal-icon">${icon(l.type)}</span><div><p>${escape(l.text)}</p><small>${new Date(l.time).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div></li>`).join('')}</ul>`;
  } else if (modalView === 'games') {
    content.innerHTML = `<p class="modal-intro">Deux façons de s’amuser dans le refuge. Les scores rapportent des pièces et de l’expérience. Aucune mise, juste du plaisir.</p><div class="game-cards"><article class="game-card">${icon('sparkles')}<h3>Chasse aux lucioles</h3><p>Des points de lumière se promènent dans le décor. Touche-en le plus possible en 20 secondes.</p><div class="record">${icon('trophy')} Record : ${state.records.flies} lucioles</div><button class="primary-button" data-game="flies" ${!world || state.expedition ? 'disabled' : ''}>Jouer dans le refuge</button></article><article class="game-card">${icon('mushroom')}<h3>Mémoire des champignons</h3><p>Observe les couleurs, puis reproduis la séquence. Chaque réussite ajoute une note. Souris, tactile ou touches 1 à 4.</p><div class="record">${icon('trophy')} Record : ${state.records.memory} séquences</div><button class="primary-button" data-game="memory" ${state.expedition ? 'disabled' : ''}>Écouter les champignons</button></article></div>${state.expedition ? '<p class="inline-note">Ton compagnon revient bientôt. Les mini-jeux l’attendent à son retour.</p>' : ''}`;
    content.querySelectorAll('[data-game]').forEach(b => b.addEventListener('click', () => startMiniGame(b.dataset.game)));
  } else if (modalView === 'rename') {
    content.innerHTML = `<p class="modal-intro">Bouseau est son petit nom de naissance. Tu peux lui en choisir un autre, il le gardera en évoluant.</p><form class="rename-form"><label>Son petit nom<input name="petName" maxlength="24" placeholder="${evolution(state).name}" value="${escape(state.name)}" autocomplete="off" /></label><button class="primary-button" type="submit">Garder ce nom</button></form>`;
    content.querySelector('form').addEventListener('submit', e => { e.preventDefault(); state.name = new FormData(e.target).get('petName').trim().slice(0, 24); game.log(`Le compagnon s’appelle désormais ${state.name || evolution(state).name}.`, 'heart'); render(); save(); $('#modal').close(); speak('J’aime beaucoup ce petit nom.'); });
  } else if (modalView === 'settings') {
    content.innerHTML = `<div class="setting-row"><div><strong>La musique du refuge</strong><small>Une nappe douce, générée sur place. Son désactivé au départ.</small></div><button class="toggle" role="switch" aria-label="Ambiance sonore" aria-checked="${state.settings.sound}" data-setting="sound"></button></div><div class="setting-row"><div><strong>La nuit sous les pavés</strong><small>Des lumières chaudes et des champignons qui brillent.</small></div><button class="toggle" role="switch" aria-label="Ambiance nocturne" aria-checked="${state.settings.night}" data-setting="night"></button></div><div class="setting-row"><div><strong>Économiser la batterie</strong><small>30 images par seconde, résolution réduite et ombres simplifiées.</small></div><button class="toggle" role="switch" aria-label="Économiser la batterie" aria-checked="${state.settings.low}" data-setting="low"></button></div><h3 class="section-title">Ta partie t’appartient</h3><p class="modal-intro">La partie est enregistrée dans ce navigateur. Exporte-la pour la conserver ou la retrouver sur un autre appareil. Une ancienne partie v3 est reprise automatiquement si elle est disponible ici.</p><div class="setting-actions"><button class="secondary-button" id="exportSave">${icon('download')} Exporter la partie</button><button class="secondary-button" id="importSave">${icon('upload')} Importer une partie</button><input id="saveFile" type="file" accept=".json,application/json" hidden /></div><div class="setting-row"><div><strong>Un nouveau départ</strong><small>Efface cette partie. Pense à l’exporter avant.</small></div><button class="danger-button" id="resetGame">Recommencer</button></div><p class="inline-note">Cacamochi · Le refuge — Three.js / WebGL2. Les données restent sur ton appareil.</p>`;
    content.querySelectorAll('[data-setting]').forEach(b => b.addEventListener('click', async () => { const key = b.dataset.setting; if (key === 'sound') await toggleSound(); else { state.settings[key] = !state.settings[key]; render(); save(); } b.setAttribute('aria-checked', String(state.settings[key])); }));
    $('#exportSave').addEventListener('click', exportSave); $('#importSave').addEventListener('click', () => $('#saveFile').click()); $('#saveFile').addEventListener('change', importSave);
    $('#resetGame').addEventListener('click', () => { content.innerHTML = `<p class="modal-intro">Recommencer effacera la progression, les objets et les souvenirs de cette partie sur cet appareil.</p><div class="setting-actions"><button class="secondary-button" id="cancelReset">Garder ma partie</button><button class="danger-button" id="confirmReset">Effacer et recommencer</button></div>`; $('#cancelReset').addEventListener('click', renderModal); $('#confirmReset').addEventListener('click', () => { game = new Game(); stopSound(); render(); save(); $('#modal').close(); showToast('Un nouveau petit compagnon t’attend au refuge.'); }); });
  }
}
function exportSave() {
  const blob = new Blob([game.serialize()], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `cacamochi-partie-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); showToast('Ta partie a été exportée.');
}
async function importSave(e) {
  const file = e.target.files[0]; if (!file) return;
  try {
    if (file.size > 200000) throw new Error('Ce fichier est trop volumineux.');
    const data = JSON.parse(await file.text());
    if (![3, 4].includes(data.version) || !Number.isFinite(data.level) || !Number.isFinite(data.coins)) throw new Error('Ce fichier n’est pas une partie Cacamochi valide.');
    const imported = normalizeState(data);
    $('#modalContent').innerHTML = `<p class="modal-intro">Importer la partie de <strong>${escape(imported.name || evolution(imported).name)}</strong>, niveau ${imported.level}, avec ${imported.coins} pièces ? Elle remplacera la partie actuelle.</p><div class="setting-actions"><button class="secondary-button" id="cancelImport">Garder la partie actuelle</button><button class="primary-button" id="confirmImport">Importer cette partie</button></div>`;
    $('#cancelImport').addEventListener('click', renderModal); $('#confirmImport').addEventListener('click', () => { stopSound(); game = new Game(imported); s().settings.sound = false; render(); save(); $('#modal').close(); showToast('Bienvenue à la maison. Ta partie a été importée.'); });
  } catch (error) { showToast(error instanceof SyntaxError ? 'Ce fichier JSON ne peut pas être lu.' : error.message); }
}
// Audio starts exclusively after a gesture; no external media or autoplay.
function note(freq = 440, duration = .18) {
  if (!s().settings.sound || !audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain(); osc.type = 'sine'; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, audio.currentTime); gain.gain.linearRampToValueAtTime(.035, audio.currentTime + .02); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
  osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration + .02); osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}
function stopSound() { soundNodes.forEach(n => { try { n.stop(); n.disconnect(); } catch { /* Already stopped. */ } }); soundNodes = []; }
async function toggleSound() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume(); s().settings.sound = !s().settings.sound;
    if (s().settings.sound) {
      [130.81, 196, 261.63, 329.63].forEach((freq, i) => { const osc = audio.createOscillator(), gain = audio.createGain(); osc.frequency.value = freq; gain.gain.value = .009; osc.connect(gain); gain.connect(audio.destination); osc.start(); soundNodes.push(osc); osc.onended = () => gain.disconnect(); });
      note(523.25, .6);
    } else stopSound(); render(); save();
  } catch { s().settings.sound = false; showToast('Le son n’est pas disponible dans ce navigateur.'); render(); }
}

function startMiniGame(id) {
  if (s().expedition || currentGame) return;
  $('#modal').close(); $('.world-card').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
  currentGame = { id, score: 0, end: Date.now() + (id === 'flies' ? 20000 : 90000), sequence: [], input: 0, accepting: false };
  $('#gameOverlay').hidden = false;
  if (id === 'flies') { world?.startFlies(); speak('Attrape les petites lumières !', 2000); renderGameOverlay(); }
  else {
    const pads = document.createElement('div'); pads.className = 'memory-pads'; pads.setAttribute('aria-label', 'Couleurs de la mémoire');
    pads.innerHTML = ['#9caf72', '#86b7ad', '#bd9e81', '#a49bb4'].map((c, i) => `<button class="memory-pad" data-pad="${i}" style="--pad:${c}" aria-label="Champignon ${['vert', 'turquoise', 'abricot', 'mauve'][i]}, touche ${i + 1}" disabled>${icon('mushroom')}<span class="sr-only">${i + 1}</span></button>`).join('');
    $('.world-card').appendChild(pads); pads.querySelectorAll('button').forEach(b => b.addEventListener('click', () => memoryInput(+b.dataset.pad)));
    world?.showMemory(true); nextMemoryRound();
  }
}
function renderGameOverlay() {
  if (!currentGame) return;
  const g = currentGame;
  if (!$('#quitGame')) {
    $('#gameOverlay').innerHTML = '<span class="game-score"></span><span class="game-message" aria-live="polite"></span><strong class="game-time"></strong><button id="quitGame">Quitter</button>';
    $('#quitGame').addEventListener('click', () => endMiniGame(true));
  }
  $('#gameOverlay .game-score').textContent = g.score;
  const message = g.id === 'flies' ? 'Lucioles · touche les lumières' : g.accepting ? 'À toi de reproduire la séquence' : 'Observe la séquence…';
  if ($('#gameOverlay .game-message').textContent !== message) $('#gameOverlay .game-message').textContent = message;
  $('#gameOverlay .game-time').textContent = `${Math.max(0, Math.ceil((g.end - Date.now()) / 1000))} s`;
}
function lightPad(index, duration = 440) {
  const pad = $(`[data-pad="${index}"]`); pad?.classList.add('lit'); world?.flashMemory(index, true); note([329.63, 392, 440, 523.25][index], .3);
  later(() => { pad?.classList.remove('lit'); world?.flashMemory(index, false); }, duration);
}
function nextMemoryRound() {
  const g = currentGame; if (!g || g.id !== 'memory') return;
  g.accepting = false; g.input = 0;
  document.querySelectorAll('[data-pad]').forEach(b => b.disabled = true);
  if (!g.sequence.length) g.sequence.push(Math.floor(Math.random() * 4));
  g.sequence.push(Math.floor(Math.random() * 4)); renderGameOverlay();
  g.sequence.forEach((v, i) => later(() => { if (currentGame === g) lightPad(v); }, 800 + i * 730));
  later(() => { if (currentGame !== g) return; g.accepting = true; document.querySelectorAll('[data-pad]').forEach(b => b.disabled = false); renderGameOverlay(); }, 900 + g.sequence.length * 730);
}
function memoryInput(index) {
  const g = currentGame; if (!g || g.id !== 'memory' || !g.accepting || !Number.isInteger(index) || index < 0 || index > 3) return;
  lightPad(index, 200);
  if (g.sequence[g.input] !== index) { speak('Presque ! On fera mieux la prochaine fois.'); return endMiniGame(); }
  g.input++;
  if (g.input >= g.sequence.length) { g.score++; g.accepting = false; document.querySelectorAll('[data-pad]').forEach(b => b.disabled = true); if (g.score >= 8) endMiniGame(); else { renderGameOverlay(); later(() => { if (currentGame === g) nextMemoryRound(); }, 700); } }
}
function endMiniGame(quit = false) {
  if (!currentGame) return;
  const g = currentGame; currentGame = null;
  for (const id of timers) clearTimeout(id); timers.clear();
  document.querySelectorAll('.care-button.cooling').forEach(b => b.classList.remove('cooling'));
  world?.endFlies(); world?.showMemory(false); $('.memory-pads')?.remove(); $('#gameOverlay').hidden = true;
  if (!quit) { result(game.rewardGame(g.id, g.score), 'play'); speak(g.score ? 'On forme une sacrée équipe !' : 'L’essentiel, c’est de jouer ensemble.'); }
  else showToast('Partie quittée. Les récompenses arrivent en terminant une partie.');
}
function interact(id, object) {
  if (id.startsWith('activity:')) {
    const [, action, phase] = id.split(':');
    const actions = { feed: 'son repas', wash: 'sa toilette', nap: 'sa sieste', play: 'son ballon', train: 'son entraînement', cuddle: 'un câlin', wheel: 'la roue du canal', plant: 'la plante', crystal: 'les cristaux', boat: 'la barque', wander: 'une petite promenade' };
    $('.world-help').innerHTML = `${icon(action === 'idle' ? 'mouse' : 'heart')} ${action === 'idle' ? 'Fais tourner le monde. Clique pour interagir.' : `${escape(s().name || evolution(s()).name)} ${phase === 'walk' ? 'rejoint' : phase === 'return' ? 'revient de' : 'profite de'} ${actions[action] || 'son activité'}.`}`;
    if (phase === 'act' && ACTIONS.some(a => a.id === action)) speak(ACTIONS.find(a => a.id === action).speech, 2500);
    return;
  }
  if (id === 'contextlost') return showToast('L’affichage 3D a été interrompu. Recharge la page pour le retrouver. Ta partie reste sauvegardée.');
  if (id === 'fly' && currentGame?.id === 'flies') { currentGame.score++; note(500 + currentGame.score * 15, .12); renderGameOverlay(); return; }
  if (/^pad\d$/.test(id)) return memoryInput(+id.at(-1));
  if (currentGame) return;
  if (['wheel', 'plant', 'crystal', 'boat'].includes(id)) {
    if (s().expedition) return showToast('Ton compagnon revient bientôt.');
    world?.environmentInteract(id, object);
    speak({ wheel: 'Si je tourne ça… ça tourne là-bas !', plant: 'Un peu d’eau pour notre petite jungle.', crystal: 'Écoute, la grotte nous répond !', boat: 'Tout doux, petit bateau…' }[id]);
    return;
  }
  if (id === 'pet') care('cuddle');
  else if (['wash', 'nap', 'feed', 'play'].includes(id)) care(id);
  else if (id === 'mushroom') { speak('Ils connaissent une drôle de chanson…'); openView('games'); }
  else if (id === 'lantern') { s().settings.night = !s().settings.night; render(); save(); }
  else if (id === 'crate') { speak('Une vieille caisse pleine de nouvelles idées.'); openView('shop'); }
}

render();
// Defer the renderer so the interface paints before the first shader compiles.
requestAnimationFrame(() => {
  try { world = new World($('#world'), s(), interact); $('#worldLoading').hidden = true; render(); speak('Ça sent l’aventure par ici !', 6500); }
  catch (error) { console.error('Refuge 3D indisponible', error); $('#worldLoading').hidden = true; $('#world').innerHTML = `<div class="fallback-world"><h2>Le refuge a besoin de WebGL2.</h2><p>Active l’accélération graphique de ton navigateur puis recharge la page. Les soins, la progression et le jeu de mémoire restent disponibles.</p><button class="primary-button" id="retryWorld">Réessayer</button></div>`; $('#retryWorld').addEventListener('click', () => location.reload()); }
  if (game.migrated) showToast('Ton ancienne partie a trouvé son nouveau refuge !');
  else if (game.loadError) showToast('La sauvegarde n’a pas pu être lue. Une nouvelle partie a été ouverte.');
  save();
});
// Restore the preference, but wait for a click before creating audio.
if (s().settings.sound) s().settings.sound = false;
setInterval(() => {
  const before = s().dailyDate; game.advance();
  if (s().expedition && secondsLeft() === 0) {
    const r = game.finishExpedition(); result(r, 'play'); speak('De retour ! Regarde ce que j’ai trouvé.');
    if (modalView === 'explore') renderModal();
  }
  if (s().expedition) {
    $('#exploreHint').textContent = `En balade · retour dans ${secondsLeft()} s`;
    if ($('#expeditionCountdown')) $('#expeditionCountdown').textContent = `Retour dans ${secondsLeft()} secondes.`;
  }
  if (currentGame) { if (Date.now() >= currentGame.end) endMiniGame(); else renderGameOverlay(); }
  if (before !== s().dailyDate) { render(); if (modalView) renderModal(); }
}, 500);
setInterval(() => { render(); save(); }, 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (currentGame) endMiniGame(true); save(); audio?.suspend(); } else { game.advance(); render(); if (s().settings.sound) audio?.resume().catch(() => {}); } });
window.addEventListener('pagehide', save);
