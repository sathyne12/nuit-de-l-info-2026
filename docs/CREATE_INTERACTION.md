# Ajouter une interaction

Ajouter une entrée à `objects` dans `virtual-os/game/world/Interactions.ts`. Choisir un identifiant stable, un libellé, une portée en mètres et les propriétés publiques. La fonction `matches` reçoit le mesh importé. Utiliser aussi le nom du parent lorsque plusieurs instances partagent le même nom de mesh.

La démo associe uniquement le tronc `PALM_mesh_C` du groupe `VEG_palm_07`. À portée de 4,5 m, le réticule affiche « Observer le palmier ». L’action envoie une notification et publie son identifiant sur le pont. Un obstacle solide au premier plan empêche la sélection. Le rayon est rafraîchi dix fois par seconde pour le HUD, puis recalculé au moment de presser E.

Pour changer le comportement, modifier la fonction `run` de l’entrée. Le contrôleur du joueur ignore le registre et ses actions.
