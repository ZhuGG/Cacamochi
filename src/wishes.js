export const WISHES = {
  garden: {
    action: 'plant', prompt: 'Tu vois la fougère près du bord ? On lui donne un peu d’eau ?',
    sketch: 'La fougère du jardin',
    drawing: '<path d="M24 64Q55 48 68 13M37 54Q19 54 19 41Q31 40 37 52ZM44 47Q28 43 31 30Q42 32 44 45ZM52 37Q41 30 45 21Q54 24 52 37ZM59 29Q54 17 61 12Q66 18 59 29ZM41 50Q56 50 61 40Q48 38 41 50ZM50 39Q65 40 70 30Q57 28 50 39ZM60 26Q74 27 76 16Q65 16 60 26Z"/>',
  },
  canal: {
    action: 'wheel', prompt: 'Tu crois qu’on peut faire tourner la roue plus vite ? Il doit y avoir une commande sur le quai.',
    sketch: 'La roue des canaux',
    drawing: '<circle cx="49" cy="33" r="22"/><circle cx="49" cy="33" r="17"/><circle cx="49" cy="33" r="3"/><path d="M49 11v19m0 6v19M27 33h19m6 0h19M34 18l13 13m4 4 14 14m0-31L51 31m-4 4L34 49M43 40l-8 22m20-22 8 22M14 61q8-4 16 0t16 0t16 0t16 0"/>',
  },
  grotto: {
    action: 'crystal', prompt: 'J’ai entendu une note dans la roche. On effleure un cristal pour écouter ?',
    sketch: 'Les cristaux chantants',
    drawing: '<path d="m25 55-8-22 6-10 10 5 7 28-8 5Zm-2-32 2 14 7 24m-15-28 8 4 8-9m4 25-2-30 12-15 10 18-7 32-9 5Zm10-45-3 22-3 33m-6-40 9 7 13-4m-2 28 6-24 13-8 5 14-18 25-8 1Zm19-32-7 18-6 17m0-27 6 10 12-4M18 65q31-6 63-2"/>',
  },
};

export function sketchbook(sketches) {
  const cards = Object.entries(WISHES).map(([place, wish]) => {
    if (!sketches.includes(place)) return '<figure class="sketch missing"><figcaption>Croquis à découvrir</figcaption></figure>';
    return `<figure class="sketch"><svg viewBox="0 0 96 76" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${wish.drawing}</svg><figcaption>${wish.sketch}</figcaption></figure>`;
  });
  return `<section class="sketchbook"><h3 class="section-title">Carnet de croquis · ${sketches.length}/3</h3><div>${cards.join('')}</div></section>`;
}
