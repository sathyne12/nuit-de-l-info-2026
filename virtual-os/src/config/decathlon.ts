import cartoucheGazImage from "@/assets/products/cartouche-gaz.jpg";
import dahlImage from "@/assets/products/dahl-lyophilise.jpg";
import lifestrawImage from "@/assets/products/lifestraw-go.jpg";
import pocketRocketImage from "@/assets/products/msr-pocketrocket-deluxe.jpg";
import tenteImage from "@/assets/products/tente-mt900.jpg";

/**
 * Catalogue de la boutique Decathlon (utilisé par l'application et par les recommandations automatiques).
 *
 * Chaque produit est lié à un objet de l'inventaire (`itemId`, voir src/config/items.ts) :
 * l'acheter ajoute cet objet au sac du joueur. Chaque fiche existe en deux versions,
 * choisies selon le profil du joueur (voir `Profile`) :
 * - `beginner` : pourquoi le produit est utile et comment s'en servir, en mots simples ;
 * - `expert` : caractéristiques techniques et points de vigilance.
 *
 * Prix : entiers en euros (le portefeuille ne gère pas les centimes). `estimatedPrice: true`
 * signale un prix de jeu à remplacer par celui de la fiche Decathlon.
 */

/** Besoin vital couvert (identifiants des besoins vitaux) ou déplacement. */
export type ProductNeed = "food" | "hydration" | "fatigue" | "temperature" | "hygiene" | "mental" | "concentration" | "oxygen" | "travel";

/** Profil du joueur : il change le contenu des fiches et la façon de recommander (voir src/hooks/recommendations). */
export type Profile = "beginner" | "expert";

export interface Product {
  id: string;
  /** Objet ajouté à l'inventaire à l'achat. */
  itemId: string;
  name: string;
  brand?: string;
  need: ProductNeed;
  price: number;
  oldPrice?: number;
  estimatedPrice?: boolean;
  /** Photo du produit ; à défaut, l'icône de l'objet est affichée. */
  image?: string;
  link?: string;
  /** Tailles proposées (le choix est mémorisé dans le panier). */
  sizes?: string[];
  beginner: { why: string; tips: string[] };
  expert: { specs: Array<{ label: string; value: string }>; notes: string[] };
  limits?: string[];
}

export const PRODUCT_NEED_LABEL: Record<ProductNeed, string> = {
  food: "Nourriture",
  hydration: "Hydratation",
  fatigue: "Fatigue",
  temperature: "Température corporelle",
  hygiene: "Hygiène",
  mental: "Intégrité mentale",
  concentration: "Concentration",
  oxygen: "Oxygénation",
  travel: "Déplacements",
};

export const DECATHLON_PRODUCTS: Product[] = [
  {
    id: "dahl-lyophilise",
    itemId: "repas-dahl",
    name: "Repas lyophilisé végétarien et bio : Dahl au riz et lentilles, Maxi Pack 170 g",
    brand: "FORCLAZ",
    image: dahlImage,
    need: "food",
    price: 9,
    estimatedPrice: true,
    link: "https://www.decathlon.fr/p/repas-lyophilise-vegetarien-et-bio-dahl-au-riz-et-lentilles-maxi-pack-170-g/347127/m8803953",
    beginner: {
      why: "Un vrai repas chaud et complet pour récupérer après une journée de marche.",
      tips: [
        "Il se prépare avec de l'eau chaude : prenez aussi le réchaud et une cartouche de gaz.",
        "Riz et lentilles ensemble apportent les protéines utiles aux muscles : pas besoin de complément.",
        "Les épices aident à manger quand la chaleur coupe l'appétit.",
      ],
    },
    expert: {
      specs: [
        { label: "Poids", value: "170 g" },
        { label: "Énergie", value: "620 à 650 kcal" },
        { label: "Base", value: "Riz (céréale) et lentilles (légumineuse)" },
        { label: "Épices", value: "Curry, curcuma" },
      ],
      notes: [
        "Association céréale et légumineuse : tous les acides aminés essentiels, sans complément protéiné à porter.",
        "Curry et curcuma stimulent l'appétit, souvent réduit par la chaleur et la fatigue en fin de journée.",
      ],
    },
  },
  {
    id: "msr-pocketrocket-deluxe",
    itemId: "rechaud",
    name: "Brûleur à gaz MSR PocketRocket Deluxe",
    brand: "MSR",
    image: pocketRocketImage,
    need: "food",
    price: 79,
    estimatedPrice: true,
    link: "https://www.decathlon.fr/p/mp/msr-pocketrocket-deluxe-bruleur-a-gaz/dfe59af4-624f-4dec-84f4-04eff7af5db3/c251",
    beginner: {
      why: "Il fait chauffer l'eau des repas lyophilisés et tient dans la main.",
      tips: [
        "Il se visse sur une cartouche de gaz, vendue à part.",
        "La flamme reste forte même quand la cartouche est presque vide ou qu'il fait froid.",
      ],
    },
    expert: {
      specs: [
        { label: "Poids", value: "83 g" },
        { label: "Régulateur de pression", value: "Intégré" },
        { label: "Vent", value: "Résiste aux rafales modérées" },
      ],
      notes: [
        "Le régulateur maintient une flamme constante quand la cartouche se vide ou que la température chute.",
        "La tête protège la flamme des rafales modérées et répartit mieux la chaleur sous la casserole.",
      ],
    },
  },
  {
    id: "cartouche-gaz",
    itemId: "cartouche-gaz",
    name: "Cartouche de gaz butane/propane CV 470 Plus",
    brand: "Campingaz",
    image: cartoucheGazImage,
    need: "food",
    price: 6,
    estimatedPrice: true,
    beginner: {
      why: "Le carburant du réchaud : sans elle, pas de repas chaud.",
      tips: ["Prévoyez-en une d'avance pour les longues expéditions."],
    },
    expert: {
      specs: [{ label: "Usage", value: "Alimente le brûleur à gaz" }],
      notes: ["Vérifiez la compatibilité du filetage avec votre brûleur sur la fiche produit."],
    },
  },
  {
    id: "lifestraw-go",
    itemId: "gourde-filtrante",
    name: "Gourde filtrante 0,65 L LifeStraw GO, bleue",
    brand: "LifeStraw",
    image: lifestrawImage,
    need: "hydration",
    price: 45,
    estimatedPrice: true,
    link: "https://www.decathlon.fr/p/gourde-filtrante-0-65l-lifestraw-go-bleue/356228/m8901084",
    beginner: {
      why: "Elle filtre l'eau trouvée en chemin : vous portez moins d'eau et buvez quand même.",
      tips: ["On la remplit, on visse le bouchon et on boit : l'eau passe par le filtre."],
    },
    expert: {
      specs: [
        { label: "Contenance", value: "0,65 L" },
        { label: "Filtration", value: "Filtre intégré à la gourde" },
      ],
      notes: ["Réutilisable : elle remplace une partie des bouteilles d'eau à transporter."],
    },
    limits: ["Un filtre ne dessale pas l'eau de mer."],
  },
  {
    id: "tente-mt900",
    itemId: "tente-mt900",
    name: "Tente dôme de trekking 2 places, légère et autoportante, MT900",
    brand: "FORCLAZ",
    image: tenteImage,
    need: "fatigue",
    price: 249,
    estimatedPrice: true,
    link: "https://www.decathlon.fr/p/tente-dome-de-trekking-2-places-legere-et-autoportante-mt900/301558/c149m8882674",
    beginner: {
      why: "Un abri pour dormir vraiment et récupérer de la fatigue.",
      tips: ["Autoportante : elle tient debout toute seule, pratique sur un sol dur ou caillouteux."],
    },
    expert: {
      specs: [
        { label: "Capacité", value: "2 places" },
        { label: "Forme", value: "Dôme" },
        { label: "Structure", value: "Autoportante" },
        { label: "Usage", value: "Trekking, conçue légère" },
      ],
      notes: ["Le dôme autoportant se monte sans ancrage complet : utile là où les sardines tiennent mal."],
    },
  },
  {
    id: "chaussettes-rs100",
    itemId: "chaussettes-rs100",
    name: "Chaussettes de sport hautes RS 100, lot de 3",
    brand: "ARTENGO",
    need: "hygiene",
    price: 3,
    oldPrice: 5,
    image: "https://contents.mediadecathlon.com/p1789916/k$72113458523d23bcc008f6c2f662d1d0/picture.jpg",
    sizes: ["35/38", "39/42", "43/46"],
    beginner: {
      why: "Des paires propres de rechange limitent les frottements et les ampoules.",
      tips: ["Changez de paire dès qu'elle est humide.", "Secouez vos chaussures pour enlever le sable avant de repartir."],
    },
    expert: {
      specs: [
        { label: "Composition", value: "Majorité coton" },
        { label: "Renforts", value: "Talon, pointe et plante" },
        { label: "Conditionnement", value: "3 paires" },
        { label: "Usage d'origine", value: "Tennis, débutant" },
      ],
      notes: ["Renforts bouclettes contre les frottements, élasthanne pour le maintien."],
    },
    limits: ["Aucune propriété anti-chaleur ni d'évacuation de la transpiration n'est annoncée."],
  },
  {
    id: "velo-gravel-apex",
    itemId: "velo-gravel",
    name: "Vélo gravel SRAM Apex 1x12v",
    brand: "VAN RYSEL",
    need: "travel",
    price: 1150,
    oldPrice: 1500,
    image: "https://contents.mediadecathlon.com/p2833332/k$59cd136a58efffe050be170c2b7f0cf5/picture.jpg",
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    beginner: {
      why: "Pour couvrir de longues distances sur les pistes compactes autour du camp.",
      tips: ["Emportez de l'eau, de quoi vous orienter, un éclairage et un kit de réparation.", "Vérifiez les pneus et les freins avant chaque sortie."],
    },
    expert: {
      specs: [
        { label: "Transmission", value: "SRAM Apex mécanique 1x12" },
        { label: "Freinage", value: "Disques hydrauliques 160 mm" },
        { label: "Pneus", value: "Hutchinson Touareg 45 mm" },
        { label: "Cadre / fourche", value: "Aluminium / carbone" },
        { label: "Poids", value: "10,88 kg en taille M" },
        { label: "Charge maximale", value: "110 kg, cycliste et chargement" },
      ],
      notes: ["Pneus de 45 mm adaptés aux pistes compactes, pas au sable meuble.", "Nettoyez-le après une sortie poussiéreuse, sans jet haute pression."],
    },
    limits: ["Pas conçu pour les dunes ni le sable profond.", "Charge totale limitée à 110 kg."],
  },
];

export const getDecathlonProduct = (id: string): Product | undefined => DECATHLON_PRODUCTS.find((product) => product.id === id);
