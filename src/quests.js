// Each board offers three different activities that are available from level one.
const care = [
  { id: 'wash', name: 'Les pattes au propre', description: 'Prendre 2 bains', goal: 2, reward: 20 },
  { id: 'nap', name: 'À l’heure de la sieste', description: 'Faire une sieste', goal: 1, reward: 20 },
  { id: 'cuddle', name: 'Un peu de tendresse', description: 'Donner 2 câlins', goal: 2, reward: 25 },
];
const activities = [
  { id: 'flies', name: 'La ronde des lanternes', description: 'Marquer 6 points à la chasse aux lucioles', goal: 6, reward: 40 },
  { id: 'memory', name: 'L’oreille du mycologue', description: 'Rejouer 2 séquences correctes en tout', goal: 2, reward: 40 },
  { id: 'play', name: 'Le ballon du quartier', description: 'Jouer 2 fois au ballon', goal: 2, reward: 25 },
  { id: 'train', name: 'La relève du siphon', description: 'Faire 2 entraînements', goal: 2, reward: 30 },
];
const discoveries = [
  { id: 'explore', name: 'La tournée des refuges', description: 'Terminer 1 exploration', goal: 1, reward: 35 },
  { id: 'ritual', name: 'Tout un programme', description: 'Récupérer le cadeau des quatre soins', goal: 1, reward: 35 },
  { id: 'different', name: 'Un peu de chaque', description: 'Essayer 3 soins différents', goal: 3, reward: 30 },
];
const feed = { id: 'feed', name: 'Le bonheur est dans le bol', description: 'Servir 3 repas', goal: 3, reward: 25 };
export const LEGACY_BOARD = ['feed', 'wash', 'explore'];
export const QUESTS = Object.fromEntries([...care, ...activities, ...discoveries, feed].map(quest => [quest.id, quest]));

export function dailyBoard(now) {
  const date = new Date(now);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const pick = (pool, index) => pool[((index % pool.length) + pool.length) % pool.length].id;
  return [pick(care, day), pick(activities, day), pick(discoveries, day + Math.floor(day / 9))];
}

export const CHAPTERS = [
  {
    id: 'settle', title: 'Une clé sous le pot',
    story: 'Bouseau veut faire de ce jardin sa maison. Quelques soins, une trouvaille pour le refuge et il pourra enfin poser ses valises.',
    coins: 60, xp: 35, stars: 1,
    goals: [
      { label: 'Donner 5 soins', target: 5, count: s => s.totalActions },
      { label: 'Acquérir une décoration au marché', target: 1, count: s => s.inventory.length },
    ],
  },
  {
    id: 'postcard', title: 'La carte postale du canal',
    story: 'Le batelier collectionne les cartes postales. Il aimerait un dessin de sa roue à eau, avec un souvenir glissé dans l’enveloppe.',
    coins: 90, xp: 55, stars: 2,
    goals: [
      { label: 'Rapporter la perle des canaux de jade (niveau 3)', target: 1, count: s => Number(s.souvenirs.includes('Perle du siphon')) },
      { label: 'Dessiner la roue en actionnant sa commande', target: 1, count: s => Number(s.sketches.includes('canal')) },
    ],
  },
  {
    id: 'echo', title: 'Le concert sous la ville',
    story: 'Les cristaux répondent aux champignons. Bouseau veut noter leur chant avant que l’écho se perde dans les galeries.',
    coins: 140, xp: 80, stars: 3,
    goals: [
      { label: 'Découvrir le croquis des cristaux (grotte, niveau 6)', target: 1, count: s => Number(s.sketches.includes('grotto')) },
      { label: 'Réussir 2 séquences dans une partie de mémoire', target: 2, count: s => s.records.memory },
    ],
  },
];
export function chapterProgress(chapter, state) {
  return chapter.goals.map(goal => ({ label: goal.label, target: goal.target, value: Math.min(goal.target, goal.count(state)) }));
}
