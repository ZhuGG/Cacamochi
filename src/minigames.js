export function catchFirefly(game, golden, now) {
  const chain = game.lastCatch !== null && now - game.lastCatch < 2000 ? game.chain + 1 : 1;
  const bonus = chain % 3 === 0 ? 2 : 0;
  const points = (golden ? 3 : 1) + bonus;
  const label = golden ? 'Dorée' : 'Luciole';
  return {
    score: game.score + points, lastCatch: now, chain,
    catchMessage: bonus ? `Série de ${chain} ! ${label} et bonus +${points}` : `${label} +${points} · série de ${chain}`,
  };
}
