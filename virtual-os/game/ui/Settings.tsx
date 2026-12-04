import { useState } from "react";
import type { Game } from "../Game";
import { settings, type Quality } from "../config";
import { bindings } from "../input/Input";
const row = (codes:string[]) => codes.map(c=>c.replace(/^Key/,"").replace("Left","").replace("Right","")).filter((v,i,a)=>a.indexOf(v)===i).join(" / ");
export function Settings({game,close}: {game:Game;close:()=>void}) {
  const [tab,setTab]=useState<"keys"|"settings">("keys");
  const [,refresh]=useState(0);
  const keys = [["Avancer",bindings.forward],["Reculer",bindings.back],["Gauche",bindings.left],["Droite",bindings.right],["Courir",bindings.sprint],["Marcher lentement",bindings.slow],["Sauter",bindings.jump],["S’accroupir",bindings.crouch],["Interagir",bindings.interact],["Tablette",bindings.tablet],["Pause",bindings.pause]] as const;
  return <div className="field-dialog" role="dialog" aria-modal="true" aria-label="Guide de terrain" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();close();}}}>
    <div className="dialog-top"><h2>Guide de terrain</h2><button autoFocus onClick={close} aria-label="Fermer">×</button></div>
    <div className="guide-tabs"><button aria-pressed={tab==="keys"} onClick={()=>setTab("keys")}>Commandes</button><button aria-pressed={tab==="settings"} onClick={()=>setTab("settings")}>Réglages</button></div>
    {tab==="keys" ? <dl>{keys.map(([label,codes])=><div key={label}><dt>{label}</dt><dd><kbd>{row(codes)}</kbd></dd></div>)}</dl> :
    <div className="sliders">
      <label>Qualité graphique<select value={settings.quality} onChange={e=>{settings.quality=e.target.value as Quality;game.graphics.set(settings.quality);refresh(i=>i+1);}}>
      {Object.entries({Auto:"Automatique",Low:"Basse",Medium:"Moyenne",High:"Haute",Ultra:"Ultra"}).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
      <label>Champ de vision <output>{settings.fov}°</output><input type="range" min="50" max="105" defaultValue={settings.fov} onChange={e=>{settings.fov=Number(e.target.value);refresh(i=>i+1);}}/></label>
      <label>Sensibilité souris <output>{settings.sensitivity.toFixed(1)}</output><input type="range" min=".2" max="2.5" step=".1" defaultValue={settings.sensitivity} onChange={e=>{settings.sensitivity=Number(e.target.value);refresh(i=>i+1);}}/></label>
      <label>Volume général <input type="range" min="0" max="1" step=".05" defaultValue={game.audio.volume} onChange={e=>{game.audio.volume=Number(e.target.value);}}/></label>
      <label>Balancement de caméra<input type="checkbox" defaultChecked={settings.motion} onChange={e=>{settings.motion=e.target.checked;}}/></label>
    </div>}
  </div>;
}
