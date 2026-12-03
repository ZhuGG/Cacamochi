// Dedicated local QA browser only. Observes the same flashing pads the player sees.
async (page) => {
  const check = (v, message) => { if (!v) throw new Error(message); };
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.reload(); await page.locator('#world canvas').waitFor();
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click();
  await page.evaluate(() => {
    window.observedPads = [];
    window.padObserver = new MutationObserver(mutations => {
      for (const m of mutations) if (m.target.matches?.('.memory-pad.lit')) window.observedPads.push(Number(m.target.dataset.pad));
    });
    window.padObserver.observe(document.querySelector('.world-card'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.getByRole('button', { name: 'Écouter les champignons', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.memory-pad') && !document.querySelector('.memory-pad').disabled);
  const firstSequence = await page.evaluate(() => window.observedPads.slice(0, 2));
  check(firstSequence.length === 2, 'Deux notes affichées au premier tour');
  await page.screenshot({ path: 'output/playwright/memory.png' });
  for (const index of firstSequence) await page.locator(`[data-pad="${index}"]`).click();
  check(await page.locator('.game-score').innerText() === '1', 'Une séquence correcte rapporte un point');
  await page.waitForFunction(() => document.querySelector('.memory-pad') && !document.querySelector('.memory-pad').disabled);
  const nextFirst = await page.evaluate(() => window.observedPads.slice(-3)[0]);
  await page.locator(`[data-pad="${(nextFirst + 1) % 4}"]`).click();
  await page.waitForFunction(() => document.querySelector('.memory-pad') && !document.querySelector('.memory-pad').disabled);
  await page.locator(`[data-pad="${(nextFirst + 1) % 4}"]`).click();
  await page.locator('#gameOverlay').waitFor({ state: 'hidden' });
  check((await page.locator('#toast').innerText()).includes('+9 pièces'), 'Récompense du jeu mémoire');
  await page.evaluate(() => window.padObserver.disconnect());
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click();
  check((await page.locator('.game-card').nth(1).innerText()).includes('Record : 1'), 'Record mémoire conservé');
  await page.getByRole('button', { name: 'Jouer dans le refuge', exact: true }).click();
  const bounds = await page.locator('#world canvas').boundingBox();
  // Real pointer clicks through the play area verify 3D raycasting, not hidden game state.
  for (let wave = 0; wave < 2; wave++) for (let i = 0; i < 80; i++) {
    if (!(await page.locator('#gameOverlay').isVisible())) break;
    await page.mouse.click(bounds.x + bounds.width * (.3 + (i % 10) * .045), bounds.y + bounds.height * (.32 + Math.floor(i / 10) * .045));
  }
  await page.locator('#gameOverlay').waitFor({ state: 'hidden', timeout: 25000 });
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click();
  const flyText = await page.locator('.game-card').first().innerText();
  check(!flyText.includes('Record : 0'), 'Les lucioles 3D peuvent être attrapées au pointeur');
  await page.getByRole('button', { name: 'Écouter les champignons', exact: true }).click();
  await page.getByRole('button', { name: 'Quitter', exact: true }).click();
  check((await page.locator('#toast').innerText()).includes('Partie quittée'), 'Sortie anticipée du mini-jeu');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Réglages mobiles', exact: true }).click();
  const low = page.getByRole('switch', { name: 'Économiser la batterie', exact: true });
  await low.click(); check(await low.getAttribute('aria-checked') === 'true', 'Mode économie activé');
  await low.click();
  const sound = page.getByRole('switch', { name: 'Ambiance sonore', exact: true });
  await sound.click(); await page.waitForFunction(() => document.querySelector('[data-setting="sound"]').getAttribute('aria-checked') === 'true');
  await sound.click();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter la partie', exact: false }).click();
  const download = await downloadEvent; check(download.suggestedFilename().endsWith('.json'), 'Export JSON proposé');
  await download.saveAs('output/playwright/test-save.json');
  await page.locator('#saveFile').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{bad') });
  check((await page.locator('#toast').innerText()).includes('ne peut pas être lu'), 'Import JSON invalide expliqué');
  await page.getByRole('button', { name: 'Fermer', exact: true }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: 'output/playwright/mobile-final.png', fullPage: true });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Pas de débordement mobile après ajout des réglages');
  console.log('PASS: mémoire jouée, erreur et récompense ; lucioles capturées ; abandon ; réglages mobiles ; audio ; export et import invalide.');
}
