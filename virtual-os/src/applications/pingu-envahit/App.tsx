import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { type AppProps } from "@/sdk";
import "./pingu.css";

const WORLD = 5200;
const PLAYER_W = 38;
const PLAYER_H = 48;
const FLOOR = 64;
const PLATFORMS = [
  { x: 360, y: 112, w: 138 }, { x: 590, y: 164, w: 118 }, { x: 790, y: 118, w: 160 },
  { x: 1110, y: 146, w: 128 }, { x: 1320, y: 205, w: 120 }, { x: 1510, y: 151, w: 180 },
  { x: 1830, y: 118, w: 130 }, { x: 2045, y: 174, w: 144 }, { x: 2290, y: 228, w: 112 },
  { x: 2470, y: 164, w: 170 }, { x: 2770, y: 120, w: 140 }, { x: 3000, y: 184, w: 122 },
  { x: 3210, y: 232, w: 142 }, { x: 3440, y: 166, w: 175 }, { x: 3750, y: 122, w: 130 },
  { x: 3970, y: 180, w: 160 }, { x: 4250, y: 232, w: 126 }, { x: 4480, y: 170, w: 175 },
  { x: 4800, y: 125, w: 150 },
];
const COINS = [
  ...[175, 216, 257].map((x) => ({ x, y: 106 })),
  ...[400, 446, 492].map((x) => ({ x, y: 155 })),
  ...[626, 665].map((x) => ({ x, y: 210 })), { x: 850, y: 162 }, { x: 897, y: 162 },
  ...[1150, 1196].map((x) => ({ x, y: 190 })), ...[1354, 1394].map((x) => ({ x, y: 250 })),
  ...[1550, 1595, 1640].map((x) => ({ x, y: 198 })), { x: 1750, y: 100 }, { x: 1795, y: 100 },
  ...[1867, 1913].map((x) => ({ x, y: 165 })), { x: 2110, y: 222 }, { x: 2155, y: 222 },
  ...[2324, 2364].map((x) => ({ x, y: 278 })), ...[2510, 2555, 2600].map((x) => ({ x, y: 212 })),
  { x: 2820, y: 168 }, { x: 2865, y: 168 }, ...[3050, 3095].map((x) => ({ x, y: 230 })),
  ...[3250, 3296, 3342].map((x) => ({ x, y: 280 })), ...[3490, 3536].map((x) => ({ x, y: 214 })),
  { x: 3800, y: 172 }, { x: 3845, y: 172 }, ...[4020, 4066].map((x) => ({ x, y: 228 })),
  ...[4290, 4335].map((x) => ({ x, y: 280 })), ...[4530, 4575, 4620].map((x) => ({ x, y: 220 })),
  ...[4860, 4906].map((x) => ({ x, y: 176 })),
];
const TREE_NEAR = [70, 260, 530, 730, 1010, 1260, 1460, 1730, 1990, 2220, 2430, 2710, 2950, 3170, 3400, 3690, 3920, 4180, 4420, 4720, 5010];
const TREE_FAR = [10, 160, 390, 610, 850, 1070, 1280, 1540, 1780, 2020, 2250, 2510, 2750, 2980, 3240, 3490, 3720, 4000, 4250, 4510, 4750, 5100];

type Phase = "ready" | "playing" | "paused" | "finished";
type Player = { x: number; y: number; vx: number; vy: number; grounded: boolean; coyote: number; jumpHeld: boolean; land: number; collect: number; facing: number };
const initialPlayer = (): Player => ({ x: 90, y: FLOOR, vx: 0, vy: 0, grounded: true, coyote: 0.1, jumpHeld: false, land: 0, collect: 0, facing: 1 });

function Penguin({ player, time }: { player: Player; time: number }) {
  const airborne = !player.grounded;
  const stride = Math.sin(time * (Math.abs(player.vx) > 250 ? 0.035 : 0.024)) * Math.min(1, Math.abs(player.vx) / 160);
  return <div className={`pingu-sprite ${airborne ? (player.vy > 30 ? "pingu-rise" : "pingu-fall") : ""} ${player.land > 0 ? "pingu-land" : ""} ${player.collect > 0 ? "pingu-cheer" : ""}`} style={{ left: player.x, bottom: player.y, transform: `scaleX(${player.facing})` }} aria-label="Pingu">
    <svg viewBox="0 0 38 48" shapeRendering="crispEdges" aria-hidden="true">
      <ellipse cx="20" cy="43" rx="13" ry="3" fill="#17263c" opacity=".23"/>
      <path d="M8 16 6 21 5 31 7 38 12 42 25 42 31 37 33 28 31 19 27 12 21 9 14 11Z" fill="#182235"/>
      <path d="M13 24 11 30 12 37 16 40 24 40 28 36 29 30 26 23 22 21 17 22Z" fill="#fffaf0"/>
      <path d="m11 5 4-4h10l5 4 2 7-3 7-5 4h-9l-6-4-2-7Z" fill="#182235"/>
      <path d="m14 7 3-3h7l4 4 1 5-3 5-4 3h-5l-4-3-2-5Z" fill="#fffaf0"/>
      <rect x="14" y="10" width="3" height="3" fill="#fff"/><rect x="22" y="10" width="3" height="3" fill="#fff"/>
      <rect x="15" y="11" width="2" height="3" fill="#182235"/><rect x="22" y="11" width="2" height="3" fill="#182235"/>
      <rect x="16" y="11" width="1" height="1" fill="#fff"/><rect x="23" y="11" width="1" height="1" fill="#fff"/>
      <path d="m17 16 4-1 4 2-4 3h-3Z" fill="#ef8a48"/><path d="m21 17 4-1-3 3Z" fill="#cf633d"/>
      <path d="M10 40h8l-1 3-6 1-3-2Z" fill="#ee8747" transform={`translate(${stride * 2} ${Math.abs(stride) * -1})`}/>
      <path d="M23 40h7l1 3-5 1-3-2Z" fill="#ee8747" transform={`translate(${-stride * 2} ${Math.abs(stride) * -1})`}/>
      <path d="m6 22-4 5 3 4 4-4ZM30 23l4 5-3 4-4-4Z" fill="#111c2c"/>
      <path d="m10 5 4-4h10l5 4-3 1-3-2h-7l-4 3Z" fill="#26354b"/>
    </svg>
    {player.collect > 0 && <span className="collect-spark">✦</span>}
  </div>;
}

function Tree({ x, far = false, i }: { x: number; far?: boolean; i: number }) {
  return <div className={`pine ${far ? "pine-far" : "pine-near"}`} style={{ left: x, "--tree-scale": `${0.78 + (i % 5) * 0.1}`, "--tree-hue": `${i % 2 ? "#68879c" : "#7892a6"}` } as CSSProperties} aria-hidden="true">
    <i className="pine-trunk"/><i className="pine-bough bough-one"/><i className="pine-bough bough-two"/><i className="pine-bough bough-three"/><i className="pine-snow snow-one"/><i className="pine-snow snow-two"/><i className="pine-snow snow-three"/>
  </div>;
}

export default function PinguApp(_props: AppProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const keys = useRef(new Set<string>());
  const player = useRef<Player>(initialPlayer());
  const phaseRef = useRef<Phase>("ready");
  const coinsRef = useRef(new Set<number>());
  const raf = useRef(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [frame, setFrame] = useState({ player: initialPlayer(), camera: 0, time: 0 });
  const setGamePhase = useCallback((next: Phase) => { phaseRef.current = next; setPhase(next); }, []);

  useEffect(() => {
    setBest(Number(localStorage.getItem("pingu-powder-best") || 0));
    const saved = localStorage.getItem("pingu-powder-checkpoint");
    if (!saved) return;
    try {
      const checkpoint = JSON.parse(saved) as { player: Player; coins: number[]; score: number };
      if (checkpoint.player && Number.isFinite(checkpoint.player.x) && checkpoint.player.x > 0 && checkpoint.player.x < WORLD && checkpoint.score >= 0) {
        player.current = { ...checkpoint.player, vx: 0, vy: 0, grounded: true, coyote: 0.1, jumpHeld: false };
        coinsRef.current = new Set(checkpoint.coins.filter((i) => Number.isInteger(i) && i >= 0 && i < COINS.length));
        setScore(coinsRef.current.size);
        setFrame({ player: { ...player.current }, camera: Math.max(0, player.current.x - 400), time: 0 });
        setGamePhase("paused");
      }
    } catch { localStorage.removeItem("pingu-powder-checkpoint"); }
  }, [setGamePhase]);
  useEffect(() => () => {
    if (phaseRef.current === "playing" || phaseRef.current === "paused") {
      localStorage.setItem("pingu-powder-checkpoint", JSON.stringify({ player: player.current, coins: [...coinsRef.current], score: coinsRef.current.size }));
    }
  }, []);
  const start = useCallback(() => {
    player.current = initialPlayer(); coinsRef.current.clear(); keys.current.clear(); localStorage.removeItem("pingu-powder-checkpoint"); setScore(0); setFrame({ player: initialPlayer(), camera: 0, time: 0 }); setGamePhase("playing");
  }, [setGamePhase]);

  useEffect(() => {
    if (phase !== "playing") return;
    let previous = performance.now(); let elapsed = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.032); previous = now; elapsed += dt;
      const p = player.current;
      const left = keys.current.has("ArrowLeft"); const right = keys.current.has("ArrowRight"); const jump = keys.current.has("ArrowUp");
      const direction = Number(right) - Number(left);
      if (direction) { p.vx += direction * 1050 * dt; p.facing = direction; }
      else p.vx *= Math.exp(-7 * dt);
      p.vx = Math.max(-320, Math.min(320, p.vx));
      if (p.grounded) p.coyote = 0.105; else p.coyote = Math.max(0, p.coyote - dt);
      if (jump && !p.jumpHeld && p.coyote > 0) { p.vy = 590; p.grounded = false; p.coyote = 0; }
      if (!jump && p.vy > 0) p.vy *= 0.985;
      p.jumpHeld = jump;
      const oldY = p.y; p.vy -= 1480 * dt; p.y += p.vy * dt; p.x = Math.max(0, Math.min(WORLD - PLAYER_W, p.x + p.vx * dt)); p.land = Math.max(0, p.land - dt); p.collect = Math.max(0, p.collect - dt);
      let surface = p.y < FLOOR ? FLOOR : -1;
      if (p.vy <= 0) for (const platform of PLATFORMS) if (p.x + PLAYER_W - 5 > platform.x && p.x + 5 < platform.x + platform.w && oldY >= platform.y && p.y <= platform.y) surface = Math.max(surface, platform.y);
      if (surface >= 0 && p.y <= surface && p.vy <= 0) { const wasAirborne = !p.grounded; p.y = surface; p.vy = 0; p.grounded = true; if (wasAirborne) p.land = 0.12; }
      else p.grounded = false;
      if (p.y < -100) { p.x = Math.max(0, p.x - 100); p.y = FLOOR; p.vy = 0; p.grounded = true; }
      COINS.forEach((coin, index) => {
        if (coinsRef.current.has(index)) return;
        if (Math.abs((p.x + PLAYER_W / 2) - coin.x) < 27 && Math.abs((p.y + PLAYER_H / 2) - coin.y) < 28) {
          coinsRef.current.add(index); setScore(coinsRef.current.size); p.collect = 0.32;
          if (coinsRef.current.size > Number(localStorage.getItem("pingu-powder-best") || 0)) { localStorage.setItem("pingu-powder-best", String(coinsRef.current.size)); setBest(coinsRef.current.size); }
        }
      });
      if (p.x >= WORLD - 100) { localStorage.removeItem("pingu-powder-checkpoint"); setGamePhase("finished"); }
      if (elapsed > 0.045) { elapsed = 0; const width = sceneRef.current?.clientWidth ?? 960; const camera = Math.max(0, Math.min(WORLD - width, p.x - width * 0.4)); setFrame({ player: { ...p }, camera, time: now }); }
      if (phaseRef.current === "playing") raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    const down = (event: KeyboardEvent) => { if (["ArrowLeft", "ArrowRight", "ArrowUp"].includes(event.key)) { event.preventDefault(); keys.current.add(event.key); } if (event.key === "Escape") setGamePhase("paused"); };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key);
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { cancelAnimationFrame(raf.current); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); keys.current.clear(); };
  }, [phase, setGamePhase]);

  const collectTotal = COINS.length;
  return <main className="pingu-app">
    <header className="pingu-hud"><div className="pingu-brand"><span className="pingu-brand-mark">P</span><span><b>PISTE GIVRÉE</b><small>La grande traversée</small></span></div><div className="coin-counter"><span className="coin-icon"/> <b>{score}</b><span>/ {collectTotal} pièces</span></div><div className="pingu-actions"><span className="best-score">RECORD <b>{best}</b></span>{phase === "playing" ? <button title="Pause" aria-label="Pause" onClick={() => setGamePhase("paused")}><Pause size={17}/></button> : null}</div></header>
    <section className="pingu-stage-shell" aria-label="Piste enneigée">
      <div ref={sceneRef} className="pingu-scene" tabIndex={0} onPointerDown={(event) => (event.currentTarget as HTMLDivElement).focus()}>
        <div className="sky-glow"/><div className="pixel-cloud cloud-a"/><div className="pixel-cloud cloud-b"/><div className="mountain-range mountain-back"/><div className="mountain-range mountain-front"/>
        <div className="tree-band far-band" style={{ transform: `translateX(${-frame.camera * 0.18}px)` }}>{TREE_FAR.map((x, i) => <Tree key={x} x={x} i={i} far/>)}</div>
        <div className="tree-band near-band" style={{ transform: `translateX(${-frame.camera * 0.38}px)` }}>{TREE_NEAR.map((x, i) => <Tree key={x} x={x} i={i}/>)}</div>
        <div className="world-layer" style={{ width: WORLD, transform: `translateX(${-frame.camera}px)` }}>
          <div className="ground" style={{ width: WORLD }}><div className="snow-cap"/><div className="earth-strata strata-one"/><div className="earth-strata strata-two"/><div className="ground-rocks">{Array.from({ length: 64 }, (_, i) => <i key={i} style={{ left: `${i * 83 + 17}px`, top: `${(i * 37) % 70 + 18}px` }}/>)}</div></div>
          {PLATFORMS.map((platform, i) => <div key={platform.x} className="snow-platform" style={{ left: platform.x, bottom: platform.y, width: platform.w }}><span/><i className="platform-rock" style={{ left: `${(i * 29) % Math.max(32, platform.w - 24)}px` }}/><i className="platform-rock second" style={{ right: `${(i * 19) % 38 + 12}px` }}/></div>)}
          <div className="decor-bush bush-a" style={{ left: 960, bottom: FLOOR }}/><div className="decor-bush bush-b" style={{ left: 1690, bottom: FLOOR }}/><div className="decor-bush bush-a" style={{ left: 2650, bottom: FLOOR }}/><div className="decor-bush bush-b" style={{ left: 3610, bottom: FLOOR }}/><div className="decor-bush bush-a" style={{ left: 4650, bottom: FLOOR }}/>
          {COINS.map((coin, i) => !coinsRef.current.has(i) && <div key={i} className="gold-coin" style={{ left: coin.x - 11, bottom: coin.y - 12, animationDelay: `${(i % 7) * -0.13}s` }}><i/></div>)}
          <Penguin player={frame.player} time={frame.time}/>
          <div className="finish-post" style={{ left: WORLD - 110, bottom: FLOOR }}><span>ARRIVÉE</span><i/></div>
        </div>
        <div className="scene-vignette"/><div className="snow-drift drift-a"/><div className="snow-drift drift-b"/>
        {phase !== "playing" && <div className="game-overlay"><div className="overlay-card">{phase === "ready" && <><span className="overlay-penguin" aria-hidden="true"><svg viewBox="0 0 38 48" shapeRendering="crispEdges"><path d="M8 16 6 21 5 31 7 38 12 42 25 42 31 37 33 28 31 19 27 12 21 9 14 11Z" fill="#182235"/><path d="M13 24 11 30 12 37 16 40 24 40 28 36 29 30 26 23 22 21 17 22Z" fill="#fffaf0"/><path d="m11 5 4-4h10l5 4 2 7-3 7-5 4h-9l-6-4-2-7Z" fill="#182235"/><path d="m14 7 3-3h7l4 4 1 5-3 5-4 3h-5l-4-3-2-5Z" fill="#fffaf0"/><rect x="15" y="11" width="2" height="3" fill="#182235"/><rect x="22" y="11" width="2" height="3" fill="#182235"/><path d="m17 16 4-1 4 2-4 3h-3Z" fill="#ef8a48"/><path d="m10 40h8l-1 3-6 1-3-2Zm13 0h7l1 3-5 1-3-2Z" fill="#ee8747"/></svg></span><p className="overlay-kicker">UNE AVENTURE KPS</p><h1>La piste<br/><em>givrée</em></h1><p className="overlay-copy">Saute de sapin en sapin et ramasse les pièces d’or sur ton chemin.</p><button className="play-button" onClick={start}><Play size={16} fill="currentColor"/> Jouer</button><small>FLÈCHES ← → POUR BOUGER · ↑ POUR SAUTER</small></>}{phase === "paused" && <><p className="overlay-kicker">PETITE PAUSE</p><h1>Reprends<br/><em>ton souffle</em></h1><p className="overlay-copy">Tes pièces attendent sur le sentier.</p><button className="play-button" onClick={() => { localStorage.removeItem("pingu-powder-checkpoint"); setGamePhase("playing"); }}>Reprendre la partie</button><button className="text-button" onClick={start}><RotateCcw size={14}/> Recommencer</button></>}{phase === "finished" && <><p className="overlay-kicker">TRAVERSÉE TERMINÉE</p><h1>Bien joué,<br/><em>Pingu !</em></h1><p className="overlay-copy">Tu as ramassé <b>{score}</b> pièces sur {collectTotal}.</p><button className="play-button" onClick={start}><RotateCcw size={16}/> Rejouer</button></>}</div></div>}
      </div>
    </section>
    <footer className="pingu-footer"><span><kbd>←</kbd><kbd>→</kbd> se déplacer <i/> <kbd>↑</kbd> sauter</span><span className="progress-track"><i style={{ width: `${Math.min(100, (frame.player.x / (WORLD - PLAYER_W)) * 100)}%` }}/></span><span>COLLINE DES FLOCONS</span></footer>
  </main>;
}
