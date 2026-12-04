# Développer et vérifier

Lancer `npm ci --prefix virtual-os` à la première installation puis `npm run dev`. En développement, ajouter `?debug` à l’adresse Vite. Le panneau affiche les FPS, le temps de rendu CPU, la position, les angles, la vitesse, le sol, les meshes, les draw calls, la cible du rayon, la saisie et les derniers événements du pont. Le paramètre DEBUG est inactif en production.

Le guide donne accès aux qualités Auto, Low, Medium, High et Ultra. Le mode Auto mesure des fenêtres de cinq secondes. Il réduit la charge si la cadence descend sous 38 FPS et exige quatre fenêtres rapides avant une remontée. Les performances dépendent du GPU et de la définition.

## Parcours de régression

1. Démarrer sur la route et rejoindre le palmier de la rive sud. L’observer avec E, puis marcher contre son tronc. Vérifier la notification et la collision.
2. Marcher en diagonale, courir, sauter, tenter un second saut en l’air et s’accroupir.
3. Presser T plusieurs fois pendant la montée et pendant le zoom. Vérifier la continuité de la trajectoire.
4. Ouvrir Paramètres, déplacer et redimensionner sa fenêtre. Taper dans un champ, ranger la tablette depuis la barre des tâches, puis la ressortir et vérifier le champ.
5. Modifier le format du navigateur, tester la pause, la perte de focus et la reprise. En DEBUG, téléporter le joueur hors carte pour vérifier son retour.
6. Lancer `npm run build`, `npm test` et `npm --prefix virtual-os run build` pour vérifier aussi la démo autonome.

La première version cible le clavier et la souris. Les mains sont provisoires. Les déplacements et interactions opèrent sur la carte statique. La qualité Auto et le rendu logiciel de test ne constituent pas une mesure de cadence sur un GPU de joueur.

Dans la tablette, ouvrir **Météo** pour régler l’heure et déclencher ou dissiper une tempête de sable. Une journée dure douze minutes de jeu. Le mode automatique alterne ciel clair et tempêtes selon le temps écoulé. La pause suspend l’horloge et la transition météo.

Au premier lancement, **Explorer l’oasis** joue le regard panoramique au point de départ, ouvre la tablette et présente l’application **Bienvenue** après l’animation de démarrage. La préférence système de réduction des animations saute le regard panoramique. Pour rejouer l’accueil, ouvrir le jeu dans un profil de navigateur neuf ou supprimer la clé locale `oasis:intro-complete`.
