import type { ReactNode } from "react";
import { Card } from "@/sdk";

/** Texte du README du projet (README.md à la racine du dépôt), affiché dans l'application Bienvenue. */

function H({ children }: { children: ReactNode }) {
  return <h3 className="mt-3 mb-1.5 text-sm font-semibold text-fg first:mt-0">{children}</h3>;
}
function P({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-sm leading-relaxed text-fg-muted">{children}</p>;
}
function List({ items, ordered }: { items: ReactNode[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`mb-2 flex flex-col gap-1 pl-5 text-sm leading-relaxed text-fg-muted ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </Tag>
  );
}
function B({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-fg">{children}</strong>;
}

const DEFIS = [
  {
    titre: "🧩 Défi national",
    lignes: [
      ["Intitulé", "L'assistance numérique d'un explorateur en conditions extrêmes (2018)"],
      [
        "Notre réalisation",
        "une expérience FPS accompagnée d'une tablette de supervision : alertes physiologiques, missions, inventaire, portefeuille, recommandations, données environnementales, GPS, prévisions météo et interactions avec le monde (oasis, grotte et labyrinthe).",
      ],
      ["Où le trouver", "dans Desert Oasis et dans la tablette accessible avec T."],
    ],
  },
  {
    titre: "🏃‍♂️ Défi Decathlon Digital",
    lignes: [
      ["Intitulé", "Description Produit Caméléon (Smart description)"],
      [
        "Notre réalisation",
        "une boutique qui adapte la présentation des produits au contexte et au profil du joueur, avec conseils, besoins couverts et recommandations.",
      ],
      ["Où le trouver", "application Decathlon dans le menu Démarrer."],
      [
        "Choix techniques",
        "catalogue TypeScript, profils débutant/expert, filtrage par besoin vital, fiches, panier et lecture audio via la Web Speech API.",
      ],
    ],
  },
  {
    titre: "💻 Défi CGI",
    lignes: [
      ["Intitulé", "All in sur l'expérience utilisateur"],
      [
        "Notre réalisation",
        "un OS virtuel complet avec bureau personnalisable, menu Démarrer, fenêtres, widgets, notifications, thèmes, accessibilité et adaptation aux écrans.",
      ],
      ["Où le trouver", "dans la tablette ouverte avec T."],
      [
        "Choix techniques",
        "gestionnaire de fenêtres maison, rendu responsive par conteneur, animations interruptibles et persistance des préférences.",
      ],
    ],
  },
  {
    titre: "📊 Défi Kernel Panic Systems",
    lignes: [
      ["Intitulé", "Le pingouin prend la page !"],
      [
        "Notre réalisation",
        "Pingu envahit la page !, un mini-jeu de plateforme où le joueur traverse une piste enneigée et collecte des pièces.",
      ],
      ["Où le trouver", "application Pingu envahit la page ! dans le menu Démarrer."],
      ["Choix techniques", "React/CSS, SVG pixel-art, requestAnimationFrame, collisions, caméra horizontale, score et sauvegarde locale."],
    ],
  },
  {
    titre: "🔫 Défi Laser Game Evolution",
    lignes: [
      ["Intitulé", "Dédale emagresal of ze night"],
      ["Notre réalisation", "ce défi n'est pas implémenté dans la version actuelle du dépôt."],
    ],
  },
  {
    titre: "🎓 Défi CESI Arras",
    lignes: [
      ["Intitulé", "Faire revenir une mascotte d'antan"],
      [
        "Notre réalisation",
        "la mascotte dédiée n'est pas implémentée dans la version actuelle. Le projet contient toutefois Pingu pour le défi Kernel Panic Systems.",
      ],
      ["Où le trouver", "application Pingu envahit la page !."],
    ],
  },
];

export function ProjectReadme() {
  return (
    <>
      <Card title="🌙 Nuit de l'Info 2026">
        <H>👥 Présentation de l'équipe</H>
        <P>
          <B>Nom de l'équipe :</B> 100% Vanilla
        </P>
        <List
          items={[
            <>
              <B>Sathyne Caux</B> (IUTLCO, BUT Informatique, 2e année)
            </>,
            <>
              <B>Mathis Sauvage</B> (EILCO, Cycle Préparatoire, 2e année)
            </>,
            <>
              <B>Yasser Taabouz</B> (EILCO, Cycle Préparatoire, 2e année)
            </>,
            <>
              <B>Benoît Vansnickt</B> (EILCO, Cycle Préparatoire, 2e année)
            </>,
          ]}
        />
      </Card>

      <Card title="⚙️ Fonctionnement global">
        <H>🎯 Concept et sujet national</H>
        <P>
          Notre projet est un jeu d'exploration à la première personne dans une oasis désertique. Le joueur incarne un scientifique en
          conditions extrêmes, équipé d'une tablette de supervision.
        </P>
        <P>
          La tablette est un système d'exploitation virtuel intégré au jeu. Elle sert à surveiller les besoins vitaux du scientifique,
          suivre les missions du camp, utiliser l'inventaire, consulter les données environnementales et recevoir des alertes ou
          recommandations adaptées à la situation.
        </P>

        <H>🎮 Jeu et commandes</H>
        <P>
          On se déplace avec <B>Z Q S D</B> (ou <B>W A S D</B>) et on regarde avec la souris. <B>Maj</B> fait courir, <B>Alt</B> marcher
          doucement, <B>Ctrl</B> s'accroupir et <B>Espace</B> sauter.
        </P>
        <P>
          <B>E</B> sert à agir sur le décor : observer le palmier près de la rive sud, remplir la gourde filtrante à l'oasis, ouvrir une
          porte du labyrinthe ou sortir de la grotte. <B>T</B> ouvre la tablette et le bouton <B>Ranger la tablette</B> ramène au jeu.{" "}
          <B>Échap</B> met en pause ; le menu pause règle la qualité graphique, le champ de vision, la sensibilité de la souris, le volume
          et le balancement de la caméra.
        </P>

        <H>🌍 Le monde du jeu</H>
        <P>
          Une heure de jeu dure 30 secondes réelles, de l'aube à la nuit en passant par midi et le crépuscule. Des tempêtes de sable
          reviennent régulièrement : pendant une tempête, on voit moins loin et il fait moins chaud.
        </P>
        <P>
          L'oasis est le seul point d'eau de la carte (23 m de rayon). Avec la gourde filtrante dans l'inventaire, on peut y boire de l'eau
          filtrée en s'approchant de la rive. Au fond du tunnel de la grotte, un fondu au noir emmène le joueur dans un labyrinthe
          souterrain.
        </P>

        <H>🌀 Le labyrinthe de la grotte</H>
        <P>
          Le labyrinthe fait 10 × 10 cases, sous un dôme de roche. Le chrono démarre quand on y entre et s'arrête quand on touche l'orbe
          bleu, tout au fond. Le HUD affiche le temps, les portes ouvertes sur 8 et le record, gardé dans le navigateur. Deux sorties
          ramènent devant la grotte : une à l'entrée, l'autre derrière l'orbe.
        </P>
        <P>
          Chaque porte ouverte lance un flash, un son, une gerbe de particules et son propre effet. Les trois dernières mènent à des
          impasses.
        </P>
        <List
          ordered
          items={[
            "Pluie d'étincelles",
            "Grondement : la caméra tremble et de la poussière tombe",
            "Lueur de cristal : la grotte devient violette pendant 12 s",
            "Plume : gravité réduite pendant 12 s",
            "Vent du désert : vitesse augmentée pendant 10 s",
            "Ténèbres : la lumière baisse pendant 6 s",
            "Vertige : la caméra tangue pendant 5 s",
            "Sablier : 10 s retirées du chrono",
          ]}
        />
        <P>
          Quand on atteint l'orbe, les effets s'arrêtent et la caméra redevient normale. Sous terre, le GPS de la tablette ne capte plus.
        </P>

        <H>📱 Applications de la tablette</H>
        <List
          items={[
            <>
              <B>Besoins vitaux</B> suit huit besoins : nourriture, hydratation, fatigue, oxygénation, température corporelle,
              concentration, intégrité mentale et hygiène. Pour chacun, il montre la tendance et un niveau qui va de satisfaisant à
              critique.
            </>,
            <>
              <B>Checklist quotidienne</B> range les missions du camp par catégorie (systèmes de survie, santé, panneaux solaires, robots,
              contrôle du camp, activités scientifiques, maintenance) et montre leur avancement.
            </>,
            <>
              <B>Inventaire</B> permet de boire, manger, dormir et s'équiper. Quand une action est impossible, il dit ce qui manque, par
              exemple un point d'eau à portée pour la gourde filtrante.
            </>,
            <>
              <B>Données environnementales</B> lit la carte du jeu : distance et direction de l'oasis, température de l'air et du sol,
              dangers comme la tempête, et une mini-carte.
            </>,
            <>
              <B>GPS</B> affiche la carte vue du ciel avec la position et le cap du joueur. Dans la grotte, il passe en mode « Sans GPS ».
            </>,
            <>
              <B>Météo</B> donne les prévisions des 12 prochaines heures et la part de chaque heure passée sous la tempête. Son menu triche
              force un ciel clair ou une tempête, déclenche la prochaine tempête ou change l'heure.
            </>,
            <>
              <B>Portefeuille</B> montre le solde et l'historique, <B>Decathlon</B> vend l'équipement avec panier et paiement, et{" "}
              <B>Roulette</B> fait miser les euros du portefeuille sur une roulette européenne.
            </>,
            <>
              <B>Paramètres</B> règle le thème (clair, sombre ou système), les animations, la date et l'heure, le bureau et les
              notifications.
            </>,
          ]}
        />

        <H>✨ Petits détails</H>
        <List
          items={[
            "L'écran d'accueil du jeu rappelle les touches et affiche le nom de l'équipe.",
            "Un point apparaît sur le bouton Tablette quand une notification arrive.",
            "Les recommandations proposent des objets selon les besoins vitaux et selon l'endroit où se trouve le joueur.",
            "Les préférences, le bureau, l'inventaire, le portefeuille et le record du labyrinthe restent enregistrés dans le navigateur.",
            "Si le système demande moins d'animations, le jeu et la tablette en tiennent compte.",
            "Avec ?debug à la fin de l'adresse du jeu, un panneau de diagnostic affiche la position et permet de se téléporter ou d'envoyer des notifications de test.",
            "Une image Docker contient le jeu et la tablette et les sert sur le port 80.",
          ]}
        />

        <H>🛠️ Technologies utilisées</H>
        <List
          items={[
            "Jeu et application : React, TypeScript, Vite et Next.js",
            "Moteur 3D : Babylon.js et babylonjs-editor-tools",
            "État et logique : Zustand, services TypeScript et bus d'événements typé",
            "Interface : Tailwind CSS, lucide-react et Motion",
            "Persistance locale : localStorage",
            "Communication jeu ↔ tablette : contrat GameBridge avec événements typés",
          ]}
        />

        <H>🗺️ Parcours utilisateur</H>
        <List
          ordered
          items={[
            "L'utilisateur démarre sur la route qui descend vers l'oasis et explore la carte en vue subjective.",
            "Il peut observer l'environnement et enregistrer une observation près de la rive sud.",
            "Il appuie sur T pour ouvrir la tablette et accéder au bureau de l'OS virtuel.",
            "Le widget Besoins vitaux affiche l'état du scientifique et les alertes actives.",
            "La Checklist quotidienne permet de consulter les missions et leur progression.",
            "L'Inventaire, le portefeuille, la boutique Decathlon et les données environnementales complètent l'assistance.",
            "La Météo annonce la prochaine tempête de sable, et son menu triche permet de forcer le temps.",
            "Avec la gourde filtrante, il peut boire à l'oasis ; au fond de la grotte, il affronte le labyrinthe chronométré.",
            "Le mini-jeu Pingu envahit la page ! est accessible depuis le menu Démarrer.",
          ]}
        />
      </Card>

      <Card title="🏆 Défis relevés">
        {DEFIS.map((defi) => (
          <div key={defi.titre}>
            <H>{defi.titre}</H>
            <List
              items={defi.lignes.map(([label, texte]) => (
                <>
                  <B>{label} :</B> {texte}
                </>
              ))}
            />
          </div>
        ))}
      </Card>

      <p className="text-center text-xs text-fg-subtle">Projet réalisé durant la Nuit de l'Info 2026.</p>
    </>
  );
}
