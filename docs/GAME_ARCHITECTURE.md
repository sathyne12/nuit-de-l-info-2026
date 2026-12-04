# Architecture du jeu

Le client se trouve dans `virtual-os/game/`. Il partage Vite, React et la résolution de l’alias public du projet OS. Cette entrée évite d’embarquer deux copies de React. Le banc de démonstration, la bibliothèque OS et la scène du gabarit Babylon.js Editor ont chacun leur point d’entrée.

| Module | Responsabilité |
| --- | --- |
| `main.tsx`, `ui/` | Monte le canvas, l’hôte permanent de l’OS, le menu et le HUD |
| `Game.ts` | Possède le cycle de vie, orchestre les modules et applique les changements de contexte |
| `world/` | Importe le GLB, construit les collisions spatiales et enregistre les interactions |
| `player/`, `input/` | Simulent le volume du joueur et pilotent sa caméra |
| `tablet/` | Anime l’équipement, projette la dalle et publie les transitions |
| `systems/` | Applique les réglages graphiques et mixe les sons |
| `../src/` | OS existant, applications, noyau, services et adaptateur de pont |

Les positions 3D et les transformations CSS sont mises à jour hors de React. Le HUD reçoit uniquement les changements visibles. Au démontage, la session libère le moteur, la scène, l’audio et ses abonnements. Le budget 3D descend à environ cinq rendus par seconde lorsque l’OS couvre la scène.
