# Contrat du pont

Le jeu utilise le `GameBridgeAdapter` de l’OS. La façade `host` envoie les événements au noyau et écoute les demandes des applications. Les types complets figurent dans `virtual-os/src/core/types/bridge.ts`.

| Message | Usage |
| --- | --- |
| `player:updated` | Instantané à 2 Hz en jeu, position XYZ, orientation en radians, vitesse, état au sol, temps de jeu, carte et objets disponibles |
| `world:changed` | Identité, URL et registre d’objets au chargement |
| `tablet:state` | État confirmé par le jeu, les deux phases de zoom correspondent à TABLET_3D côté OS |
| `custom` | `world:object_interacted` vers l’OS ou `game:pause` vers le jeu |
| `tablet:request` | Demande du bureau pour ouvrir ou ranger la tablette |
| `notification:hud` | Relais éphémère de la notification enregistrée par l’OS |

```ts
game.notifications.send({
  title: "Observation",
  message: "Le relevé est disponible sur la tablette.",
  type: "info",
});
```

`notificationConfig` sélectionne l’affichage HUD, le signal sonore et l’indicateur de tablette. L’historique appartient au centre de notifications existant. Les applications peuvent lire le fournisseur joueur même après l’événement initial. Voir les [interfaces du SDK](../virtual-os/docs/SDK.md) et le [contrat complet de l’OS](../virtual-os/docs/GAME_BRIDGE.md).

## Météo

L’application Météo lit `weather:updated`. Elle demande l’état à l’ouverture via `weather:request` et peut régler l’heure ou le mode via `weather:set`. La scène est la source de l’heure et de l’intensité de la tempête. Le jeu publie un état toutes les 500 ms et immédiatement après un réglage.
