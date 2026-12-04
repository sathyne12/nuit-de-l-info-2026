# 🌙 Nuit de l'Info 2026

🔗 **Lien vers le site en ligne :** [https://serveur.tail9e8fb6.ts.net/](https://discord.com/channels/@me/1198264715504271371/1578256742100373555)

🔗 **Dépôt GitHub :** [github.com/sathyne12/nuit-de-l-info-2026](https://github.com/sathyne12/nuit-de-l-info-2026)

## 👥 Présentation de l'équipe

* **Nom de l'équipe :** `100% Vanilla`
* **Membres :**
  * **Sathyne Caux** (IUTLCO, BUT Informatique, 2e année)
  * **Mathis Sauvage** (EILCO, Cycle Préparatoire, 2e année)
  * **Yasser Taabouz** (EILCO, Cycle Préparatoire, 2e année)
  * **Benoît Vansnickt** (EILCO, Cycle Préparatoire, 2e année)

## ⚙️ Fonctionnement global du site

### 🎯 Concept et sujet national

Notre projet est un jeu d'exploration à la première personne dans une oasis désertique. Le joueur incarne un scientifique en conditions extrêmes, équipé d'une tablette de supervision.

La tablette est un système d'exploitation virtuel intégré au jeu. Elle sert à surveiller les besoins vitaux du scientifique, suivre les missions du camp, utiliser l'inventaire, consulter les données environnementales et recevoir des alertes ou recommandations adaptées à la situation.

### 🎮 Jeu et commandes

Le jeu se lance sur la carte désertique fournie. On se déplace avec **Z Q S D** (ou **W A S D**) et on regarde avec la souris. **Maj** fait courir, **Alt** marcher doucement, **Ctrl** s'accroupir et **Espace** sauter.

**E** sert à agir sur le décor : observer le palmier près de la rive sud, remplir la gourde filtrante à l'oasis, ouvrir une porte du labyrinthe ou sortir de la grotte. **T** ouvre la tablette et le bouton **Ranger la tablette** ramène au jeu. **Échap** met en pause ; le menu pause règle la qualité graphique, le champ de vision, la sensibilité de la souris, le volume et le balancement de la caméra.

### 🌍 Le monde du jeu

Une heure de jeu dure 30 secondes réelles, de l'aube à la nuit en passant par midi et le crépuscule. Des tempêtes de sable reviennent régulièrement : pendant une tempête, on voit moins loin et il fait moins chaud.

L'oasis est le seul point d'eau de la carte (23 m de rayon). Avec la gourde filtrante dans l'inventaire, on peut y boire de l'eau filtrée en s'approchant de la rive. Au fond du tunnel de la grotte, un fondu au noir emmène le joueur dans un labyrinthe souterrain.

### 🌀 Le labyrinthe de la grotte

Le labyrinthe fait 10 × 10 cases, sous un dôme de roche. Le chrono démarre quand on y entre et s'arrête quand on touche l'orbe bleu, tout au fond. Le HUD affiche le temps, les portes ouvertes sur 8 et le record, gardé dans le navigateur. Deux sorties ramènent devant la grotte : une à l'entrée, l'autre derrière l'orbe.

Chaque porte ouverte lance un flash, un son, une gerbe de particules et son propre effet. Les trois dernières mènent à des impasses.

| Porte | Effet |
| --- | --- |
| 01 | Pluie d'étincelles |
| 02 | Grondement : la caméra tremble et de la poussière tombe |
| 03 | Lueur de cristal : la grotte devient violette pendant 12 s |
| 04 | Plume : gravité réduite pendant 12 s |
| 05 | Vent du désert : vitesse augmentée pendant 10 s |
| 06 | Ténèbres : la lumière baisse pendant 6 s |
| 07 | Vertige : la caméra tangue pendant 5 s |
| 08 | Sablier : 10 s retirées du chrono |

Quand on atteint l'orbe, les effets s'arrêtent et la caméra redevient normale. Sous terre, le GPS de la tablette ne capte plus.

### 📱 Applications de la tablette

* **Besoins vitaux** suit huit besoins : nourriture, hydratation, fatigue, oxygénation, température corporelle, concentration, intégrité mentale et hygiène. Pour chacun, il montre la tendance et un niveau qui va de satisfaisant à critique.
* **Checklist quotidienne** range les missions du camp par catégorie (systèmes de survie, santé, panneaux solaires, robots, contrôle du camp, activités scientifiques, maintenance) et montre leur avancement.
* **Inventaire** permet de boire, manger, dormir et s'équiper. Quand une action est impossible, il dit ce qui manque, par exemple un point d'eau à portée pour la gourde filtrante.
* **Données environnementales** lit la carte du jeu : distance et direction de l'oasis, température de l'air et du sol, dangers comme la tempête, et une mini-carte.
* **GPS** affiche la carte vue du ciel avec la position et le cap du joueur. Dans la grotte, il passe en mode « Sans GPS ».
* **Météo** donne les prévisions des 12 prochaines heures et la part de chaque heure passée sous la tempête. Son menu triche force un ciel clair ou une tempête, déclenche la prochaine tempête ou change l'heure.
* **Portefeuille** montre le solde et l'historique, **Decathlon** vend l'équipement avec panier et paiement, et **Roulette** fait miser les euros du portefeuille sur une roulette européenne.
* **Paramètres** règle le thème (clair, sombre ou système), les animations, la date et l'heure, le bureau et les notifications.

### ✨ Petits détails

* L'écran d'accueil du jeu rappelle les touches et affiche le nom de l'équipe.
* Un point apparaît sur le bouton Tablette quand une notification arrive.
* Les recommandations proposent des objets selon les besoins vitaux et selon l'endroit où se trouve le joueur.
* Les préférences, le bureau, l'inventaire, le portefeuille et le record du labyrinthe restent enregistrés dans le navigateur.
* Si le système demande moins d'animations, le jeu et la tablette en tiennent compte.
* Avec `?debug` à la fin de l'adresse du jeu, un panneau de diagnostic affiche la position et permet de se téléporter ou d'envoyer des notifications de test.
* Une image Docker contient le jeu et la tablette et les sert sur le port 80 (voir [DEPLOIEMENT.md](DEPLOIEMENT.md)).

### 🛠️ Architecture et technologies utilisées

* **Jeu et application :** `React`, `TypeScript`, `Vite` et `Next.js` ;
* **Moteur 3D :** `Babylon.js` et `babylonjs-editor-tools` ;
* **OS virtuel :** application React indépendante dans `virtual-os/` ;
* **État et logique métier :** `Zustand`, services TypeScript et bus d'événements typé ;
* **Interface :** `Tailwind CSS`, CSS natif, `lucide-react` et `Motion` ;
* **Persistance locale :** `localStorage` ;
* **Communication jeu ↔ tablette :** contrat `GameBridge` avec événements typés ;
* **Collaboration :** `Git` et `GitHub`.

Le jeu se trouve dans `virtual-os/game/`, l'OS/tablette dans `virtual-os/src/` et la documentation technique dans `docs/` et `virtual-os/docs/`.

### 🚀 Installation et lancement en local

Avec Node 24 et npm, depuis la racine :

```bash
git clone https://github.com/YassiGame/nuit-de-info-2026.git
cd nuit-de-info-2026
npm ci --prefix virtual-os
npm run dev
```

Ouvrir l'adresse affichée par Vite, puis choisir **Explorer l'oasis**.

| Commande | Résultat |
| --- | --- |
| `npm run build` | Vérifie TypeScript et produit le site statique dans `virtual-os/dist-game/` |
| `npm start` | Sert la compilation locale |
| `npm test` | Exécute la suite Vitest |
| `npm --prefix virtual-os run dev` | Lance le banc de démonstration autonome de l'OS |
| `npm run editor:dev` | Ouvre le gabarit Next.js de Babylon.js Editor |

### 🗺️ Parcours utilisateur et fonctionnalités principales

1. L'utilisateur démarre sur la route qui descend vers l'oasis et explore la carte en vue subjective.
2. Il peut observer l'environnement et enregistrer une observation près de la rive sud.
3. Il appuie sur **T** pour ouvrir la tablette et accéder au bureau de l'OS virtuel.
4. Le widget **Besoins vitaux** affiche l'état du scientifique et les alertes actives.
5. La **Checklist quotidienne** permet de consulter les missions et leur progression.
6. L'**Inventaire**, le portefeuille, la boutique Decathlon et les données environnementales complètent l'assistance.
7. La **Météo** annonce la prochaine tempête de sable, et son menu triche permet de forcer le temps.
8. Avec la gourde filtrante, il peut boire à l'oasis ; au fond de la grotte, il affronte le labyrinthe chronométré.
9. Le mini-jeu **Pingu envahit la page !** est accessible depuis le menu Démarrer.

La progression repose sur l'exploration, les observations, les missions, la gestion des besoins vitaux, les ressources, les achats et le score du mini-jeu.

## 🏆 Défis relevés

### 🧩 Défi national

* **Intitulé :** *L'assistance numérique d'un explorateur en conditions extrêmes*
* **Année :** *2018*
* **Notre réalisation :** une expérience FPS accompagnée d'une tablette de supervision : alertes physiologiques, missions, inventaire, portefeuille, recommandations, données environnementales, GPS, prévisions météo et interactions avec le monde (oasis, grotte et labyrinthe).
* **Où le trouver :** dans **Desert Oasis** et dans la tablette accessible avec **T**.

### 🏃‍♂️ Défi Decathlon Digital

* **Intitulé :** *Description Produit Caméléon (Smart description)*
* **Notre réalisation :** une boutique qui adapte la présentation des produits au contexte et au profil du joueur, avec conseils, besoins couverts et recommandations.
* **Où le trouver :** application **Decathlon** dans le menu Démarrer.
* **Choix techniques :** catalogue TypeScript, profils `beginner`/`expert`, filtrage par besoin vital, fiches, panier et lecture audio via la Web Speech API.

### 💻 Défi CGI

* **Intitulé :** *All in sur l'expérience utilisateur*
* **Notre réalisation :** un OS virtuel complet avec bureau personnalisable, menu Démarrer, fenêtres, widgets, notifications, thèmes, accessibilité et adaptation aux écrans.
* **Où le trouver :** dans la tablette ouverte avec **T**.
* **Choix techniques :** gestionnaire de fenêtres maison, rendu responsive par conteneur, animations interruptibles et persistance des préférences.

### 📊 Défi Kernel Panic Systems

* **Intitulé :** *Le pingouin prend la page !*
* **Notre réalisation :** **Pingu envahit la page !**, un mini-jeu de plateforme où le joueur traverse une piste enneigée et collecte des pièces.
* **Où le trouver :** application **Pingu envahit la page !** dans le menu Démarrer.
* **Choix techniques :** React/CSS, SVG pixel-art, `requestAnimationFrame`, collisions, caméra horizontale, score et sauvegarde locale.

### 🔫 Défi Laser Game Evolution

* **Intitulé :** *Dédale emagresal of ze night*
* **Notre réalisation :** Un labyrinthe à taille humaine dans une grotte !
* **Où le trouver :** Le labyrinthe se trouve dans la grotte à côté de l'oasis lorsque la tablette est fermée.
* **Action et séquences cachées :** Pluie d'étincelles (trois gerbes de lumière dorée à la suite), Grondement (la caméra tremble pendant environ 2 secondes et de la poussière tombe du plafond), Lueur de cristal (le brouillard de la grotte devient violet et pulse pendant 12 secondes), Plume (gravité réduite et saut plus haut pendant 12 secondes), Vent du désert (plus de vitesse en marchant et en courant, champ de vision élargi pendant 10 secondes), Ténèbres (les lumières baissent fortement et le brouillard s'épaissit pendant 6 secondes), Vertige (la caméra tangue de gauche à droite pendant 5 secondes), Sablier (10 secondes retirées au chronomètre, si la course est lancée).

### 🎓 Défi CESI Arras

* **Intitulé :** *Faire revenir une mascotte d'antan*
* **Notre réalisation :** la mascotte dédiée n'est pas implémentée dans la version actuelle.

## 📚 Documentation technique

[Architecture](docs/GAME_ARCHITECTURE.md) · [Carte](docs/MAP_LOADING.md) · [Déplacements](docs/FPS_CONTROLLER.md) · [Tablette](docs/TABLET_SYSTEM.md) · [OS](docs/OS_INTEGRATION.md) · [GameBridge](docs/GAME_BRIDGE.md) · [Interactions](docs/CREATE_INTERACTION.md) · [Assets](docs/ASSET_GUIDELINES.md) · [Développement](docs/GAME_DEVELOPMENT.md)

---

*Projet réalisé durant la Nuit de l'Info 2026.*