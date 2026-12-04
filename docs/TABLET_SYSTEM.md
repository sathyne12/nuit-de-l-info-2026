# Tablette et animation

`TabletController` conserve une progression continue entre 0 et 1 et une destination. Une commande inverse la destination en conservant la pose courante. Sur la montée, les mains entrent dans le champ, la tablette marque un palier puis la dalle rejoint les quatre bords du viewport. La descente parcourt la même trajectoire à la vitesse de fermeture.

| État | Présentation et saisie |
| --- | --- |
| CLOSED | OS masqué et inerte, exploration active |
| OPENING / CLOSING | Équipement 3D en mouvement, raccourci de tablette disponible |
| TABLET_3D | OS visible à la perspective de la dalle |
| ENTERING_FULLSCREEN / EXITING_FULLSCREEN | Rapprochement ou éloignement, saisie des applications suspendue |
| FULLSCREEN | Curseur libre, OS interactif, rendu 3D ralenti |

Le DOM reste attaché à son parent. `Presentation.ts` projette les quatre coins de la dalle avec les matrices Babylon et calcule une homographie CSS. À la fin du mouvement, l’hôte retrouve la transformation identité. Les dimensions logiques suivent le navigateur, ce qui évite de recalculer la disposition de chaque fenêtre à chaque image.

Pour modifier les durées, éditer `tabletConfig`. Pour une animation riggée, remplacer la pose dans `ViewModel.draw(t)` par un échantillonnage de l’animation GLB à la même progression. Garder la projection liée à la dalle animée et les événements d’état dans le contrôleur.
