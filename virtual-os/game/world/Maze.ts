import type { Scene } from "@babylonjs/core/scene";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Light } from "@babylonjs/core/Lights/light";
import type { Material } from "@babylonjs/core/Materials/material";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import "@babylonjs/core/Particles/particleSystemComponent";
import type { MapBounds } from "@/applications/gps/types";
import { physics } from "../config";
import type { View } from "../player/View";

/**
 * Labyrinthe de la grotte (maze.glb, 10 × 10 cases de 4 m sous un dôme).
 * Relevé dans le modèle : entrée par la case [0,0] côté +Z (lampadaires en x = -18, z = 21),
 * sortie par la case [9,9] côté -Z (piédestal et orbe en x = 18, z = -22,5).
 * Case [a,b] : x = -18 + 4a, z = 18 - 4b. 8 portes (5 sur le chemin, 3 vers des impasses),
 * chacune pivote sur l'axe Y de sa charnière de `open_angle_deg` (±95°).
 *
 * Le modèle est placé sous le désert (MAZE_OFFSET) : le dôme de la grotte cache tout le reste.
 */
export const MAZE_PATH = "/maps/maze.glb";
export const MAZE_OFFSET = new Vector3(0, -240, 0);
const GOAL = { x: 18, z: -22.5 };
const START = { x: -18, z: 29.5 };
const EXITS = [
  { x: -18, z: 33.7, facing: 0 },
  { x: 18, z: -33.7, facing: Math.PI },
];
const BEST_KEY = "oasis:maze-best";

export interface MazeArea { min: Vector3; max: Vector3; bounds: MapBounds; spawn: Vector3 }
export interface MazeHud { time: number; running: boolean; done: boolean; doors: number; total: number; best: number | null }
/** Ce que le labyrinthe demande au jeu : messages, flash d'écran, sons. */
export interface MazeFx { view: View; message(text: string): void; flash(color: string): void; tone(from: number, to: number, duration?: number): void }
/** Brouillard de la grotte, appliqué par la météo tant que le joueur est sous terre. */
export interface IndoorFog { color: Color3; density: number }

type EffectId = "sparks" | "quake" | "crystal" | "feather" | "wind" | "darkness" | "vertigo" | "hourglass";
interface Effect { id: EffectId; title: string; text: string; color: string; tone: [number, number]; duration: number }

/** Un effet spécial par porte, dans l'ordre DOOR_01 à DOOR_08 (les trois dernières mènent à des impasses). */
const EFFECTS: Effect[] = [
  { id: "sparks", title: "Pluie d’étincelles", text: "La porte libère une gerbe de lumière.", color: "#ffc75a", tone: [520, 1040], duration: 0 },
  { id: "quake", title: "Grondement", text: "La grotte tremble, la poussière tombe du plafond.", color: "#b0875a", tone: [140, 60], duration: 2.2 },
  { id: "crystal", title: "Lueur de cristal", text: "Les cristaux colorent la grotte pendant 12 s.", color: "#6fd3ff", tone: [660, 990], duration: 12 },
  { id: "feather", title: "Plume", text: "Gravité réduite pendant 12 s : sautez !", color: "#c8b6ff", tone: [400, 900], duration: 12 },
  { id: "wind", title: "Vent du désert", text: "Un souffle vous pousse : vitesse augmentée pendant 10 s.", color: "#f0d9a8", tone: [300, 620], duration: 10 },
  { id: "darkness", title: "Ténèbres", text: "Impasse ! Les braseros faiblissent pendant 6 s.", color: "#1b1622", tone: [220, 90], duration: 6 },
  { id: "vertigo", title: "Vertige", text: "Impasse ! La tête vous tourne pendant 5 s.", color: "#ff7ac8", tone: [700, 300], duration: 5 },
  { id: "hourglass", title: "Sablier", text: "Un sablier caché : 10 s retirées du chrono.", color: "#7cf0a0", tone: [880, 1320], duration: 0 },
];

interface Door {
  name: string; hinge: TransformNode; rest: number; angle: number; onPath: boolean;
  center: Vector3; progress: number; opening: boolean; effect: Effect;
}

const local = (x: number, y: number, z: number) => new Vector3(x, y, z).addInPlace(MAZE_OFFSET);
const extras = (node: TransformNode) => (node.metadata as { gltf?: { extras?: Record<string, unknown> } } | null)?.gltf?.extras ?? {};

export class Maze {
  readonly area: MazeArea;
  readonly yaw = 0;
  readonly fog: IndoorFog = { color: new Color3(.07, .055, .06), density: .02 };
  private started = false;
  private done = false;
  private time = 0;
  private best: number | null;
  private clock = 0;
  private effects = new Map<EffectId, number>();
  private readonly baseFog = this.fog.color.clone();
  private readonly baseLights: Array<[Light, number]>;
  private readonly basePhysics = { ...physics };
  private readonly spark: DynamicTexture;
  private readonly particles = new Set<ParticleSystem>();

  constructor(private scene: Scene, private roots: AbstractMesh[], private doors: Door[], private orb: TransformNode | undefined,
    private hemi: HemisphericLight, lights: Light[], private allLights: Light[], private fx: MazeFx) {
    this.baseLights = lights.map(l => [l, l.intensity]);
    this.area = {
      min: local(-46, -25, -46), max: local(46, 25, 46),
      bounds: { minX: -46, maxX: 46, minZ: -46, maxZ: 46 },
      spawn: local(START.x, .4, START.z),
    };
    try { const stored = Number(localStorage.getItem(BEST_KEY)); this.best = stored > 0 ? stored : null; } catch { this.best = null; }
    this.spark = new DynamicTexture("Étincelle", 64, scene, false);
    const ctx = this.spark.getContext() as CanvasRenderingContext2D;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(.35, "rgba(255,255,255,.6)"); grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64); this.spark.hasAlpha = true; this.spark.update();
  }

  /**
   * Active ou range le labyrinthe. Rangé, il n'est ni dessiné ni éclairé, et ne retient pas
   * `scene.isReady()` (la vue aérienne du GPS en dépend).
   */
  setActive(on: boolean) {
    for (const root of this.roots) root.setEnabled(on);
    for (const light of this.allLights) light.setEnabled(on);
  }

  /** Remet le labyrinthe à zéro : portes fermées, chrono arrêté, effets et particules annulés. */
  reset() {
    for (const id of [...this.effects.keys()]) this.end(id);
    for (const ps of this.particles) ps.dispose();
    this.particles.clear();
    for (const door of this.doors) { door.progress = 0; door.opening = false; this.pose(door); }
    this.started = this.done = false; this.time = 0;
  }

  hud(): MazeHud {
    return { time: this.time, running: this.started && !this.done, done: this.done, doors: this.doors.filter(d => d.opening).length, total: this.doors.length, best: this.best };
  }

  update(dt: number, pos: Vector3) {
    this.clock += dt;
    const x = pos.x - MAZE_OFFSET.x, z = pos.z - MAZE_OFFSET.z;
    if (!this.started && !this.done && z < 19.6 && z > -20) { this.started = true; this.fx.tone(440, 880, .25); this.fx.message("Chrono lancé : trouvez l’orbe au fond du labyrinthe."); }
    if (this.started && !this.done) this.time += dt;
    if (this.started && !this.done && Math.hypot(x - GOAL.x, z - GOAL.z) < 2.1) this.finish();
    if (this.orb) this.orb.position.y = 1.45 + Math.sin(this.clock * 2) * .08;
    for (const door of this.doors) if (door.opening && door.progress < 1) {
      door.progress = Math.min(1, door.progress + dt / .9);
      this.pose(door);
    }
    for (const [id, left] of this.effects) {
      const remaining = left - dt;
      if (remaining <= 0) { this.end(id); continue; }
      this.effects.set(id, remaining);
      const effect = EFFECTS.find(e => e.id === id)!;
      if (id === "quake") this.fx.view.shake = .09 * remaining / effect.duration;
      if (id === "vertigo") this.fx.view.roll = .16 * Math.sin(this.clock * 2.6) * Math.min(1, remaining);
      if (id === "crystal") Color3.LerpToRef(this.baseFog, new Color3(.18, .1, .3).scale(.5 + .5 * Math.sin(this.clock * 1.5) ** 2), Math.min(1, remaining), this.fog.color);
    }
  }

  /** Invite à afficher près d'une porte fermée ou d'une sortie. */
  prompt(pos: Vector3) {
    const target = this.nearest(pos);
    if (!target) return "";
    return target === "exit" ? "E  ·  Sortir de la grotte" : "E  ·  Ouvrir la porte";
  }

  /** Touche E : ouvre la porte proche, ou renvoie `exit` devant une sortie. */
  interact(pos: Vector3): "exit" | "door" | null {
    const target = this.nearest(pos);
    if (!target) return null;
    if (target === "exit") return "exit";
    target.opening = true;
    this.trigger(target);
    return "door";
  }

  private nearest(pos: Vector3): Door | "exit" | null {
    const door = this.doors.find(d => !d.opening && Math.hypot(d.center.x - pos.x, d.center.z - pos.z) < 2.6);
    if (door) return door;
    const x = pos.x - MAZE_OFFSET.x, z = pos.z - MAZE_OFFSET.z;
    return EXITS.some(e => Math.hypot(e.x - x, e.z - z) < 2.6) ? "exit" : null;
  }

  private pose(door: Door) {
    const eased = 1 - (1 - door.progress) ** 3;
    door.hinge.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), door.rest + door.angle * eased);
  }

  private finish() {
    this.done = true;
    // Labyrinthe terminé : caméra (tremblement, vertige, champ de vision), lumière et physique reviennent à la normale.
    for (const id of [...this.effects.keys()]) this.end(id);
    if (this.best === null || this.time < this.best) {
      this.best = this.time;
      try { localStorage.setItem(BEST_KEY, String(this.time)); } catch { /* Record limité à la session. */ }
    }
    this.fx.flash("#8fe6ff"); this.fx.tone(660, 1320, .6);
    this.burst(local(GOAL.x, 1.2, GOAL.z), new Color4(.5, .9, 1, 1), 600);
    this.fx.message(`Orbe atteint ! Labyrinthe terminé en ${formatTime(this.time)}. La sortie de la grotte est derrière le piédestal.`);
  }

  private trigger(door: Door) {
    const e = door.effect;
    this.fx.flash(e.color); this.fx.tone(e.tone[0], e.tone[1], .45);
    this.fx.message(`${e.title} : ${e.text}`);
    this.burst(door.center, Color4.FromHexString(e.color + "ff"), e.id === "sparks" ? 700 : 220);
    if (e.duration > 0) this.effects.set(e.id, e.duration);
    switch (e.id) {
      case "sparks":
        for (const delay of [250, 520]) window.setTimeout(() => this.burst(door.center, new Color4(1, .85, .4, 1), 400), delay);
        break;
      case "quake":
        this.dust(this.fx.view.camera.position);
        break;
      case "feather":
        physics.gravity = this.basePhysics.gravity * .35; physics.jumpSpeed = this.basePhysics.jumpSpeed * 1.25;
        break;
      case "wind":
        physics.walk = this.basePhysics.walk * 1.7; physics.run = this.basePhysics.run * 1.5; this.fx.view.fovBoost = 10;
        break;
      case "darkness":
        for (const [light, base] of this.baseLights) light.intensity = base * .12;
        this.hemi.intensity *= .15; this.fog.color.set(.01, .01, .015); this.fog.density = .06;
        break;
      case "hourglass":
        if (this.started && !this.done) this.time = Math.max(0, this.time - 10);
        break;
      default:
        break;
    }
  }

  private end(id: EffectId) {
    this.effects.delete(id);
    if (id === "quake") this.fx.view.shake = 0;
    if (id === "vertigo") this.fx.view.roll = 0;
    if (id === "crystal" || id === "darkness") { this.fog.color.copyFrom(this.baseFog); this.fog.density = .02; }
    if (id === "darkness") { for (const [light, base] of this.baseLights) light.intensity = base; this.hemi.intensity = HEMI_INTENSITY; }
    if (id === "feather") { physics.gravity = this.basePhysics.gravity; physics.jumpSpeed = this.basePhysics.jumpSpeed; }
    if (id === "wind") { physics.walk = this.basePhysics.walk; physics.run = this.basePhysics.run; this.fx.view.fovBoost = 0; }
  }

  private burst(at: Vector3, color: Color4, count: number) {
    const ps = new ParticleSystem("Gerbe", count, this.scene);
    ps.particleTexture = this.spark; ps.emitter = at.clone();
    ps.minEmitBox = new Vector3(-.5, -.8, -.5); ps.maxEmitBox = new Vector3(.5, .9, .5);
    ps.color1 = color; ps.color2 = new Color4(1, 1, 1, 1); ps.colorDead = new Color4(color.r, color.g, color.b, 0);
    ps.minSize = .04; ps.maxSize = .16; ps.minLifeTime = .5; ps.maxLifeTime = 1.4;
    ps.direction1 = new Vector3(-1.4, 1.2, -1.4); ps.direction2 = new Vector3(1.4, 3, 1.4);
    ps.minEmitPower = 1.2; ps.maxEmitPower = 3.4; ps.gravity = new Vector3(0, -5.5, 0);
    ps.manualEmitCount = count; ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.targetStopDuration = 1.8; this.track(ps);
  }

  private track(ps: ParticleSystem) {
    this.particles.add(ps);
    ps.disposeOnStop = true;
    ps.onDisposeObservable.addOnce(() => this.particles.delete(ps));
    ps.start();
  }

  private dust(at: Vector3) {
    const ps = new ParticleSystem("Poussière", 900, this.scene);
    ps.particleTexture = this.spark; ps.emitter = at.add(new Vector3(0, 2.2, 0));
    ps.minEmitBox = new Vector3(-6, 0, -6); ps.maxEmitBox = new Vector3(6, .5, 6);
    ps.color1 = new Color4(.62, .5, .36, .7); ps.color2 = new Color4(.4, .32, .24, .5); ps.colorDead = new Color4(.3, .25, .2, 0);
    ps.minSize = .03; ps.maxSize = .09; ps.minLifeTime = 1; ps.maxLifeTime = 2.2;
    ps.direction1 = new Vector3(-.1, -1, -.1); ps.direction2 = new Vector3(.1, -1, .1);
    ps.minEmitPower = .4; ps.maxEmitPower = 1; ps.gravity = new Vector3(0, -3, 0);
    ps.emitRate = 500; ps.targetStopDuration = 1.6; this.track(ps);
  }
}

const HEMI_INTENSITY = .38;

export function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${String(m).padStart(2, "0")}:${s.toFixed(1).padStart(4, "0")}`;
}

/** Murs du vestibule d'entrée et de la salle de l'orbe : on ne peut pas contourner le labyrinthe par la grotte. */
function buildCorridors(scene: Scene, wall: Material | null, floor: Material | null, created: AbstractMesh[]) {
  const box = (name: string, x0: number, x1: number, z0: number, z1: number, height = 3.2, base = 0, material = wall) => {
    const mesh = CreateBox(name, { width: x1 - x0, height, depth: z1 - z0 }, scene);
    mesh.position = local((x0 + x1) / 2, base + height / 2, (z0 + z1) / 2);
    mesh.material = material; mesh.checkCollisions = true; mesh.receiveShadows = false;
    created.push(mesh);
  };
  // Le dallage du labyrinthe (MAZE_floor, ±27 m) dépasse de 26 cm le sol de la grotte : sans ce prolongement
  // au même niveau, le joueur glisse sous la dalle en entrant et se coince dans les murs.
  box("Sol du vestibule", -21.6, -14.4, 26.5, 34.8, .3, -.3, floor);
  box("Sol de la salle", 14.4, 21.6, -34.8, -26.5, .3, -.3, floor);
  // Vestibule nord (entrée, case [0,0]).
  box("Vestibule ouest", -21.6, -20.8, 19.9, 34.8); box("Vestibule raccord", -21.6, -20.0, 19.6, 20.4);
  box("Vestibule est", -15.2, -14.4, 19.9, 34.8); box("Vestibule fond", -21.6, -14.4, 34, 34.8);
  // Salle sud (orbe, case [9,9]).
  box("Salle ouest", 14.4, 15.2, -34.8, -19.9); box("Salle est", 20.8, 21.6, -34.8, -19.9);
  box("Salle raccord", 20.0, 21.6, -20.4, -19.6); box("Salle fond", 14.4, 21.6, -34.8, -34);
  // Sorties : un passage lumineux vers le jour, encadré de piliers.
  const daylight = new StandardMaterial("Lumière du jour", scene);
  daylight.emissiveColor = new Color3(1, .86, .62); daylight.disableLighting = true;
  for (const exit of EXITS) {
    const dir = exit.facing === 0 ? -1 : 1;
    const glow = CreatePlane("Sortie de la grotte", { width: 2.6, height: 2.9 }, scene);
    glow.position = local(exit.x, 1.45, exit.z - dir * .05);
    glow.rotation.y = exit.facing; glow.material = daylight; glow.isPickable = false;
    created.push(glow);
    for (const side of [-1, 1]) box("Pilier de sortie", exit.x + side * 1.5 - .25, exit.x + side * 1.5 + .25, exit.z + dir * .1 - .3, exit.z + dir * .1 + .3, 3.4);
    box("Linteau de sortie", exit.x - 1.75, exit.x + 1.75, exit.z + dir * .1 - .3, exit.z + dir * .1 + .3, .5, 2.9);
    const light = new PointLight("Jour de la sortie", local(exit.x, 2, exit.z + dir * 1.2), scene);
    light.diffuse = new Color3(1, .82, .55); light.intensity = 3; light.range = 12;
  }
}

/** Charge maze.glb sous le désert et prépare portes, lumières et collisions. */
export async function loadMaze(scene: Scene, fx: MazeFx) {
  const previousLights = scene.lights.slice();
  const previousCameras = scene.cameras.slice();
  const result = await ImportMeshAsync(MAZE_PATH, scene);
  for (const group of result.animationGroups) { group.stop(); group.dispose(); }
  const root = result.meshes[0]!;
  root.position.copyFrom(MAZE_OFFSET);
  const meshes: AbstractMesh[] = [];
  for (const mesh of result.meshes) {
    mesh.computeWorldMatrix(true);
    if (!mesh.getTotalVertices()) continue;
    meshes.push(mesh);
    mesh.checkCollisions = !/flame|globe|orb|handles|stalactites|crystals/i.test(mesh.name);
    mesh.receiveShadows = false;
    const material = mesh.material as (Material & { maxSimultaneousLights?: number }) | null;
    if (material && "maxSimultaneousLights" in material) material.maxSimultaneousLights = 6;
  }
  const nodes = [...result.transformNodes, ...result.meshes] as TransformNode[];
  const doors: Door[] = result.transformNodes.filter(n => /^DOOR_\d+_hinge$/.test(n.name)).sort((a, b) => a.name.localeCompare(b.name)).map((hinge, i) => {
    const data = extras(hinge);
    const rest = (hinge.rotationQuaternion ?? Quaternion.FromEulerVector(hinge.rotation)).toEulerAngles().y;
    hinge.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), rest);
    const leaf = hinge.getChildMeshes().find(m => /leaf/i.test(m.name));
    leaf?.computeWorldMatrix(true);
    const center = leaf?.getBoundingInfo().boundingBox.centerWorld.clone() ?? hinge.getAbsolutePosition().clone();
    return {
      name: hinge.name, hinge, rest, angle: (Number(data.open_angle_deg) || 95) * Math.PI / 180,
      onPath: data.on_solution_path !== false, center, progress: 0, opening: false, effect: EFFECTS[i % EFFECTS.length]!,
    };
  });
  // Les portes bougent : seules les pièces fixes gèlent leur matrice.
  const moving = new Set(doors.flatMap(d => d.hinge.getChildMeshes()));
  const orb = nodes.find(n => n.name === "PROP_goal_orb");
  for (const mesh of meshes) if (!moving.has(mesh) && mesh !== orb) mesh.freezeWorldMatrix();

  // 39 lumières dans le modèle : on garde l'ambiance, l'orbe et l'entrée ; braseros et cristaux brillent déjà par leur matière.
  const kept: Light[] = [];
  for (const light of result.lights) {
    if (/brazier|crystal|fill_sky|key_sun/i.test(light.name)) { light.setEnabled(false); continue; }
    // Intensités du modèle en candelas, trop fortes avec l'exposition du jeu : ramenées à une lueur de lanterne.
    if (light instanceof PointLight) light.intensity *= .045;
    kept.push(light);
  }
  const hemi = new HemisphericLight("Grotte diffuse", Vector3.Up(), scene);
  hemi.diffuse = new Color3(1, .78, .55); hemi.groundColor = new Color3(.2, .15, .12); hemi.intensity = HEMI_INTENSITY;
  const created: AbstractMesh[] = [];
  buildCorridors(scene, scene.getMaterialByName("MAT_wall_stone"), meshes.find(m => m.name === "MAZE_floor")?.material ?? null, created);
  const mazeMeshes = [...meshes, ...created];
  const mazeLights = [...kept, hemi, ...scene.lights.filter(l => l.name === "Jour de la sortie")];
  for (const light of mazeLights) light.includedOnlyMeshes = mazeMeshes;
  for (const light of previousLights) light.excludedMeshes.push(...mazeMeshes);
  for (const mesh of created) mesh.freezeWorldMatrix();
  // Caméras du fichier (plans de présentation) : inutiles en jeu.
  for (const camera of scene.cameras.filter(c => !previousCameras.includes(c))) camera.dispose();
  const maze = new Maze(scene, [root, ...created], doors, orb, hemi, kept, mazeLights, fx);
  maze.setActive(false);
  return maze;
}
