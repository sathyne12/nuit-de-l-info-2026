# Charger et remplacer la carte

Le GLB livré dans `virtual-os/game/public/maps/desert.glb` est une copie de la source. Il contient 32 géométries glTF, 16 matériaux, des couleurs par sommet et 40 groupes de palmiers. Son terrain `ENV_terrain` s’étend de −200 à +200 sur X et Z. Le chargement emploie le repère droit glTF et conserve parents, instances et matériaux.

1. Déposer le nouveau GLB dans `game/public/maps/`.
2. Régler `worldConfig.mapPath` dans `game/config.ts`, ou définir `VITE_MAP_PATH=/maps/nouvelle.glb` au lancement ou à la compilation.
3. Fournir un nœud `Player_Spawn` ou `Spawn`. Sa position mondiale et son axe avant local −Z déterminent l’apparition. En son absence, régler `spawn` en mètres et le cap en radians.
4. Si la carte fournit des volumes `COL_*`, `COLLIDER_*` ou `COLLISION_*`, ceux-ci constituent le jeu complet des colliders, sol compris. Sinon, adapter les règles d’exclusion de la végétation et des objets de construction.
5. Contrôler le sol, le point de départ, la caméra d’accueil dans `player/View.ts` et les associations dans `world/Interactions.ts`.

Le GLB fourni contient des caméras de composition et aucun marqueur de joueur. Le départ est placé au début de `PATH_main` à X = −194,46 et Z = 146,76, face à l’oasis. Un rayon trouve l’altitude exacte. Le terrain visible reste entier. Ses triangles physiques sont regroupés en tuiles invisibles de 16 unités pour limiter les tests de proximité. Les limites de réapparition sont calculées sur la carte importée.
