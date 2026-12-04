import { useEffect, useState } from "react";
import type { Game } from "../Game";

export function Debug({game}: {game:Game}) {
  const [,refresh] = useState(0);
  const [coords,setCoords] = useState("");
  useEffect(() => { const timer=setInterval(()=>refresh(i=>i+1),400); return ()=>clearInterval(timer); },[]);
  const stats = game.stats();
  return <section className="debug-panel"><strong>Diagnostic Babylon.js</strong>
    <pre>{Object.entries(stats).map(([k,v])=>k+"  "+v).join("\n")}</pre>
    <label>Destination x y z <input value={coords} placeholder="19.9 2 4.8" onChange={e=>setCoords(e.target.value)}/></label>
    <button onClick={()=>{const v=coords.trim().split(/\s+/).map(Number); if(v.length===3) game.teleport(v[0]!,v[1]!,v[2]!);}}>Téléporter</button>
    <button onClick={()=>game.player.respawn()}>Réapparition</button>
    <button onClick={()=>location.reload()}>Recharger la carte et la session</button>
    <button onClick={()=>game.notifications.send({title:"Diagnostic",message:"Notification de test"})}>Notification</button>
    <button onClick={()=>{game.start();game.toggleTablet();}}>Tester la tablette</button>
    <label><input type="checkbox" checked={game.tablet.rate!==1} onChange={e=>{game.tablet.rate=e.target.checked?.22:1;refresh(i=>i+1);}}/> Animation lente</label>
    <pre>{game.events.join("\n")}</pre>
  </section>;
}
