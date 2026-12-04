import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Globe, Lock, RotateCw, TriangleAlert } from "lucide-react";
import { useStore } from "zustand";
import { IconButton } from "@/components/ui/Button";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/controls";
import type { AppDefinition } from "@/core/types";
import { useKernel } from "@/sdk/context";

const DEFAULT_SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox";
const DEFAULT_TIMEOUT = 8000;

type LoadState = "loading" | "loaded" | "slow" | "invalid";

/**
 * Application web générique : affiche un site dans une iframe sécurisée.
 * Ne contourne aucune restriction (X-Frame-Options / CSP) : en cas de refus probable,
 * un message propose d'ouvrir le site dans un nouvel onglet.
 */
export function WebApp({ app, windowId }: { app: AppDefinition; windowId: string }) {
  const kernel = useKernel();
  const focused = useStore(kernel.windows.store, (state) => state.focusedId === windowId);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const options = app.web;

  const { url, problem } = useMemo(() => validateUrl(app.url ?? ""), [app.url]);
  const [state, setState] = useState<LoadState>(problem ? "invalid" : "loading");

  useEffect(() => {
    if (problem) return;
    setState("loading");
    const timer = setTimeout(() => setState((current) => (current === "loading" ? "slow" : current)), options.loadTimeout ?? DEFAULT_TIMEOUT);
    return () => clearTimeout(timer);
  }, [reloadKey, problem, options.loadTimeout]);

  // Un clic dans une iframe ne remonte pas au parent : on détecte la perte de focus de la page.
  useEffect(() => {
    const view = iframeRef.current?.ownerDocument.defaultView;
    if (!view) return;
    const onBlur = () => {
      setTimeout(() => {
        if (iframeRef.current && iframeRef.current.ownerDocument.activeElement === iframeRef.current) {
          kernel.windows.focus(windowId);
        }
      }, 0);
    };
    view.addEventListener("blur", onBlur);
    return () => view.removeEventListener("blur", onBlur);
  }, [kernel, windowId]);

  if (options.source === "remote") {
    return (
      <Placeholder
        icon={Globe}
        title="Navigateur distant"
        message="Le rendu distant (WebRTC) est prévu mais pas encore implémenté."
      />
    );
  }

  return (
    <div className="flex size-full flex-col bg-window">
      <div className="flex h-9 shrink-0 items-center gap-1 border-b border-line px-1.5">
        <IconButton icon={RotateCw} label="Recharger" size={14} onClick={() => setReloadKey((key) => key + 1)} />
        <div className="vos-selectable flex h-6.5 min-w-0 flex-1 items-center gap-1.5 rounded-chip bg-control px-2.5 text-xs text-fg-muted">
          {url?.protocol === "https:" ? <Lock size={11} /> : <Globe size={11} />}
          <span className="truncate">{app.url}</span>
        </div>
        {url && (
          <IconButton icon={ExternalLink} label="Ouvrir dans un nouvel onglet" size={14} onClick={() => window.open(url.href, "_blank", "noopener,noreferrer")} />
        )}
      </div>
      <div className="relative min-h-0 flex-1 bg-white">
        {state === "invalid" ? (
          <Placeholder icon={TriangleAlert} title="Intégration impossible" message={problem ?? ""} />
        ) : (
          <iframe
            key={reloadKey}
            ref={iframeRef}
            title={app.name}
            src={url?.href}
            className="size-full border-0"
            sandbox={options.sandbox ?? DEFAULT_SANDBOX}
            allow={options.allow}
            referrerPolicy={options.referrerPolicy ?? "strict-origin-when-cross-origin"}
            onLoad={() => setState("loaded")}
          />
        )}
        {state === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-window">
            <Spinner size={22} />
          </div>
        )}
        {state === "slow" && url && (
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-panel border border-line bg-panel p-3 text-xs text-fg shadow-popover vos-glass">
            <TriangleAlert size={16} className="text-warning" />
            <span className="min-w-0 flex-1">
              Le site met du temps à répondre ou refuse d'être intégré (X-Frame-Options / CSP).
            </span>
            <Button size="sm" icon={ExternalLink} onClick={() => window.open(url.href, "_blank", "noopener,noreferrer")}>
              Ouvrir à part
            </Button>
          </div>
        )}
        {/* Bouclier : le premier clic sur une fenêtre inactive la met au premier plan. */}
        {!focused && state !== "invalid" && (
          <div className="absolute inset-0" onPointerDown={() => kernel.windows.focus(windowId)} />
        )}
      </div>
    </div>
  );
}

function validateUrl(raw: string): { url: URL | null; problem: string | null } {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { url: null, problem: `Protocole non pris en charge : ${url.protocol}` };
    }
    if (typeof location !== "undefined" && location.protocol === "https:" && url.protocol === "http:") {
      return { url: null, problem: "Contenu HTTP bloqué sur une page HTTPS (contenu mixte)." };
    }
    return { url, problem: null };
  } catch {
    return { url: null, problem: `URL invalide : "${raw}"` };
  }
}

function Placeholder({ icon: Icon, title, message }: { icon: typeof Globe; title: string; message: string }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 bg-window p-6 text-center">
      <Icon size={28} className="text-fg-subtle" />
      <div className="font-semibold text-fg">{title}</div>
      <div className="max-w-sm text-xs text-fg-muted">{message}</div>
    </div>
  );
}
