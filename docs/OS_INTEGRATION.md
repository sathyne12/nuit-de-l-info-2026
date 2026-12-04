# Intégrer Virtual OS

`game/main.tsx` monte un seul `<VirtualOS mode="game" bridge={bridge}/>` pour la session. Le moteur communique par le contrat de l’OS. Les applications, widgets et fenêtres restent dans leur arbre React lorsque la tablette change de mode. Le service de notifications continue à recevoir les événements quand la dalle est masquée.

Le prototype emploie une projection CSS du même hôte du premier au dernier plan. Elle permet de conserver le parent des iframes et de tester la géométrie finale sur un écran large ou vertical. HtmlMesh fournit aussi un rendu HTML dans la scène et gère son conteneur et la capture du pointeur. Ici, le jeu pilote ces deux aspects pendant le passage au plein écran. [Documentation Babylon.js de HtmlMesh](https://doc.babylonjs.com/addons/htmlMesh/).

Le conteneur est inerte jusqu’au plein écran. Les champs du bureau reçoivent les caractères de déplacement et le caractère T. Le bouton de la barre des tâches peut toujours ranger la tablette après avoir utilisé une iframe. Les pages intégrées restent soumises aux règles d’intégration de leurs éditeurs.

Le mode DEMO se lance avec `npm --prefix virtual-os run dev`. Il conserve son banc de test et ses pilotes simulés.
