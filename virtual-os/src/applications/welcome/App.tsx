import { Boxes, Settings, Wrench, LayoutGrid, MousePointerClick, Keyboard } from "lucide-react";
import { Button, Card, HeartLogo, useOS, useViewport } from "@/sdk";
import { ProjectReadme } from "./ProjectReadme";

const TIPS = [
  { icon: MousePointerClick, text: "Clic droit (ou appui long) sur le bureau, une icône ou une fenêtre pour ouvrir un menu contextuel." },
  { icon: LayoutGrid, text: "Faites glisser une fenêtre contre un bord pour l'ancrer, ou survolez le bouton Agrandir." },
  { icon: Keyboard, text: "Alt+Maj+Espace ouvre le menu Démarrer, Alt+Maj+←/→ ancre la fenêtre active." },
];

export default function WelcomeApp() {
  const os = useOS();
  const viewport = useViewport();
  return (
    <div className="vos-scroll size-full">
      <div className="mx-auto flex max-w-3xl flex-col gap-5 p-6 @max-[480px]:p-4">
        <header className="flex items-center gap-4">
          <HeartLogo size={56} />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Bienvenue sur {os.system.name}</h1>
            <p className="text-sm text-fg-muted">
              Version {os.system.version} · mode {os.mode === "demo" ? "démonstration" : "jeu"} · {viewport.width}×{viewport.height} ({viewport.breakpoint})
            </p>
          </div>
        </header>

        {/* Les cartes de développement et de test n'existent qu'en mode démo (os.dev). */}
        <div className={os.dev ? "grid gap-3 @[560px]:grid-cols-3" : "grid gap-3"}>
          {os.dev && (
            <Card title="Développer">
              <p className="mb-3 text-xs text-fg-muted">Une application d'exemple montre l'utilisation du SDK.</p>
              <Button icon={Boxes} variant="primary" onClick={() => os.apps.open("example")}>
                Ouvrir Example
              </Button>
            </Card>
          )}
          <Card title="Personnaliser">
            <p className="mb-3 text-xs text-fg-muted">Thème, couleur d'accentuation, fond d'écran…</p>
            <Button icon={Settings} onClick={() => os.apps.open("settings", { args: { section: "appearance" } })}>
              Paramètres
            </Button>
          </Card>
          {os.dev && (
            <Card title="Tester">
              <p className="mb-3 text-xs text-fg-muted">Simuler le jeu, les notifications et les événements.</p>
              <Button icon={Wrench} onClick={() => os.apps.open("devtools")}>
                Outils dev
              </Button>
            </Card>
          )}
        </div>

        <Card title="Astuces">
          <ul className="flex flex-col gap-2.5">
            {TIPS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm">
                <Icon size={16} className="mt-0.5 shrink-0 text-accent" />
                <span className="text-fg-muted">{text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <ProjectReadme />
      </div>
    </div>
  );
}
