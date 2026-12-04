import type { MissionDefinition } from "@/core/types";

/**
 * Configuration centralisée de toutes les missions du camp scientifique.
 *
 * Ce fichier ne contient QUE des définitions déclaratives (aucun statut d'exécution).
 * Ajouter un objet valide dans ce tableau l'intègre automatiquement dans le widget,
 * les catégories, la recherche, les filtres, la progression, les statistiques et l'historique.
 */
export const MISSIONS: readonly MissionDefinition[] = [
  // ---------------------------------------------------------------------------
  // D. SYSTÈMES DE SURVIE (Prioritaires)
  // ---------------------------------------------------------------------------
  {
    id: "survival-oxygen-air",
    title: "Production d'oxygène et qualité de l'air",
    description: "Contrôler le système de production/distribution d'O2 et vérifier l'atmosphère intérieure de la base.",
    category: "survival",
    priority: "critical",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Vérifier le fonctionnement nominal du générateur et du réseau de distribution d'oxygène.",
      "Contrôler la qualité de l'air dans les modules (O2, CO2, taux de particules fines, humidité).",
      "Inspecter la pression des réserves et bouteilles d'oxygène de secours.",
      "Vérifier les systèmes de filtration atmosphérique et détecter toute alarme ou fuite.",
    ],
    required: true,
    enabled: true,
    order: 1,
    conditions: "Mission vitale prioritaire — contrôle impératif dès le début de journée.",
    requiresDoubleValidation: true,
    doubleValidationPrompt: "Je confirme avoir vérifié la distribution O2, la qualité de l'air et les réserves de secours.",
    tags: ["oxygène", "air", "filtration", "survie"],
  },
  {
    id: "survival-water-recycling",
    title: "Réserves d'eau et recyclage",
    description: "Contrôler les réserves d'eau potable et les circuits de filtration et recyclage.",
    category: "survival",
    priority: "critical",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Vérifier le volume des réserves d'eau potable et des cuves de récupération.",
      "Contrôler l'état des systèmes de filtration, osmose et recyclage en circuit fermé.",
      "Inspecter le débit des pompes et l'absence de colmatage des cartouches.",
      "Effectuer une purge ou un remplacement de filtre si nécessaire et consigner les anomalies.",
    ],
    required: true,
    enabled: true,
    order: 2,
    conditions: "Priorité critique pour l'autonomie hydrique de la base.",
    requiresDoubleValidation: true,
    doubleValidationPrompt: "Je confirme l'intégrité du circuit d'eau et des réserves disponibles.",
    tags: ["eau", "filtration", "recyclage", "survie"],
  },
  {
    id: "survival-thermal-sealing",
    title: "Régulation thermique, étanchéité et sécurité",
    description: "Vérifier la régulation thermique, l'étanchéité de la base et les systèmes de sécurité.",
    category: "survival",
    priority: "critical",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Contrôler la régulation thermique des zones habitables et des locaux techniques.",
      "Vérifier l'étanchéité des sas, joints périphériques et clapets de pression différentielle.",
      "Tester les capteurs de sécurité (incendie, dépressurisation, verrouillage d'urgence).",
      "Signaler immédiatement toute déperdition thermique ou défaut d'étanchéité.",
    ],
    required: true,
    enabled: true,
    order: 3,
    conditions: "Requis avant toute variation thermique extérieure importante.",
    tags: ["thermique", "étanchéité", "sas", "sécurité"],
  },
  {
    id: "survival-consumables-reserves",
    title: "Réserves vitales et consommables de survie",
    description: "Contrôler les stocks de consommables critiques (cartouches CO2, filtres, rations, kits médicaux).",
    category: "survival",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 10,
    instructions: [
      "Contrôler les quantités restantes de cartouches filtrantes, absorbeurs CO2 et joints d'urgence.",
      "Vérifier les réserves alimentaires, compléments et kits de premiers secours.",
      "Effectuer les opérations de réassort des postes critiques si un seuil bas est atteint.",
    ],
    required: true,
    enabled: true,
    order: 4,
    tags: ["consommables", "réserves", "stocks", "survie"],
  },
  {
    id: "survival-storm-protocol",
    title: "Protocole d'alerte extérieure / tempête",
    description: "Sécuriser la base, les panneaux solaires et les unités mobiles lors d'une alerte extérieure.",
    category: "survival",
    priority: "critical",
    frequency: "conditional",
    conditionTrigger: "storm_alert",
    estimatedDuration: 15,
    instructions: [
      "Basculer les systèmes de survie et sas en mode confinement hermétique.",
      "Mettre les panneaux solaires orientables en position de sécurité anti-vent/poussière.",
      "Rappeler les robots mobiles dans la baie protégée et vérifier leur mise en veille.",
      "Confirmer l'autonomie énergétique sur batteries pendant l'épisode critique.",
    ],
    required: true,
    enabled: true,
    order: 5,
    conditions: "Déclenchée lors d'une alerte tempête (condition `storm_alert` ou événement monde).",
    requiresDoubleValidation: true,
    doubleValidationPrompt: "Je confirme le confinement complet du camp et la mise en sécurité des équipements extérieurs.",
    tags: ["urgence", "tempête", "confinement"],
  },

  // ---------------------------------------------------------------------------
  {
    id: "survival-systems-maintenance",
    title: "Vérification et maintenance des systèmes de survie",
    description: "Contrôler le bon fonctionnement des systèmes techniques de protection et d'assistance du camp.",
    category: "survival",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 20,
    instructions: [
      "Vérifier les alarmes, capteurs et tableaux de contrôle des systèmes de survie.",
      "Inspecter les installations techniques, les filtres et les dispositifs de sécurité.",
      "Effectuer la maintenance courante et signaler toute anomalie à traiter.",
    ],
    required: true,
    enabled: true,
    order: 6,
    tags: ["survie", "maintenance", "systèmes"],
  },

  // A. SANTÉ DU SCIENTIFIQUE
  // ---------------------------------------------------------------------------
  {
    id: "health-daily-checkup",
    title: "Bilan de santé quotidien",
    description: "Effectuer le bilan de santé complet du scientifique et contrôler les constantes vitales.",
    category: "health",
    priority: "critical",
    frequency: "daily",
    estimatedDuration: 10,
    instructions: [
      "Effectuer le bilan de santé quotidien au poste médical.",
      "Contrôler les constantes vitales générales (température corporelle, pression artérielle).",
      "Évaluer l'état général, la lucidité et le niveau de fatigue.",
      "Rechercher et consigner toute anomalie physique ou symptôme inhabituel.",
      "Enregistrer les résultats du bilan pour alimenter l'historique médical.",
    ],
    required: true,
    enabled: true,
    order: 10,
    conditions: "À réaliser chaque matin avant les opérations de maintenance lourde.",
    requiresDoubleValidation: true,
    doubleValidationPrompt: "Je certifie avoir consigné mes résultats de bilan dans le journal de santé.",
    isHealthCheck: true,
    tags: ["santé", "constantes", "bilan"],
  },
  {
    id: "health-oxygenation-cardio",
    title: "Contrôle oxygénation et fréquence cardiaque",
    description: "Vérifier le niveau d'oxygénation sanguine (SpO2) et la fréquence cardiaque au repos.",
    category: "health",
    priority: "critical",
    frequency: "daily",
    estimatedDuration: 8,
    instructions: [
      "Mesurer le niveau d'oxygénation sanguine (SpO2) après 3 minutes de repos.",
      "Contrôler la fréquence cardiaque (BPM) et vérifier l'absence d'arythmie.",
      "Saisir manuellement les observations dans la fiche de contrôle et comparer aux seuils habituels.",
      "Signaler immédiatement toute anomalie respiratoire ou cardiaque.",
    ],
    required: true,
    enabled: true,
    order: 11,
    isHealthCheck: true,
    tags: ["oxygénation", "spo2", "cardiaque", "santé"],
  },
  {
    id: "health-fatigue-recovery",
    title: "Suivi fatigue, hydratation et récupération",
    description: "Évaluer la fatigue accumulée, la qualité du repos et l'hydratation quotidienne.",
    category: "health",
    priority: "normal",
    frequency: "daily",
    estimatedDuration: 5,
    instructions: [
      "Évaluer la qualité du sommeil et le niveau de fatigue perçu.",
      "Vérifier l'apport hydrique et nutritionnel de la journée.",
      "Consigner toute baisse de vigilance nécessitant un aménagement des tâches.",
    ],
    required: false,
    enabled: true,
    order: 12,
    isHealthCheck: true,
    tags: ["fatigue", "hydratation", "sommeil"],
  },

  // ---------------------------------------------------------------------------
  // B. ENTRETIEN DES PANNEAUX SOLAIRES
  // ---------------------------------------------------------------------------
  {
    id: "energy-solar-production",
    title: "Inspection des panneaux solaires et production",
    description: "Vérifier l'état général des panneaux solaires et contrôler la suffisance de la production énergétique.",
    category: "energy",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Vérifier l'état général et l'orientation des champs de panneaux solaires.",
      "Contrôler la production énergétique instantanée et le bilan journalier.",
      "Vérifier que la production est suffisante pour alimenter l'ensemble des systèmes du camp.",
      "Détecter toute chute de rendement anormale ou cellule endommagée.",
    ],
    required: true,
    enabled: true,
    order: 20,
    tags: ["solaire", "énergie", "production"],
  },
  {
    id: "energy-solar-cleaning",
    title: "Contrôle propreté et nettoyage des panneaux",
    description: "Vérifier la propreté des surfaces photovoltaïques et procéder au nettoyage si nécessaire.",
    category: "energy",
    priority: "normal",
    frequency: "daily",
    estimatedDuration: 20,
    instructions: [
      "Inspecter l'encrassement (poussière, givre, dépôts) sur chaque rangée de panneaux.",
      "Isoler électriquement la section à nettoyer avant toute intervention.",
      "Effectuer le nettoyage adapté sans abrasif et contrôler la reprise de rendement.",
    ],
    required: false,
    enabled: true,
    order: 21,
    conditions: "Indispensable en cas de dépôt de poussière ou baisse de rendement > 10 %.",
    tags: ["nettoyage", "propreté", "panneaux"],
  },
  {
    id: "energy-wind-maintenance",
    title: "Entretien des éoliennes",
    description: "Inspecter les éoliennes, leurs pales, leurs générateurs et leur production énergétique.",
    category: "energy",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Inspecter l'état des pales, du mât et des fixations.",
      "Contrôler le générateur, les câbles et l'absence de vibrations anormales.",
      "Vérifier la production et signaler toute baisse de rendement.",
    ],
    required: true,
    enabled: true,
    order: 23,
    tags: ["éoliennes", "énergie", "maintenance"],
  },
  {
    id: "energy-electrical-connections",
    title: "Contrôle connexions électriques et batteries",
    description: "Inspecter les raccordements électriques, onduleurs et accumulateurs du réseau solaire.",
    category: "energy",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 12,
    instructions: [
      "Contrôler les connexions électriques, câbles, boîtiers de jonction et onduleurs.",
      "Vérifier l'absence de surchauffe, oxydation ou défaut d'isolement.",
      "Contrôler l'état de charge et la température du parc de batteries.",
      "Signaler toute anomalie électrique détectée.",
    ],
    required: true,
    enabled: true,
    order: 22,
    tags: ["électricité", "connexions", "batteries"],
  },

  // ---------------------------------------------------------------------------
  // C. ENTRETIEN DES ROBOTS
  // ---------------------------------------------------------------------------
  {
    id: "robots-fleet-status",
    title: "État général, batteries et disponibilité des robots",
    description: "Vérifier l'état opérationnel des robots du camp et contrôler leur niveau de batterie.",
    category: "robots",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 12,
    instructions: [
      "Vérifier l'état structurel et mécanique général de chaque unité robotique.",
      "Contrôler le niveau de batterie et le bon enclenchement sur les stations de charge.",
      "Vérifier la disponibilité opérationnelle de la flotte pour les missions du camp.",
      "Identifier les robots en défaut ou présentant des anomalies.",
    ],
    required: true,
    enabled: true,
    order: 30,
    tags: ["robots", "batterie", "disponibilité"],
  },
  {
    id: "robots-sensors-check",
    title: "Contrôle des capteurs et bon fonctionnement robotique",
    description: "Tester les capteurs de navigation/télémétrie et valider le fonctionnement nominal des robots.",
    category: "robots",
    priority: "normal",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Contrôler les capteurs optiques, proximité, lidar et télémétrie embarqués.",
      "Vérifier la réponse des actionneurs, moteurs et systèmes de préhension.",
      "Effectuer les opérations de maintenance légère (dépoussiérage, recalibrage).",
      "Enregistrer les interventions effectuées et signaler toute dérive.",
    ],
    required: true,
    enabled: true,
    order: 31,
    tags: ["capteurs", "robots", "maintenance"],
  },
  {
    id: "robots-weekly-overhaul",
    title: "Maintenance hebdomadaire approfondie des robots",
    description: "Révision mécanique complète, mise à jour micrologicielle et archivage des interventions.",
    category: "robots",
    priority: "normal",
    frequency: "weekly",
    weeklyDay: 1,
    estimatedDuration: 30,
    instructions: [
      "Inspecter l'usure des trains roulants, articulations et joints d'étanchéité.",
      "Analyser les journaux d'erreurs hebdomadaires de chaque robot.",
      "Effectuer la lubrification et enregistrer le rapport complet d'intervention.",
    ],
    required: false,
    enabled: true,
    order: 32,
    conditions: "Cycle hebdomadaire (ou après intervention en environnement poussiéreux).",
    tags: ["robots", "hebdomadaire", "révision"],
  },

  // ---------------------------------------------------------------------------
  // E. CONTRÔLE GÉNÉRAL DU CAMP
  // ---------------------------------------------------------------------------
  {
    id: "camp-general-inspection",
    title: "Inspection générale et validation opérationnelle du camp",
    description: "Effectuer l'inspection globale des installations et confirmer que le camp est opérationnel pour la journée.",
    category: "camp",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 20,
    instructions: [
      "Effectuer la ronde d'inspection générale des modules intérieurs et du périmètre extérieur.",
      "Vérifier l'état des infrastructures, ancrages, éclairages et accès.",
      "Identifier les anomalies éventuelles et consigner tout incident observé.",
      "Valider que le camp est pleinement opérationnel pour la journée.",
    ],
    required: true,
    enabled: true,
    order: 40,
    requiresDoubleValidation: true,
    doubleValidationPrompt: "Je confirme que toutes les zones du camp ont été inspectées et sont opérationnelles.",
    tags: ["inspection", "camp", "infrastructures"],
  },
  {
    id: "camp-it-systems",
    title: "Contrôle des systèmes informatiques et communications",
    description: "Vérifier les terminaux, serveurs de supervision, sauvegardes et liaisons de communication.",
    category: "camp",
    priority: "high",
    frequency: "daily",
    estimatedDuration: 10,
    instructions: [
      "Vérifier l'état des systèmes informatiques centraux et de la tablette de supervision.",
      "Contrôler l'intégrité des sauvegardes locales et journaux système.",
      "Tester les communications radio/télémétrie et signaler toute latence ou coupure.",
    ],
    required: true,
    enabled: true,
    order: 41,
    tags: ["informatique", "réseau", "sauvegardes"],
  },
  {
    id: "camp-stocks-resources",
    title: "Contrôle des stocks, outillage et ressources",
    description: "Vérifier la disponibilité des stocks techniques, pièces de rechange et ressources du camp.",
    category: "camp",
    priority: "normal",
    frequency: "daily",
    estimatedDuration: 12,
    instructions: [
      "Contrôler les niveaux de stocks matériels, pièces détachées et outillage.",
      "Vérifier le rangement et l'état des équipements d'intervention d'urgence.",
      "Consigner les consommations et signaler tout besoin de réapprovisionnement.",
    ],
    required: false,
    enabled: true,
    order: 42,
    tags: ["stocks", "ressources", "inventaire"],
  },

  // ---------------------------------------------------------------------------
  // F. ACTIVITÉS SCIENTIFIQUES & MAINTENANCE GÉNÉRALE
  // ---------------------------------------------------------------------------
  {
    id: "science-equipment-calibration",
    title: "Contrôle des équipements et relevés scientifiques",
    description: "Vérifier l'état des équipements scientifiques, leur étalonnage et l'archivage des mesures.",
    category: "science",
    priority: "normal",
    frequency: "daily",
    estimatedDuration: 15,
    instructions: [
      "Contrôler la mise sous tension et la stabilité des instruments de laboratoire.",
      "Vérifier l'étalonnage des sondes et enceintes d'échantillons biologiques/géologiques.",
      "Archiver les séries de mesures et signaler toute dérive d'instrumentation.",
    ],
    required: true,
    enabled: true,
    order: 50,
    tags: ["science", "laboratoire", "équipements"],
  },
  {
    id: "maintenance-monthly-audit",
    title: "Audit mensuel des infrastructures critiques",
    description: "Test complet de bascule énergétique, inspection structurelle et revue mensuelle de sécurité.",
    category: "maintenance",
    priority: "high",
    frequency: "monthly",
    monthlyDay: 1,
    estimatedDuration: 45,
    instructions: [
      "Exécuter un test complet de bascule sur alimentation électrique de secours.",
      "Inspecter l'usure des vannes principales, conduits de survie et fixations externes.",
      "Compiler et archiver le bilan mensuel de conformité technique du camp.",
    ],
    required: false,
    enabled: true,
    order: 60,
    conditions: "Exécution mensuelle programmée (cycle de 30 jours).",
    tags: ["audit", "mensuel", "maintenance"],
  },
  {
    id: "maintenance-camp-commissioning",
    title: "Prise de poste et vérification initiale du terminal",
    description: "Vérification ponctuelle d'ouverture de session opérationnelle sur le terminal de supervision.",
    category: "maintenance",
    priority: "low",
    frequency: "once",
    estimatedDuration: 5,
    instructions: [
      "Vérifier la lisibilité des catégories, priorités et procédures dans le Cahier des missions.",
      "Contrôler l'activation des alertes et notifications système sur la tablette.",
      "Valider la prise en main du poste de supervision.",
    ],
    required: false,
    enabled: true,
    order: 61,
    conditions: "Mission ponctuelle exécutée une seule fois lors de l'initialisation.",
    tags: ["initialisation", "ponctuelle"],
  },
];

/** Retourne les définitions normalisées, dédoublonnées et triées par ordre d'affichage. */
export function getNormalizedMissions(definitions: readonly MissionDefinition[] = MISSIONS): MissionDefinition[] {
  const seenIds = new Set<string>();
  const normalized: MissionDefinition[] = [];

  for (const raw of definitions) {
    if (!raw || typeof raw.id !== "string" || !raw.id.trim()) {
      console.warn("[Missions] Définition ignorée : identifiant manquant ou invalide.");
      continue;
    }
    if (seenIds.has(raw.id)) {
      console.warn(`[Missions] Identifiant dupliqué détecté et ignoré : "${raw.id}".`);
      continue;
    }
    seenIds.add(raw.id);

    normalized.push({
      id: raw.id.trim(),
      title: raw.title?.trim() || raw.id,
      description: raw.description?.trim() || "Aucune description fournie.",
      category: raw.category || "maintenance",
      priority: raw.priority ?? "normal",
      frequency: raw.frequency ?? "daily",
      estimatedDuration:
        typeof raw.estimatedDuration === "number" && raw.estimatedDuration > 0 ? raw.estimatedDuration : 10,
      instructions: Array.isArray(raw.instructions) ? raw.instructions.filter((step) => typeof step === "string" && step.trim().length > 0) : [],
      required: Boolean(raw.required),
      enabled: raw.enabled !== false,
      order: typeof raw.order === "number" ? raw.order : 999,
      conditions: raw.conditions,
      requiresDoubleValidation: Boolean(raw.requiresDoubleValidation),
      doubleValidationPrompt: raw.doubleValidationPrompt,
      weeklyDay: raw.weeklyDay,
      monthlyDay: raw.monthlyDay,
      conditionTrigger: raw.conditionTrigger,
      isHealthCheck: Boolean(raw.isHealthCheck),
      tags: Array.isArray(raw.tags) ? raw.tags : [],
    });
  }

  return normalized.sort((a, b) => a.order - b.order);
}

export function getEnabledMissions(definitions: readonly MissionDefinition[] = MISSIONS): MissionDefinition[] {
  return getNormalizedMissions(definitions).filter((mission) => mission.enabled);
}

export function getMissionById(
  missionId: string,
  definitions: readonly MissionDefinition[] = MISSIONS,
): MissionDefinition | undefined {
  return getNormalizedMissions(definitions).find((mission) => mission.id === missionId);
}
