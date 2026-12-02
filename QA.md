# Vérifications de la refonte

## Règles du jeu

`npm test` : récompenses uniques des rituels et missions, économie des achats et décoration, explorations verrouillées et chronométrées, progression et besoins bornés, absence longue et changement de jour, import invalide, migration v3, records persistants.

## Parcours navigateur

- Refuge visible avec eau, compagnon, décor et aucun échec JavaScript / shader.
- Nourrir, laver, jouer, reposer, entraîner, câliner : effets sur les jauges et réactions 3D, récupération du cadeau après quatre soins différents.
- Rotation, recentrage, ambiance nocturne, agrandissement.
- Boutique : achat, apparition et rangement d’un objet.
- Exploration : départ, absence du compagnon, retour avec une seule récompense et nouveau souvenir.
- Mini-jeux : lancement, commandes, fin chronométrée, résultat, sortie anticipée ; mémoire : commandes verrouillées pendant l’observation.
- Renommage, journal, collection, réglages et export.
- Rechargement de la page : conserver le nom, les ressources et les objets.
- Mobile 390 × 844 et desktop 1440 × 1000 : texte lisible, aucun débordement horizontal, accès aux soins et dialogues.
- Cas limites : import JSON invalide, achat sans pièces et interruption d’un jeu au changement d’onglet.

Les vérifications effectuées et les éventuelles limites sont consignées en fin de tâche dans le compte rendu.

## Résultats — 2 décembre 2026

- `npm test` : 9 tests réussis, aucun échec.
- `npm run build` : compilation de production réussie.
- `tests/browser-check.js` exécuté dans un profil de test local Edge via Playwright CLI : soins, rituel, achat/rangement/réinstallation, renommage, nuit, agrandissement, journal, collection, persistance après rechargement, exploration complète et récompense, verrouillage des destinations, soins pendant l’absence, mobile 390 × 844 et boutique mobile vérifiés.
- `tests/activities-check.js` : séquence mémoire observée et correctement rejouée, erreur puis récompense de 9 pièces, record conservé ; lucioles réellement capturées par clics dans le canvas ; fin chronométrée et abandon ; audio, mode économie, réglages mobiles ; fichier JSON exporté et import invalide refusé.
- Captures inspectées : desktop, nuit, téléphone ; cadrage du décor et taille des textes corrigés. Pas de débordement horizontal constaté sur le viewport mobile.
- Tests des règles sans navigateur, vérification graphique sur Edge Windows. L’émulation d’un petit écran ne remplace pas un essai sur un téléphone physique. Les autres navigateurs et les GPU anciens n’ont pas été testés.

Les scripts de parcours utilisent une partie **de test jetable**. Pour les rejouer, ouvrir une nouvelle session Playwright CLI vide sur `http://127.0.0.1:5186/`, puis exécuter `browser-check.js` et `activities-check.js` dans cet ordre. Ils ne sont pas inclus dans `npm test` et ne doivent pas être exécutés sur une partie personnelle.

## Derniers ajouts — vérification visuelle confiée à l’utilisateur

Après la demande d’animations situées et de décors distincts, ajout des déplacements par étapes, soins animés sur les objets, file d’attente, promenades, arrosoir, haltères et gamelle qui se vide ; aqueduc et roue à eau ; grotte rocheuse et cristaux interactifs. Résultats : `npm test` — 12 tests réussis, dont trajet du bain par le pont avec retour, ordre des animations et vidage de la gamelle ; `npm run build` — compilation réussie.

L’utilisateur prend en charge les derniers tests visuels pour économiser les crédits : aucun nouveau contrôle navigateur n’a été exécuté sur ces ajouts. La partie `demo/partie-demo.json` permet de voir immédiatement les trois lieux via Réglages → Importer, puis Explorer → Installer ce décor. Vérifier les trajets vers les objets, le passage du pont, le retour au point de départ, et les interactions plante, commande de la roue, barque et cristaux.
