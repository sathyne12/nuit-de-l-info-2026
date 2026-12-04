import type { VitalNeedId, VitalNeedStatus } from "@/hooks/vitalNeeds/types";
import type { Profile } from "@/config/decathlon";

/**
 * Règles de recommandation, une par besoin vital.
 *
 * - `use` : objets du sac qui répondent au besoin, du meilleur au moins bon. Si le joueur en a un,
 *   on lui propose de s'en servir avant de lui proposer d'acheter.
 * - `buy` : produit Decathlon qui règle le besoin durablement.
 *
 * Ajouter une règle : une entrée ici, avec des `itemId` de src/config/items.ts
 * et un `productId` de src/config/decathlon.ts.
 */
export interface NeedRule {
  /** Titre de la notification ("Vous avez soif"). */
  title: string;
  use: Array<{ itemId: string; actionId: string }>;
  buy?: string;
}

export const NEED_RULES: Partial<Record<VitalNeedId, NeedRule>> = {
  hydration: {
    title: "Vous avez soif",
    // La gourde filtrante d'abord : réutilisable, elle n'entame pas la réserve d'eau.
    use: [
      { itemId: "gourde-filtrante", actionId: "filtrer" },
      { itemId: "eau", actionId: "boire" },
    ],
    buy: "lifestraw-go",
  },
  food: {
    title: "Vous avez faim",
    use: [
      { itemId: "repas-dahl", actionId: "cuisiner" },
      { itemId: "conserve", actionId: "manger" },
      { itemId: "ration", actionId: "manger" },
    ],
    buy: "dahl-lyophilise",
  },
  fatigue: {
    title: "Vous êtes épuisé",
    use: [{ itemId: "tente-mt900", actionId: "dormir" }],
    buy: "tente-mt900",
  },
  hygiene: {
    title: "Votre hygiène se dégrade",
    use: [
      { itemId: "lingettes", actionId: "se-laver" },
      { itemId: "chaussettes-rs100", actionId: "changer" },
    ],
    buy: "chaussettes-rs100",
  },
  temperature: {
    title: "Votre confort thermique baisse",
    use: [{ itemId: "couverture-survie", actionId: "s-envelopper" }],
  },
  mental: {
    title: "Votre moral flanche",
    use: [{ itemId: "trousse-secours", actionId: "soigner" }],
  },
};

/**
 * Quand prévenir, selon le profil.
 * Un débutant est prévenu dès la vigilance, pour apprendre à anticiper.
 * Un expert ne l'est que lorsque le besoin devient préoccupant : il gère seul les baisses légères.
 */
export const ALERT_STATUSES: Record<Profile, VitalNeedStatus[]> = {
  beginner: ["watch", "concern", "critical"],
  expert: ["concern", "critical"],
};

/** Délai minimal entre deux notifications pour un même besoin, si son état ne s'aggrave pas (ms). */
export const NOTIFY_COOLDOWN = 5 * 60_000;
