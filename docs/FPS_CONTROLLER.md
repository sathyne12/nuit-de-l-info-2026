# Contrôleur FPS

`input/Input.ts` associe des codes physiques aux actions et gère les contextes de saisie. Modifier les listes `bindings` pour personnaliser toutes les touches. Z/W et Q/A couvrent les dispositions françaises et anglaises. Maj permet de courir, Alt gauche de marcher lentement, Espace de sauter et Ctrl de s’accroupir.

`player/Player.ts` intègre la vitesse et la gravité à pas fixe de 1/90 s. Le corps utilise un ellipsoïde Babylon avec glissement sur les obstacles. Un rayon court mesure le sol et la pente sous les pieds. La tolérance de marche facilite le passage des petites irrégularités. Le saut exige un contact au sol et le joueur accroupi vérifie le plafond avant de se relever. Les paramètres physiques se trouvent dans `config.ts`.

`player/View.ts` applique les angles de souris, la hauteur des yeux, le champ de vision et le balancement. Le guide de terrain permet de désactiver le balancement et l’effet de course, et de régler la sensibilité. La caméra reçoit les déplacements de souris sous Pointer Lock. Si le navigateur refuse la capture, maintenir le bouton gauche sur la scène pour regarder autour de soi.
