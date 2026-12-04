import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Maximize, Minimize, Mountain, Mouse, Volume2, VolumeX } from "lucide-react";
import type { Kernel } from "@/core/kernel";
import { VirtualOS } from "@/VirtualOS";
import { GameBridgeAdapter } from "@/integrations/game/GameBridgeAdapter";
import { Game,initialOverlay } from "./Game";
import { Settings } from "./ui/Settings";
import { Hud } from "./ui/Hud";
import { Debug } from "./ui/Debug";
import "./ui/game.css";

const welcomeKey = "oasis:intro-complete";

/** Touches réelles du jeu (voir game/input/Input.ts). */
const KEYS: [string[], string][] = [
  [["Z","Q","S","D"],"Se déplacer"],
  [["E"],"Observer"],
  [["T"],"Tablette"],
  [["Échap"],"Pause"],
];

function isFirstVisit() {
  try { return localStorage.getItem(welcomeKey) !== "1"; }
  catch { return true; }
}

function App() {
  const [bridge] = useState(()=>new GameBridgeAdapter());
  const [firstVisit,setFirstVisit] = useState(isFirstVisit);
  const [kernel,setKernel] = useState<Kernel>();
  const [state,setState] = useState(initialOverlay);
  const [error,setError] = useState("");
  const [guide,setGuide] = useState(false), [muted,setMuted] = useState(false), [full,setFull] = useState(false);
  const [displayError,setDisplayError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null), os = useRef<HTMLDivElement>(null), game = useRef<Game|null>(null);
  const guideButton = useRef<HTMLButtonElement>(null);
  const menu = state.phase !== "playing";
  useEffect(() => {
    if (!firstVisit || !kernel || state.tablet !== "FULLSCREEN" || menu) return;
    const timer = window.setTimeout(() => {
      kernel.apps.open("welcome");
      game.current?.finishIntro();
      try { localStorage.setItem(welcomeKey,"1"); } catch { /* Accueil limité à cette session. */ }
      setFirstVisit(false);
    },1250);
    return () => window.clearTimeout(timer);
  },[firstVisit,kernel,state.tablet,menu]);
  useEffect(()=>{
    try {
      const session = new Game(canvas.current!,os.current!,bridge,setState); game.current=session;
      session.load().then(()=>{
        if (session.debugEnabled && !session.scene.isDisposed) Object.assign(window,{oasisDebug:session});
      }).catch(e=>{ if (!session.scene.isDisposed) setError(String(e?.message ?? e)); });
    } catch (e) { setError(String(e)); }
    const change=()=>setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange",change);
    return ()=>{document.removeEventListener("fullscreenchange",change);game.current?.dispose();game.current=null;};
  },[bridge]);
  return <div className="field-app">
    <canvas ref={canvas} tabIndex={-1} aria-label="Exploration de l’oasis en trois dimensions"/>
    <div ref={os} className="tablet-host" tabIndex={-1}><VirtualOS mode="game" bridge={bridge} onReady={setKernel} presentingBoot={firstVisit}/></div>
    {menu && <section className={'field-menu'+(state.phase==="paused" ? " is-paused" : "")} aria-label="Menu du jeu">
      <div className="field-chrome" inert={guide}>
        <header className="field-header"><span className="field-brand"><Mountain size={26} strokeWidth={1.6} aria-hidden="true"/><span><strong>100% Vanilla</strong><small>Nuit de l’Info 2026</small></span></span>
        <div className="field-tools"><button aria-label={muted?"Activer le son":"Couper le son"} disabled={!game.current} onClick={()=>{if(game.current) game.current.audio.muted=!muted;setMuted(!muted);}}>{muted?<VolumeX/>:<Volume2/>}</button>
        {document.fullscreenEnabled && <button aria-label={full?"Quitter le plein écran":"Plein écran"} onClick={()=>{const p=full?document.exitFullscreen():document.documentElement.requestFullscreen();p.catch(()=>setDisplayError("Le navigateur a refusé le plein écran."));}}>{full?<Minimize/>:<Maximize/>}</button>}</div></header>
        <div className="landing-body"><h1>{state.phase==="paused" ? "En pause" : firstVisit ? "Bienvenue dans l’oasis" : "Desert Oasis"}</h1>
          <p>{error ? "La scène n’a pas pu être chargée." : state.phase==="paused" ? "L’exploration reprendra là où vous l’avez laissée." : "Parcourez les dunes, tablette en main."}</p>
          {error ? <><small role="alert">{error}</small><button className="field-primary" onClick={()=>location.reload()}>Réessayer</button></> :
            state.phase==="loading" ? <div className="field-loading" role="status"><span>Chargement de l’oasis</span><strong>{state.progress} %</strong><progress value={state.progress} max={100}/></div> :
            <div className="field-actions"><button className="field-primary" onClick={()=>game.current?.start(firstVisit)}>{state.phase==="paused"?"Reprendre":"Explorer l’oasis"}<ArrowRight size={19}/></button>
            <button ref={guideButton} className="field-secondary" onClick={()=>setGuide(true)}><BookOpen size={18}/>Guide de terrain</button></div>}
        </div>
        <footer className="field-footer">
          <ul className="field-keys" aria-label="Commandes au clavier et à la souris">
            <li><Mouse size={15} aria-hidden="true"/>Regarder</li>
            {KEYS.map(([keys,label]) => <li key={label}>{keys.map(k => <kbd key={k}>{k}</kbd>)}{label}</li>)}
          </ul>
          {displayError ? <span role="alert">{displayError}</span> : <span className="field-credit">Une création de l’équipe 100% Vanilla</span>}
        </footer>
      </div>
      {guide && game.current && <div className="guide-backdrop"><Settings game={game.current} close={()=>{setGuide(false);requestAnimationFrame(()=>guideButton.current?.focus());}}/></div>}
    </section>}
    {game.current && !firstVisit && <Hud game={game.current} state={state}/>}
    {game.current?.debugEnabled && state.phase!=="loading" && state.tablet!=="FULLSCREEN" && <Debug game={game.current}/>}
  </div>;
}
createRoot(document.getElementById("root")!).render(<App/>);
