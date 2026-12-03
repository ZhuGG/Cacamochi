export const CONDITIONS = {
  nausea: {
    name: 'Mal au cœur', stat: 'hunger', loss: 18, care: 'nap',
    event: 'Un repas de trop… Il a vomi et perdu 18 points de satiété.',
    request: 'J’ai le ventre tout retourné. Je voudrais me reposer.',
  },
  tummy: {
    name: 'Ventre en vrac', stat: 'hygiene', loss: 15, care: 'wash',
    event: 'Un repas les pattes sales et voilà la courante ! Propreté −15.',
    request: 'Oups… Je crois que j’ai besoin d’un bain.',
  },
  blues: {
    name: 'Coup de blues', stat: 'fun', loss: 8, care: 'cuddle',
    event: 'Le moral est bas. Son bonheur perd 8 points.',
    request: 'Tu restes un peu avec moi ? Un câlin me ferait du bien.',
  },
};

// Evaluate on meaningful changes. The active episode and respite survive reloads.
export function newCondition(state, action, now) {
  if (state.condition || state.expedition || now < state.healthRestUntil) return null;
  if (action === 'feed' && state.hygiene <= 35) return 'tummy';
  if (action === 'feed' && state.hunger >= 92) return 'nausea';
  if (state.fun <= 32 && state.affection <= 35) return 'blues';
  return null;
}
