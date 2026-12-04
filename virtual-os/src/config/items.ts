import cartoucheGazImage from "@/assets/products/cartouche-gaz.jpg";
import dahlImage from "@/assets/products/dahl-lyophilise.jpg";
import lifestrawImage from "@/assets/products/lifestraw-go.jpg";
import pocketRocketImage from "@/assets/products/msr-pocketrocket-deluxe.jpg";
import tenteImage from "@/assets/products/tente-mt900.jpg";
import type { ItemDefinition } from "@/core/types";

/**
 * Catalogue des objets du jeu. Ajouter un objet = ajouter une entrée ici
 * (le jeu peut aussi en déclarer à la volée avec le message `inventory:define`).
 *
 * Les effets agissent sur les besoins vitaux : food, hydration, fatigue, temperature,
 * concentration, mental, hygiene, oxygen. Valeurs en points sur 100.
 */
/** Ce qui manque quand une action exige un lieu (`ItemAction.place`), affiché après « Il vous faut : ». */
export const PLACE_LABELS: Record<string, string> = {
  water: "un point d'eau à portée (approchez-vous de l'oasis)",
};

export const ITEM_CATALOG: ItemDefinition[] = [
  // ----- Objets de base -----
  {
    id: "eau",
    name: "Bouteille d'eau",
    description: "Bouteille d'eau potable de 1,5 L. Indispensable sous la chaleur.",
    icon: "GlassWater",
    category: "water",
    actions: [
      {
        id: "boire",
        label: "Boire",
        consumes: 1,
        effects: [{ needId: "hydration", amount: 30 }],
        message: "Vous buvez la bouteille d'eau.",
      },
    ],
  },
  {
    id: "ration",
    name: "Barre énergétique",
    description: "Ration compacte pour tenir entre deux repas.",
    icon: "Cookie",
    category: "food",
    actions: [
      {
        id: "manger",
        label: "Manger",
        consumes: 1,
        effects: [{ needId: "food", amount: 15 }],
        message: "Vous mangez une barre énergétique.",
      },
    ],
  },
  {
    id: "conserve",
    name: "Conserve de légumes",
    description: "Repas simple qui se mange froid.",
    icon: "Soup",
    category: "food",
    actions: [
      {
        id: "manger",
        label: "Manger",
        consumes: 1,
        effects: [
          { needId: "food", amount: 25 },
          { needId: "hydration", amount: 5 },
        ],
        message: "Vous mangez la conserve.",
      },
    ],
  },
  {
    id: "lingettes",
    name: "Lingettes nettoyantes",
    description: "Pour se laver sans gaspiller d'eau.",
    icon: "Sparkles",
    category: "hygiene",
    actions: [
      {
        id: "se-laver",
        label: "Se nettoyer",
        consumes: 1,
        effects: [{ needId: "hygiene", amount: 25 }],
        message: "Vous vous nettoyez avec une lingette.",
      },
    ],
  },
  {
    id: "trousse-secours",
    name: "Trousse de secours",
    description: "Pansements et désinfectant. Soigner une petite blessure rassure.",
    icon: "BriefcaseMedical",
    category: "care",
    actions: [
      {
        id: "soigner",
        label: "Se soigner",
        consumes: 1,
        effects: [{ needId: "mental", amount: 10 }],
        message: "Vous désinfectez et pansez la blessure.",
      },
    ],
  },
  {
    id: "couverture-survie",
    name: "Couverture de survie",
    description: "Aide à garder sa chaleur quand la nuit tombe sur le désert.",
    icon: "Layers",
    category: "gear",
    actions: [
      {
        id: "s-envelopper",
        label: "S'envelopper",
        effects: [{ needId: "temperature", amount: 15 }],
        message: "Vous vous enveloppez dans la couverture.",
      },
    ],
  },
  {
    id: "lampe-frontale",
    name: "Lampe frontale",
    description: "Garde les mains libres pour travailler de nuit.",
    icon: "Flashlight",
    category: "gear",
    maxStack: 5,
  },

  // ----- Équipement Decathlon (vendu dans l'application Decathlon) -----
  {
    id: "repas-dahl",
    name: "Repas lyophilisé Dahl",
    description: "Dahl au riz et lentilles, 170 g, 620 à 650 kcal. Se réhydrate avec de l'eau chaude.",
    icon: "CookingPot",
    image: dahlImage,
    category: "food",
    link: "https://www.decathlon.fr/p/repas-lyophilise-vegetarien-et-bio-dahl-au-riz-et-lentilles-maxi-pack-170-g/347127/m8803953",
    actions: [
      {
        id: "cuisiner",
        label: "Préparer et manger",
        consumes: 1,
        requires: ["rechaud", "cartouche-gaz"],
        uses: [{ itemId: "eau", quantity: 1 }],
        effects: [
          { needId: "food", amount: 45 },
          { needId: "mental", amount: 5 },
        ],
        message: "Vous réchauffez l'eau et mangez le dahl chaud.",
      },
    ],
  },
  {
    id: "rechaud",
    name: "Réchaud MSR PocketRocket Deluxe",
    description: "Brûleur à gaz de 83 g avec régulateur de pression. Sert à cuisiner les repas lyophilisés.",
    icon: "Flame",
    image: pocketRocketImage,
    category: "gear",
    maxStack: 1,
    link: "https://www.decathlon.fr/p/mp/msr-pocketrocket-deluxe-bruleur-a-gaz/dfe59af4-624f-4dec-84f4-04eff7af5db3/c251",
  },
  {
    id: "cartouche-gaz",
    name: "Cartouche de gaz",
    description: "Alimente le réchaud.",
    icon: "Cylinder",
    image: cartoucheGazImage,
    category: "gear",
    maxStack: 10,
  },
  {
    id: "gourde-filtrante",
    name: "Gourde filtrante LifeStraw GO",
    description: "Gourde de 0,65 L avec filtre intégré : on boit l'eau trouvée sur place à travers le filtre.",
    icon: "Droplets",
    image: lifestrawImage,
    category: "water",
    maxStack: 1,
    link: "https://www.decathlon.fr/p/gourde-filtrante-0-65l-lifestraw-go-bleue/356228/m8901084",
    actions: [
      {
        id: "filtrer",
        label: "Filtrer et boire",
        place: "water",
        effects: [{ needId: "hydration", amount: 20 }],
        message: "Vous remplissez la gourde dans l'oasis et buvez l'eau filtrée.",
      },
    ],
  },
  {
    id: "tente-mt900",
    name: "Tente de trekking MT900",
    description: "Tente dôme 2 places, légère et autoportante.",
    icon: "Tent",
    image: tenteImage,
    category: "gear",
    maxStack: 1,
    link: "https://www.decathlon.fr/p/tente-dome-de-trekking-2-places-legere-et-autoportante-mt900/301558/c149m8882674",
    actions: [
      {
        id: "dormir",
        label: "Dormir dans la tente",
        effects: [
          { needId: "fatigue", amount: 45 },
          { needId: "concentration", amount: 15 },
          { needId: "mental", amount: 8 },
        ],
        message: "Vous montez la tente et dormez quelques heures.",
      },
    ],
  },
  {
    id: "chaussettes-rs100",
    name: "Chaussettes RS 100 (lot de 3)",
    description: "Chaussettes renforcées au talon et à la pointe.",
    icon: "Footprints",
    category: "hygiene",
    actions: [
      {
        id: "changer",
        label: "Changer de chaussettes",
        consumes: 1,
        effects: [{ needId: "hygiene", amount: 10 }],
        message: "Vous enfilez une paire propre.",
      },
    ],
  },
  {
    id: "velo-gravel",
    name: "Vélo gravel Van Rysel",
    description: "Pour couvrir de longues distances sur piste compacte.",
    icon: "Bike",
    category: "gear",
    maxStack: 1,
  },
];

/** Contenu du sac au début de la partie. */
export const INVENTORY_INITIAL: Array<{ itemId: string; quantity: number }> = [
  { itemId: "eau", quantity: 3 },
  { itemId: "ration", quantity: 2 },
  { itemId: "lingettes", quantity: 2 },
  { itemId: "trousse-secours", quantity: 1 },
];

/** Quantité maximale d'un objet quand le catalogue n'en précise pas. */
export const DEFAULT_MAX_STACK = 99;
