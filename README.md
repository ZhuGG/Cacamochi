# Cacamochi · Le refuge

[Jouer sur GitHub Pages](https://zhugg.github.io/Cacamochi/). La racine de `main` fonctionne directement sur un serveur statique. Pour mettre à jour Three.js, synchroniser les modules et la licence de `vendor/three` avec la version du fichier de verrouillage.

Refonte du compagnon virtuel [Cacamochi de ZhuGG](https://github.com/ZhuGG/Cacamochi). Un diorama souterrain en Three.js / WebGL2, des soins qui font réagir le personnage, et une progression tranquille.

## Lancer le jeu

Node.js 22.12+ ou 24+.

```sh
npm install
npm run dev
```

Ouvrir http://127.0.0.1:5186/ — ou utiliser `Lancer-Cacamochi.cmd` sous Windows après installation de Node.js.

```sh
npm test
npm run build
npm run preview
```

Le dossier `dist/` contient le jeu compilé. Il peut être hébergé sur un serveur statique, y compris dans un sous-dossier. Servir via HTTP, pas en ouvrant directement le fichier HTML.

## Jouer

- **Refuge** : glisser pour tourner, molette ou pincement pour zoomer. Les boutons permettent de recentrer, prendre une photo PNG et agrandir la scène.
- **Objets interactifs** : le compagnon demande un câlin, le bol un repas, le bassin un bain, le lit du repos, le ballon une partie. Les caisses ouvrent la boutique, les champignons les jeux, la lanterne change l’ambiance.
- **Animations situées** : le personnage rejoint les objets, utilise le pont pour aller au bassin, mange au-dessus de la gamelle qui se vide, dort sur son lit, poursuit son ballon et soulève ses haltères. Il revient ensuite à sa place. Les attentions successives sont animées dans l’ordre ; les petites promenades et clignements rendent l’attente vivante. Les bulles de dialogue suivent le personnage.
- **Interactions des lieux** : cliquer sur la plante au premier plan du jardin pour qu’il l’arrose avec son arrosoir ; sur la commande du canal pour qu’il accélère la roue à eau ; sur la barque pour qu’il la fasse osciller depuis le bassin ; sur les cristaux de la grotte pour qu’il les approche et les fasse résonner. Ces interactions de découverte n’accordent pas de ressources supplémentaires.
- **Soins** : six attentions gratuites, délai de 2,4 secondes par soin. Quatre soins différents offrent le cadeau du jour, à récupérer dans les rituels. Trois missions se renouvellent chaque jour.
- **Progression** : XP, niveaux, six apparences avec accessoires 3D, trois traits passifs et trois voies de personnalité. Les évolutions arrivent aux niveaux 4, 7, 10, 14 et 18. Une voie est déterminée par les besoins au niveau 6.
- **Exploration** : trois lieux débloqués aux niveaux 1, 3 et 6, avec des balades de 30, 60 et 90 secondes. Le personnage est absent pendant sa balade. Au retour, récompenses et nouveau décor ; chaque première visite rapporte un souvenir et une étoile. Les décors déjà visités peuvent être réinstallés.
- **Trois environnements construits séparément** : jardin en briques avec végétation, bassin et pont en bois ; canaux avec aqueduc à trois arches, quais carrelés, roue à eau animée et barque flottante ; grotte avec falaises facettées, stalactites, champignons géants, bassins et cristaux lumineux. Les affaires personnelles suivent le compagnon.
- **Boutique** : consommables de soin et trois décorations réellement installées dans la scène. Les décorations possédées peuvent être rangées ou réinstallées gratuitement.
- **Carnet d’aventures** — trois chapitres relient les soins, les décorations, les croquis et la musique. Les découvertes déjà faites comptent. Trois envies quotidiennes se renouvellent à minuit, heure locale.
- **Chasse aux lucioles** : cliquer ou toucher les lumières 3D en 20 secondes. Une luciole verte vaut 1 point, une dorée 3. Chaque troisième prise d’une série ajoute 2 points si les prises sont espacées de moins de 2 secondes. Chaque point rapporte 4 pièces et 3 XP.
- **Mémoire des champignons** : observer, puis reproduire la séquence avec la souris, le tactile ou les touches 1–4. Le tempo accélère à chaque manche. Une réécoute et une seconde chance sont disponibles par partie. Chaque séquence rapporte 9 pièces et 7 XP, maximum 8 tours et 90 secondes.
- **Réglages** : valse originale après activation du son, jour/nuit, mode économie (30 fps, résolution et ombres réduites), export/import JSON et nouveau départ avec confirmation.

## Sauvegarde

Automatique dans le `localStorage` de l’origine du navigateur, sous `cacamochi.refuge.v4`. La partie de l’ancien jeu (`cacamochi.v3.save`) est importée si elle se trouve **sur la même origine et dans le même profil**. Le jeu ne peut pas lire le stockage d’un autre domaine ou port : utiliser un export/import ou transférer manuellement les données dans ce cas. L’ancienne clé reste intacte.

Les besoins diminuent doucement, avec un plancher de 15 pendant l’absence et une simulation limitée à huit heures. Aucun risque de perdre le personnage. Les jours et missions utilisent la date locale. Une exploration terminée hors ligne est récompensée au retour. Exporter sa partie avant de vider les données du navigateur.

## Technique

JavaScript en modules, Vite et Three.js. Géométries, matériaux, végétation, personnage, eau et lumières construits dans le code ; aucun modèle ou service de génération payant nécessaire. WebGL2 et accélération graphique recommandés. Si le rendu n’est pas disponible, les soins et le jeu de mémoire restent accessibles.

`src/game.js` contient les règles sans dépendance au navigateur, `src/world.js` le diorama et les animations, `src/environments.js` les environnements propres aux canaux et à la grotte, `src/main.js` l’interface et les activités, `src/style.css` le système visuel. Les anciens fichiers `assets/` et `img/` sont conservés comme références, sans être chargés par le nouveau jeu.

Les polices Nunito et DM Sans sont actuellement chargées depuis Google Fonts ; des polices système prennent le relais hors connexion. Aucun compte, publicité, télémétrie ou paiement dans le jeu. Les pièces et étoiles sont exclusivement virtuelles.

## Essayer les trois décors sans attendre

Une partie de démonstration est fournie dans `demo/partie-demo.json` : niveau 7, trois lieux accessibles et décorations installées. Dans Réglages, exporter d’abord sa partie si nécessaire, puis importer ce fichier. Dans Explorer, utiliser « Installer ce décor » sous chaque destination. Le personnage peut ensuite interagir avec les objets de ce lieu.

Les parcours navigateur de la première version ont été exécutés localement. Après les ajouts d’animations et de décors, les contrôles de code et les tests de déplacement sont automatiques ; la dernière vérification visuelle est laissée à l’utilisateur à sa demande.
