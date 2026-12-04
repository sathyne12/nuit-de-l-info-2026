# Assets

La carte est le GLB fourni. Les palmiers réutilisent leurs géométries et matériaux. Le terrain porte des couleurs par sommet. Le fichier ne contient aucune image raster à recompresser. Conserver l’original lors de futures optimisations.

La tablette, les doigts gantés et les avant-bras sont des modèles 3D procéduraux de démonstration. La coque, le cadre, la dalle et le bouton de veille sont distincts. L’équipement est attaché à la caméra dans le groupe de rendu 2.

Pour remplacer la tablette, déposer un GLB dans `game/public/models/`, régler `tabletConfig.modelPath` et `screenMeshName`. Le repère local de la dalle doit avoir X vers la droite, Y vers le haut et +Z vers le joueur. Le chargeur mesure ses bornes et compense ses transformations parentes pour la caler entre les mains. Une dalle rectangulaire plane convient à la projection. Pour une autre prise en main, adapter les points de prise dans `ViewModel.ts`.

`EquipmentMount.attach` équipe une autre hiérarchie. Les sons actuels sont synthétisés après interaction utilisateur. `GameAudio` regroupe le volume global, les niveaux par catégorie et la sourdine, et accepte une position pour un son spatialisé.
