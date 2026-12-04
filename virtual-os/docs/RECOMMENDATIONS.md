# Recommandations automatiques

Un script surveille les besoins vitaux du joueur. Quand un besoin baisse, il propose **l'objet du sac à utiliser** ou **l'équipement Decathlon à acheter**, adapté au profil du joueur. Exemple : le joueur a soif, il a encore de l'eau dans son sac. Le script propose de la boire, puis la gourde filtrante pour ne plus en manquer.

| Fichier | Rôle |
| --- | --- |
| `src/hooks/recommendations/rules.ts` | règles par besoin, seuils par profil, délai entre deux notifications |
| `src/hooks/recommendations/engine.ts` | `recommend()` : fonction pure, testée (`engine.test.ts`) |
| `src/hooks/recommendations/watcher.ts` | le script : surveille les besoins et envoie les notifications |
| `src/hooks/recommendations/profile.ts` | profil partagé du joueur (`usePlayerProfile()`) |
| `src/config/decathlon.ts` | catalogue Decathlon (fiches débutant et expert) |

## Les règles

Une règle par besoin (`NEED_RULES`) :

```ts
hydration: {
  title: "Vous avez soif",
  use: [                                            // objets du sac, du meilleur au moins bon
    { itemId: "gourde-filtrante", actionId: "filtrer" },
    { itemId: "eau", actionId: "boire" },
  ],
  buy: "lifestraw-go",                              // produit Decathlon qui règle le besoin durablement
},
```

| Besoin | Dans le sac | À acheter |
| --- | --- | --- |
| Hydratation | gourde filtrante, eau | gourde filtrante LifeStraw GO |
| Nourriture | repas Dahl (avec réchaud), conserve, barre | repas Dahl (+ réchaud et cartouche pour un débutant) |
| Fatigue | tente | tente MT900 |
| Hygiène | lingettes, chaussettes | chaussettes RS 100 |
| Température | couverture de survie | aucun produit pour l'instant |
| Moral | trousse de secours | aucun produit pour l'instant |

Pour chaque besoin en alerte, du plus urgent au moins urgent :

1. **Utiliser** : un objet du sac répond au besoin et toutes ses conditions sont réunies (le réchaud pour le Dahl, par exemple). La proposition est « Boire », gratuite et immédiate.
2. **Acheter** : sauf si le joueur possède déjà une solution réutilisable (une gourde, une tente). Un produit déjà au maximum dans le sac n'est jamais proposé. Si le solde ne suffit pas, la proposition le signale.

## Le profil change la recommandation

Le profil (« Débutant » ou « Expert ») se choisit dans l'en-tête de Decathlon. Il est partagé par la boutique et le script.

| | Débutant | Expert |
| --- | --- | --- |
| Quand prévenir | dès la vigilance (`ALERT_STATUSES.beginner`) | seulement quand c'est préoccupant ou critique |
| Achat proposé | un **kit complet** : l'article et tout ce qu'il faut pour s'en servir, moins ce que le sac contient déjà | l'**article principal** seul, avec ses caractéristiques et ce qu'il nécessite |
| Texte | à quoi ça sert, en mots simples | chiffres : « hydratation 58 % → 78 % », poids, énergie… |

Dans le code (`engine.ts`) :

```ts
if (context.profile === "expert") {
  // Expert : l'article principal et ses caractéristiques ; il complète lui-même son matériel.
  products = [main];
} else {
  // Débutant : un kit complet prêt à l'emploi et une explication simple.
  products = [main, ...companionProducts(context, main)];
}
```

## Le script (notifications)

`startRecommendationWatcher(kernel)` démarre avec l'interface (`src/layouts/Shell.tsx`). À chaque variation des besoins :

- un besoin qui entre en alerte déclenche une notification (orange, rouge si critique) ;
- il n'y en a pas d'autre pour ce besoin tant qu'il ne s'aggrave pas, ou avant 5 minutes (`NOTIFY_COOLDOWN`) ;
- un besoin revenu à la normale est oublié : sa prochaine baisse sera signalée.

Boutons de la notification :

- **« Boire », « Manger »…** : utilise l'objet tout de suite. Les besoins vitaux remontent et le jeu reçoit `inventory:used`.
- **« Voir le kit (94 €) » ou « Voir en boutique »** : ouvre Decathlon sur le produit (`args: { productId }`).

Quand la tablette est rangée, la notification part dans le HUD du jeu (`notification:hud`), comme les autres.

## Dans les applications

```tsx
import { useRecommendations, usePlayerProfile } from "@/sdk";

const recommendations = useRecommendations(); // réactif : besoins, sac, solde, profil
const [profile, setProfile] = usePlayerProfile();
```

Decathlon les affiche en haut de l'accueil (« Pour vos besoins du moment »), avec un bouton « Ajouter le kit ».

## Tester en mode DEMO

Outils dev, onglet **Besoins vitaux** : baisser l'hydratation sous 80 %. La notification « Vous avez soif » arrive aussitôt. En profil Expert, il faut descendre sous 60 %.
