import type { CSSProperties } from "react";
import { Tablet, Pause, DoorOpen, Timer, Trophy } from "lucide-react";
import { bindings } from "../input/Input";
import { formatTime, type MazeHud } from "../world/Maze";
import type { Game,Overlay } from "../Game";

function MazePanel({maze}: {maze: MazeHud}) {
  return <div className={"maze-hud"+(maze.done ? " is-done" : "")} role="group" aria-label="Labyrinthe">
    <span className="maze-hud-time"><Timer size={16} aria-hidden="true"/><strong role="timer">{formatTime(maze.time)}</strong></span>
    <span><DoorOpen size={15} aria-hidden="true"/>Portes {maze.doors}/{maze.total}</span>
    {maze.best !== null && <span><Trophy size={15} aria-hidden="true"/>Record {formatTime(maze.best)}</span>}
    <small>{maze.done ? "Orbe atteint ! Sortie derrière le piédestal." : maze.running ? "Trouvez l’orbe au fond du labyrinthe." : "Entrez dans le labyrinthe pour lancer le chrono."}</small>
  </div>;
}

export function Hud({game,state}: {game:Game;state:Overlay}) {
  const [color,id] = state.flash.split("|");
  const effects = <>
    {state.flash && <i key={id} className="maze-flash" style={{"--flash":color} as CSSProperties} aria-hidden="true"/>}
    <i className={"maze-fade"+(state.fade ? " is-on" : "")} aria-hidden="true"/>
  </>;
  if (state.phase!=="playing" || state.tablet!=="CLOSED") return <div className="field-hud">{effects}</div>;
  return <div className="field-hud">
    <i className="crosshair" aria-hidden="true"/>
    {state.maze && <MazePanel maze={state.maze}/>}
    {state.prompt && <div className="target-prompt">{state.prompt}</div>}
    {state.toast && <div role="status" className="game-toast">{state.toast}</div>}
    <div className="hud-controls"><button onClick={()=>game.toggleTablet()}><Tablet size={17}/>{state.unread ? "Tablette •" : "Tablette"} <kbd>{bindings.tablet[0]?.replace("Key","")}</kbd></button>
    <button onClick={()=>game.pause()} aria-label="Pause"><Pause size={16}/></button></div>
    {state.fallback && <span className="drag-tip">Maintenez le clic pour regarder autour de vous.</span>}
    {effects}
  </div>;
}
