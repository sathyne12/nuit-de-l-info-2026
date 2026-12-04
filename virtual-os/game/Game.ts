import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation";
import { GameBridgeAdapter } from "@/integrations/game/GameBridgeAdapter";
import type { GameNotificationPayload, PlayerSnapshot } from "@/core/types/bridge";
import type { EnvironmentalMap } from "@/applications/environmental-data/types";
import { GameAudio } from "./systems/Audio";
import { Graphics } from "./systems/Graphics";
import { Input, bindings, type Action } from "./input/Input";
import { Player } from "./player/Player";
import { View } from "./player/View";
import { loadWorld, type World } from "./world/World";
import { Interactions } from "./world/Interactions";
import { loadMaze, type Maze, type MazeHud } from "./world/Maze";
import { TabletController, bridgeState, type TabletState } from "./tablet/TabletController";
import { makeViewModel } from "./tablet/ViewModel";
import { notificationConfig, tabletConfig, worldConfig } from "./config";

export type Phase = "loading" | "home" | "playing" | "paused";
export interface Overlay {
  phase: Phase; progress: number; tablet: TabletState; prompt: string;
  toast: string; unread: boolean; fallback: boolean;
  /** Chrono et portes du labyrinthe (null hors de la grotte). */
  maze: MazeHud | null;
  /** Fondu au noir pendant un passage grotte ↔ labyrinthe. */
  fade: boolean;
  /** Flash d'écran d'un effet de porte : « couleur|numéro ». */
  flash: string;
}
export const initialOverlay: Overlay = { phase:"loading", progress:0, tablet:"CLOSED",prompt:"",toast:"",unread:false,fallback:false,maze:null,fade:false,flash:"" };

/** Gourde filtrante : utilisable au bord d'un point d'eau (voir src/config/items.ts). */
const FILTER = { itemId: "gourde-filtrante", actionId: "filtrer" };
/** Distance (m) au-delà du rayon d'un point d'eau où le joueur peut encore puiser. */
const SHORE_RANGE = 4;
/** Fond du tunnel de la grotte du désert (CAVE_entrance_root en -40 ; -42, l'entrée regarde vers +X). */
const CAVE_TRIGGER = { maxX: -41, minZ: -46, maxZ: -37, maxY: 10 };
/** Où l'on ressort de la grotte : devant l'arche, face à l'oasis. */
const CAVE_EXIT = { x: -31, y: 5.6, z: -41, yaw: -Math.PI / 2 };

export class Game {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly view: View;
  readonly input: Input;
  readonly tablet: TabletController;
  readonly audio = new GameAudio();
  readonly graphics: Graphics;
  readonly notifications = { send: (n: GameNotificationPayload) => this.bridge.host.emit("notification",n) };
  readonly debugEnabled = import.meta.env.DEV && new URLSearchParams(location.search).has("debug");
  readonly events: string[] = [];
  player!: Player;
  world!: World;
  interactions!: Interactions;
  overlay: Overlay = {...initialOverlay};
  private model?: Awaited<ReturnType<typeof makeViewModel>>;
  private lifetime = new AbortController();
  private off: (() => void)[] = [];
  private instrument?: SceneInstrumentation;
  private toastTimer = 0;
  private sample = 0;
  private snapshotTime = 0;
  private elapsed = 0;
  private renderTime = 0;
  private gps?: Promise<import("@/applications/gps/types").GPSMap>;
  private started = false;
  private introTime?: number;
  private introPending = false;
  private lockPending = false;
  private observer: ResizeObserver;
  private water: EnvironmentalMap["waterPoints"] = [];
  private hasFilter = false;
  private atWater = false;
  private mazeReady?: Promise<Maze>;
  private maze: Maze | null = null;
  private transit = false;
  private flashCount = 0;
  constructor(private canvas: HTMLCanvasElement,private host: HTMLElement,private bridge: GameBridgeAdapter,
    private publish: (state: Overlay) => void) {
    this.engine = new Engine(canvas,true,{stencil:true,preserveDrawingBuffer:false,powerPreference:"high-performance"});
    this.scene = new Scene(this.engine); this.scene.useRightHandedSystem = true;
    this.scene.skipPointerMovePicking = true;
    this.view = new View(this.scene);
    this.graphics = new Graphics(this.engine,this.scene);
    this.tablet = new TabletController(s => this.tabletChanged(s));
    this.input = new Input((a) => this.press(a),(x,y) => this.view.look(x,y));
    this.host.inert = true;
    this.off.push(
      bridge.host.on("weather:request",() => this.sendWeather()),
      bridge.host.on("weather:set",settings => {
        this.world?.weather.set(settings);
        this.sendWeather();
      }),
      bridge.host.on("gps:request",() => void this.sendGpsMap()),
      bridge.host.on("environment:request",() => this.sendEnvironment()),
      bridge.host.on("tablet:request",({state}) => this.setTablet(state !== "CLOSED" && state !== "CLOSING")),
      bridge.host.on("notification:hud",n => {
        if (notificationConfig.hud) this.message([n.title,n.message].filter(Boolean).join(" — "));
        if (notificationConfig.indicator) this.update({unread:true});
        if (notificationConfig.sound) this.audio.play("notification.new");
      }),
      bridge.host.on("custom",({name}) => { if (name === "game:pause") this.pause(); }),
      bridge.host.on("inventory:changed",({items}) => { this.hasFilter = items.some(i => i.itemId === FILTER.itemId && i.quantity > 0); }),
      bridge.host.on("inventory:used",used => { if (used.source === "game" && used.itemId === FILTER.itemId) this.message(used.message); }),
      bridge.host.on("inventory:result",result => { if (!result.ok && result.requestId?.startsWith("filtre-")) this.message(result.message ?? "Impossible de filtrer l’eau."); }),
    );
    if (this.debugEnabled) {
      this.instrument = new SceneInstrumentation(this.scene);
      this.instrument.captureRenderTime = true;
      const log = (label: string) => { this.events.unshift(label); this.events.length = Math.min(8,this.events.length); };
      this.off.push(bridge.host.onAny(t => log("OS → "+t)),bridge.onAny(t => log("Jeu → "+t)));
    }
    const options = {signal:this.lifetime.signal};
    document.addEventListener("pointerlockchange",() => {
      if (document.pointerLockElement === this.canvas) {
        this.update({fallback:false});
        if (this.overlay.phase !== "playing" || this.tablet.opening) document.exitPointerLock();
        return;
      }
      if (!document.pointerLockElement && this.overlay.phase === "playing" && this.tablet.state === "CLOSED" && !this.overlay.fallback) this.pause();
    },options);
    window.addEventListener("blur",() => this.interrupt(),options);
    document.addEventListener("visibilitychange",() => { if (document.hidden) this.interrupt(); },options);
    canvas.addEventListener("mousemove",e => {
      if (this.input.context === "gameplay" && this.overlay.fallback && e.buttons === 1) this.view.look(e.movementX,e.movementY);
    },options);
    this.observer = new ResizeObserver(() => this.engine.resize());
    this.observer.observe(canvas);
  }
  async load() {
    this.world = await loadWorld(this.scene,v => this.update({progress:Math.round(v*90)}));
    if (this.lifetime.signal.aborted) return;
    this.scene.activeCamera = this.view.camera;
    this.player = new Player(this.scene,this.world);
    this.interactions = new Interactions(this.scene,this.world.meshes);
    this.water = this.findWater();
    // Le labyrinthe se charge en arrière-plan : il n'est utile qu'une fois dans la grotte.
    this.mazeReady = loadMaze(this.scene,{
      view:this.view,
      message:text => this.message(text),
      flash:color => this.update({flash:`${color}|${++this.flashCount}`}),
      tone:(from,to,duration) => this.audio.tone(from,to,duration),
    });
    this.mazeReady.catch(() => { this.mazeReady = undefined; });
    this.bridge.host.emit("world:changed",{key:"player.places",value:[]});
    this.bridge.host.emit("inventory:sync",{});
    this.model = await makeViewModel(this.scene,this.view.camera,this.host);
    if (this.lifetime.signal.aborted) return;
    this.bridge.host.setPlayerProvider(() => this.snapshot());
    this.bridge.host.emit("world:changed",{key:"map",value:{name:worldConfig.name,path:worldConfig.mapPath,objects:this.interactions.available}});
    this.scene.render();
    await this.scene.whenReadyAsync();
    if (this.lifetime.signal.aborted) return;
    this.update({phase:"home",progress:100});
    this.engine.runRenderLoop(() => this.frame());
  }
  private update(patch: Partial<Overlay>) {
    if (this.lifetime.signal.aborted || Object.entries(patch).every(([k,v]) => this.overlay[k as keyof Overlay] === v)) return;
    this.overlay = {...this.overlay,...patch}; this.publish(this.overlay);
  }
  private sendWeather() {
    if (this.world) this.bridge.host.emit("weather:updated",this.world.weather.snapshot());
  }
  /** Points d'eau réels de la carte (meshes dont le nom contient « water »). */
  private findWater(): EnvironmentalMap["waterPoints"] {
    return this.world.meshes.filter(m => /water/i.test(m.name) && m.getTotalVertices() > 0).map(m => {
      const box = m.getBoundingInfo().boundingBox;
      const name = m.name.split(/[_-]/)[0] ?? m.name;
      return { id:m.name, name:name.charAt(0) + name.slice(1).toLowerCase(), x:box.centerWorld.x, y:box.centerWorld.y, z:box.centerWorld.z,
        radius:Math.max(box.extendSizeWorld.x,box.extendSizeWorld.z) };
    });
  }
  /** Pour l'application Données environnementales. */
  private sendEnvironment() {
    if (!this.world) return;
    this.water = this.findWater();
    this.bridge.host.emit("environment:map",{name:worldConfig.name,bounds:this.world.bounds,waterPoints:this.water});
  }
  /** Le joueur est-il au bord d'un point d'eau ? L'OS l'apprend par `world:changed` « player.places ». */
  private checkWater() {
    const {x,z} = this.player.position;
    const near = this.water.some(w => Math.hypot(w.x - x,w.z - z) <= w.radius + SHORE_RANGE);
    if (near === this.atWater) return;
    this.atWater = near;
    this.bridge.host.emit("world:changed",{key:"player.places",value:near ? ["water"] : []});
  }
  /** Au fond du tunnel de la grotte : téléportation dans le labyrinthe. */
  private checkCave() {
    const {x,y,z} = this.player.position, t = CAVE_TRIGGER;
    if (x < t.maxX && z > t.minZ && z < t.maxZ && y < t.maxY) void this.enterMaze();
  }
  private async fadeTo(change: () => void) {
    this.transit = true;
    this.update({fade:true,prompt:""});
    await new Promise(resolve => window.setTimeout(resolve,380));
    if (!this.lifetime.signal.aborted) change();
    window.setTimeout(() => { this.update({fade:false}); this.transit = false; },120);
  }
  async enterMaze() {
    if (this.transit || this.maze) return;
    if (!this.mazeReady) { this.message("La grotte est bouchée : le labyrinthe n’a pas pu être chargé."); return; }
    this.transit = true;
    let maze: Maze;
    try { maze = await this.mazeReady; } catch { this.transit = false; return; }
    await this.fadeTo(() => {
      maze.reset();
      maze.setActive(true);
      this.world.meshes[0]?.setEnabled(false);
      this.world.weather.indoor = maze.fog;
      this.player.area = maze.area;
      this.player.respawn();
      this.view.yaw = maze.yaw; this.view.pitch = 0;
      this.maze = maze;
      if (this.atWater) { this.atWater = false; this.bridge.host.emit("world:changed",{key:"player.places",value:[]}); }
      this.bridge.host.emit("world:changed",{key:"player.zone",value:"maze"});
      this.bridge.host.emit("player:updated",this.snapshot());
      this.update({maze:maze.hud()});
      this.message("Vous entrez dans la grotte. Pas de signal GPS sous terre : traversez le labyrinthe jusqu’à l’orbe.");
    });
  }
  async leaveMaze() {
    const maze = this.maze;
    if (this.transit || !maze) return;
    await this.fadeTo(() => {
      maze.reset();
      maze.setActive(false);
      this.maze = null;
      this.world.meshes[0]?.setEnabled(true);
      this.world.weather.indoor = null;
      this.player.area = this.world;
      this.player.teleport(new Vector3(CAVE_EXIT.x,CAVE_EXIT.y,CAVE_EXIT.z));
      this.view.yaw = CAVE_EXIT.yaw; this.view.pitch = 0;
      this.bridge.host.emit("world:changed",{key:"player.zone",value:"desert"});
      this.bridge.host.emit("player:updated",this.snapshot());
      this.update({maze:null});
      this.message("De retour à l’air libre, devant la grotte. Le signal GPS revient.");
      if (this.gpsPending) { this.gpsPending = false; void this.sendGpsMap(); }
    });
  }
  /** Invite affichée au bord de l'eau quand aucun objet n'est visé. */
  private waterPrompt() {
    const key = bindings.interact[0]?.replace("Key","") ?? "E";
    return `${key}  ·  ${this.hasFilter ? "Filtrer l’eau de l’oasis" : "Eau non traitée : gourde filtrante requise"}`;
  }
  private useWater() {
    if (!this.hasFilter) {
      this.message("L’eau de l’oasis n’est pas sûre : il faut une gourde filtrante (boutique Decathlon de la tablette).");
      return;
    }
    this.audio.play("interaction.scan");
    this.bridge.host.emit("inventory:use",{...FILTER,requestId:`filtre-${Date.now()}`});
  }
  private gpsPending = false;
  private async sendGpsMap() {
    if (!this.world) return;
    // La vue aérienne se calcule sur le désert : sous terre, on attend la sortie de la grotte.
    if (this.maze) { this.gpsPending = true; return; }
    try {
      this.gps ??= import("./world/GpsMap").then(({renderGpsMap}) => renderGpsMap(this.engine,this.scene,this.world));
      const map = await this.gps;
      if (!this.scene.isDisposed) this.bridge.host.emit("gps:map",map);
    } catch {
      this.gps = undefined;
      if (!this.scene.isDisposed) this.bridge.host.emit("gps:error",{message:"La vue aérienne est indisponible."});
    }
  }
  private message(text: string) {
    window.clearTimeout(this.toastTimer); this.update({toast:text});
    this.toastTimer = window.setTimeout(() => this.update({toast:""}),5000);
  }
  private snapshot(): PlayerSnapshot {
    const {x,y,z} = this.player.position;
    return { id:"local", name:"Explorateur", data:{position:{x,y,z},orientation:{yaw:this.view.yaw,pitch:this.view.pitch},
      grounded:this.player.grounded,crouched:this.player.crouched,speed:this.player.speed,time:this.elapsed,
      map:this.maze ? "Grotte du labyrinthe" : worldConfig.name,objects:this.interactions.available,tablet:this.tablet.state,
      // Sous terre, pas de signal GPS : les applications de carte passent en mode sans GPS.
      gps:!this.maze,zone:this.maze ? "maze" : "desert"} };
  }
  start(firstVisit = false) {
    if (this.overlay.phase !== "home" && this.overlay.phase !== "paused") return;
    if (!this.started) {
      this.view.yaw = this.world.yaw;
      this.started = true;
      if (firstVisit) {
        this.introPending = true;
        this.introTime = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 2.8 : 0;
      }
    }
    this.update({phase:"playing"});
    this.input.setContext(this.tablet.state === "CLOSED" ? "gameplay" : "tablet");
    this.host.inert = this.tablet.state !== "FULLSCREEN";
    this.audio.unlock();
    if (this.introTime !== undefined) { this.input.setContext("menu"); return; }
    if (this.tablet.state === "CLOSED") { this.canvas.focus(); this.lock(); }
    else if (!this.host.inert) this.focusOS();
  }
  private focusOS() {
    const root=this.host.querySelector<HTMLElement>(".vos-root") ?? this.host;
    root.tabIndex=-1;
    root.focus({preventScroll:true});
  }
  private lock() {
    if (document.pointerLockElement === this.canvas || this.lockPending) return;
    this.lockPending = true;
    try {
      const result = this.canvas.requestPointerLock();
      Promise.resolve(result).catch(() => this.update({fallback:true})).finally(() => { this.lockPending = false; });
    } catch { this.lockPending = false; this.update({fallback:true}); }
  }
  private interrupt() {
    // Une iframe peut recevoir le focus de l'OS sans que l'onglet soit masqué.
    if (!document.hidden && this.tablet.state === "FULLSCREEN" && document.activeElement?.tagName === "IFRAME") return;
    this.pause();
  }
  pause() {
    if (this.overlay.phase !== "playing") return;
    this.input.setContext("menu"); this.player.stop(); this.host.inert = true;
    this.update({phase:"paused",prompt:""});
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }
  private press(action: Action) {
    if (action === "pause") { if (this.overlay.phase === "playing") this.pause(); return; }
    if (this.overlay.phase !== "playing") return;
    if (action === "tablet") { this.toggleTablet(); return; }
    if (this.input.context !== "gameplay") return;
    if (action === "jump") this.player.jump();
    if (action === "interact" && this.maze) {
      const result = this.maze.interact(this.player.position);
      if (result === "exit") void this.leaveMaze();
      else if (result === "door") this.audio.play("interaction.scan");
      return;
    }
    if (action === "interact") {
      this.interactions.inspect(this.view.camera);
      const item = this.interactions.current;
      if (item) {
        this.audio.play("interaction.scan"); item.run(this.notifications.send);
        this.bridge.host.emit("custom",{name:"world:object_interacted",data:{id:item.id}});
      } else if (this.atWater) this.useWater();
    }
  }
  toggleTablet() {
    if (this.overlay.phase !== "playing" || this.introPending) return;
    // Le contrôleur conserve la destination même pendant le palier TABLET_3D.
    this.tablet.toggle();
    if (this.tablet.opening) this.audio.play("tablet.open");
    else { this.audio.play("tablet.close"); this.lock(); }
  }
  private setTablet(open: boolean) {
    if (this.overlay.phase !== "playing" || (!open && this.introPending)) return;
    this.tablet.request(open);
    this.audio.play(open ? "tablet.open" : "tablet.close");
    if (!open) this.lock();
  }
  private tabletChanged(state: TabletState) {
    this.bridge.host.setTabletState(bridgeState(state));
    this.update({tablet:state,prompt:"",...(state==="FULLSCREEN" ? {unread:false} : {})});
    this.host.inert = state !== "FULLSCREEN" || this.overlay.phase !== "playing";
    if (this.overlay.phase !== "playing") return;
    this.input.setContext(state === "CLOSED" ? "gameplay" : "tablet");
    if (state !== "CLOSED") this.player.stop();
    if (this.tablet.opening && document.pointerLockElement === this.canvas) document.exitPointerLock();
    if (state === "FULLSCREEN") { this.host.style.visibility="visible"; this.focusOS(); }
    if (state === "CLOSED") {
      this.canvas.focus();
      if (!document.pointerLockElement && !this.overlay.fallback) this.pause();
    }
  }
  finishIntro() { this.introPending = false; }

  private advanceIntro(dt: number) {
    if (this.introTime === undefined) return;
    this.introTime += dt;
    const time = this.introTime;
    const turn = (t: number) => (1 - Math.cos(Math.PI * Math.min(1,t))) / 2;
    const offset = time < .8 ? -.53 * turn(time / .8)
      : time < 2 ? -.53 + 1.04 * turn((time - .8) / 1.2)
      : .51 * (1 - turn((time - 2) / .8));
    this.view.yaw = this.world.yaw + offset;
    if (time >= 2.8) {
      this.introTime = undefined;
      this.setTablet(true);
    }
  }

  private frame() {
    const dt = Math.min(.12,this.engine.getDeltaTime()/1000);
    const {phase} = this.overlay;
    if (phase === "playing") {
      this.elapsed += dt;
      this.world.weather.tick(dt);
      this.advanceIntro(dt);
      this.tablet.advance(dt);
      if (this.tablet.state === "CLOSED" || tabletConfig.allowMovementWhileOpen) this.player.tick(dt,this.input,this.view.yaw);
      this.view.follow(this.player,dt);
      if (this.maze) this.maze.update(dt,this.player.position);
      else this.world.border(this.player.position,this.elapsed);
      this.sample += dt; this.snapshotTime += dt;
      if (this.sample >= .1) {
        this.sample = 0;
        if (this.maze) {
          this.update({maze:this.maze.hud(),...(this.tablet.state === "CLOSED" ? {prompt:this.maze.prompt(this.player.position)} : {})});
        } else {
          this.checkWater();
          this.checkCave();
          if (this.tablet.state === "CLOSED" && !this.introPending) {
            const prompt = this.interactions.inspect(this.view.camera);
            this.update({prompt:prompt || (this.atWater ? this.waterPrompt() : "")});
          }
        }
      }
      if (this.snapshotTime >= .5) { this.snapshotTime = 0; this.sendWeather(); this.bridge.host.emit("player:updated",this.snapshot()); }
    }
    this.renderTime += dt;
    if ((this.tablet.state === "FULLSCREEN" || phase === "paused") && this.renderTime < .2) return;
    this.renderTime = 0;
    this.model?.draw(this.tablet.progress);
    this.scene.render();
    if (phase === "playing" && this.tablet.state === "CLOSED") this.graphics.sample(dt);
  }
  stats() {
    const p = this.player.position;
    return { fps:this.engine.getFps().toFixed(0),ms:this.instrument?.renderTimeCounter.current.toFixed(1),pos:p.asArray().map(n=>n.toFixed(2)).join(" / "),
      rotation:[this.view.yaw,this.view.pitch].map(n=>n.toFixed(2)).join(" / "),speed:this.player.speed.toFixed(2),ground:this.player.grounded,
      meshes:this.scene.meshes.length,draws:this.instrument?.drawCallsCounter.current ?? 0,
      ray:this.interactions.current?.id ?? "libre",state:this.tablet.state,input:this.input.context };
  }
  teleport(x:number,y:number,z:number) {
    if (this.debugEnabled && [x,y,z].every(Number.isFinite)) this.player.teleport(new Vector3(x,y,z));
  }
  dispose() {
    this.lifetime.abort(); this.observer.disconnect(); window.clearTimeout(this.toastTimer);
    this.engine.stopRenderLoop(); this.input.dispose(); this.off.forEach(fn=>fn());
    this.bridge.host.setPlayerProvider(()=>null);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.audio.dispose(); this.instrument?.dispose(); this.scene.dispose(); this.engine.dispose();
  }
}
