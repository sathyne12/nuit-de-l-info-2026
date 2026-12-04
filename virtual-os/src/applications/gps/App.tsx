import { useEffect, useState } from "react";
import { Compass, LocateFixed, Minus, Plus, SatelliteDish } from "lucide-react";
import { useOS } from "@/sdk";
import type { GPSMap } from "./types";
import "./gps.css";

type Player = Awaited<ReturnType<ReturnType<typeof useOS>["game"]["getPlayer"]>>;
/** Sous terre (labyrinthe de la grotte), le jeu signale `gps: false` : pas de position. */
const noSignal = (player: Player) => player?.data.gps === false;
function readFix(player: Player) {
  if (noSignal(player)) return null;
  const p=player?.data.position, r=player?.data.orientation;
  if (!p || typeof p!=="object" || Array.isArray(p) || typeof p.x!=="number" || typeof p.y!=="number" || typeof p.z!=="number") return null;
  const yaw=r && typeof r==="object" && !Array.isArray(r) && typeof r.yaw==="number" ? r.yaw : 0;
  return {x:p.x,y:p.y,z:p.z,heading:(360-((yaw*180/Math.PI)%360))%360};
}
const fmt = new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1});

export default function GPS() {
  const {game}=useOS();
  const [map,setMap]=useState<GPSMap>(),[fix,setFix]=useState<ReturnType<typeof readFix>>(null);
  const [lost,setLost]=useState(false);
  const [zoom,setZoom]=useState(1),[status,setStatus]=useState("Chargement de la carte…"),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    const timeout=window.setTimeout(()=>setStatus("En attente de la carte du jeu."),12000);
    const offMap=game.on("gps:map",m=>{clearTimeout(timeout);setMap(m);});
    const offError=game.on("gps:error",e=>{clearTimeout(timeout);setStatus(e.message);});
    const offPlayer=game.on("player:updated",p=>{setFix(readFix(p));setLost(noSignal(p));});
    void game.getPlayer().then(p=>{if(active){setFix(readFix(p));setLost(noSignal(p));}});
    game.send("gps:request",{});
    return ()=>{active=false;clearTimeout(timeout);offMap();offError();offPlayer();};
  },[game,attempt]);
  const b=map?.bounds;
  const w=b ? b.maxX-b.minX : 1, h=b ? b.maxZ-b.minZ : 1;
  const x=b && fix ? fix.x-b.minX : w/2, z=b && fix ? fix.z-b.minZ : h/2;
  const vw=w/zoom,vh=h/zoom;
  const left=Math.max(0,Math.min(w-vw,x-vw/2)),top=Math.max(0,Math.min(h-vh,z-vh/2));
  return <section className="gps-app" aria-label="Navigation GPS">
    <header className="gps-title"><Compass size={21}/><strong>{map?.name ?? "Carte de terrain"}</strong><span>{lost ? "Sans GPS" : "GPS"}</span></header>
    {lost ? <div className="gps-plot gps-lost" role="status">
      <SatelliteDish size={44} aria-hidden="true"/>
      <h3>Pas de signal GPS</h3>
      <p>Vous êtes sous terre, dans le labyrinthe de la grotte. La carte et votre position reviennent dès la sortie.</p>
      <p>Repérez-vous aux braseros et aux portes : l’orbe bleu marque la sortie.</p>
    </div> : <>
    <div className="gps-plot">
      {map ? <svg className="gps-map" viewBox={[left,top,vw,vh].join(" ")} role="img" aria-label="Vue aérienne de la carte 3D et position du joueur">
        {/* La caméra aérienne (game/world/GpsMap.ts) produit une image tournée de 180° (sud en haut) : on la redresse pour que le nord soit en haut. */}
        <image href={map.image} width={w} height={h} preserveAspectRatio="none" transform={`rotate(180 ${w/2} ${h/2})`}/>
        <rect x={.5} y={.5} width={w-1} height={h-1} fill="none" stroke="#38bcfa" strokeDasharray="5 3" vectorEffect="non-scaling-stroke"/>
        {fix && <g aria-label="Position actuelle" transform={`translate(${x} ${z}) scale(${vw/400})`}>
          <circle r="11" fill="#087965" fillOpacity=".22"/><path d="M0 -9 L6.5 7 L0 4 L-6.5 7 Z" transform={`rotate(${fix.heading})`} fill="#0b7665" stroke="white" strokeWidth="1.7" strokeLinejoin="round"/>
        </g>}
      </svg> : <div className="gps-status"><p role="status">{status}</p>{status!=="Chargement de la carte…" && <button onClick={()=>{setStatus("Chargement de la carte…");setAttempt(i=>i+1);}}>Réessayer</button>}</div>}
      {map && <><div className="gps-north" aria-label="Nord en haut">↑ N</div>
      <div className="gps-tools"><button aria-label="Zoom avant" disabled={zoom>=8} onClick={()=>setZoom(v=>Math.min(8,v*2))}><Plus size={17}/></button>
        <button aria-label="Zoom arrière" disabled={zoom<=1} onClick={()=>setZoom(v=>Math.max(1,v/2))}><Minus size={17}/></button>
        <button aria-label="Centrer sur ma position" disabled={!fix} onClick={()=>setZoom(4)}><LocateFixed size={17}/></button></div></>}
    </div>
    </>}
    <footer className="gps-readout"><strong>Position actuelle</strong>{lost ? <span>Signal perdu sous terre</span> : fix ? <><span>X {fmt.format(fix.x)} m</span><span>Z {fmt.format(fix.z)} m</span><span>Alt. {fmt.format(fix.y)} m</span><span>Cap {Math.round(fix.heading)%360}°</span></> : <span>Signal en attente</span>}</footer>
  </section>;
}
