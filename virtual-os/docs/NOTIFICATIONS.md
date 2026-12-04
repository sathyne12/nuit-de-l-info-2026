# Notifications

## Envoyer

Depuis un composant :

```ts
const os = useOS();
os.notifications.send("Message simple");
os.notifications.send({
  title: "Téléchargement terminé",
  message: "rapport.pdf est prêt",
  type: "success",          // info | success | warning | error
  duration: 5000,           // durée du toast (ms)
  persistent: false,        // true : le toast reste jusqu'à fermeture manuelle
  group: "telechargements", // regroupement dans le centre (défaut : la source)
  silent: false,            // pas de son pour cette notification
  actions: [
    { label: "Ouvrir", onClick: () => os.apps.open("fichiers") },
    { label: "Plus tard", onClick: () => {}, dismiss: false },
  ],
});
```

Depuis n'importe quel module, même hors React :

```ts
import { notify } from "@/sdk";
notify({ title: "Sauvegarde automatique", type: "info" });
```

Si aucun OS n'est encore démarré, `notify()` met les messages en file d'attente et les envoie au démarrage.

Depuis le jeu : `bridge.host.emit("notification", { title, message, type })`. Voir [GAME_BRIDGE.md](GAME_BRIDGE.md).

La source (`appId`, `"game"`, `"system"`) est renseignée automatiquement.

## Comportement

| Situation | Toast | Son | Historique | HUD du jeu |
| --- | --- | --- | --- | --- |
| Tablette visible (`FULLSCREEN`, `TABLET_3D`) | ✔ | ✔ | ✔ | |
| Tablette non visible (`CLOSED`, `OPENING`, `CLOSING`) | ✔ (non vu) | ✔ | ✔ | ✔ message `notification:hud` |
| Ne pas déranger | ✖ | ✖ | ✔ | ✔ si la tablette est rangée |
| `silent: true` | ✔ | ✖ | ✔ | ✔ |

- Le **centre de notifications** (cloche de la barre des tâches, `Alt+Shift+N`) regroupe l'historique par `group`. Il permet de tout marquer comme lu, d'effacer un groupe ou tout l'historique, et d'activer « Ne pas déranger ».
- Le compteur de **non lues** est affiché sur la cloche. L'ouverture du centre marque tout comme lu.
- L'historique est conservé entre deux sessions (100 éléments au maximum), **sans** les callbacks des actions : une fois rechargées, les notifications n'ont plus de boutons d'action.
- Les toasts sont animés à l'entrée et à la sortie et respectent le mouvement réduit. Au survol, le minuteur de fermeture est suspendu.

## Sons

Les sons sont synthétisés avec Web Audio (aucun fichier). Un son différent est joué par type, réglé dans `src/config/sounds.ts`. Volume et activation : **Paramètres → Notifications**. Le contexte audio est créé à la première lecture. Si le navigateur l'a suspendu (règles d'autoplay), il est relancé ; en l'absence d'interaction préalable, le premier son peut donc être muet.

## Relais HUD

Quand la tablette n'est pas visible, chaque notification est aussi envoyée au jeu :

```ts
bridge.host.on("notification:hud", ({ id, title, message, type }) => {
  hud.showToast(title, message);
});
```

Le banc de test DEMO simule ce HUD : passer la tablette en `CLOSED`, puis cliquer **Jeu → notification** (mode GAME simulé) ou envoyer une notification depuis les Outils dev.
