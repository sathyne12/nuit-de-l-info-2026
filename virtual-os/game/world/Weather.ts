import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import type { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { WeatherForecastSlot, WeatherMode } from "@/applications/meteo/types";
import { worldConfig } from "../config";
import type { IndoorFog } from "./Maze";

export class Weather {
  private hour = 9;
  private elapsed = 0;
  private storm = 0;
  private mode: WeatherMode = "auto";
  /** Sous terre (labyrinthe de la grotte) : brouillard de grotte à la place du ciel. */
  indoor: IndoorFog | null = null;
  private lastShadowHour = -1;
  private sunDirection = Vector3.Zero();
  private noon = new Color3(.90,.80,.65);
  private night = new Color3(.075,.105,.18);
  private sand = new Color3(.72,.49,.28);

  constructor(private scene: Scene, private sun: DirectionalLight, private ambient: HemisphericLight,
    private sky: ShaderMaterial, private shadows: ShadowGenerator) {
    this.tick(0);
  }

  snapshot() {
    const hour = this.hour;
    const phase = hour < 5 || hour >= 20 ? "Nuit" : hour < 7 ? "Aube" : hour < 18 ? "Jour" : "Crépuscule";
    // Distance où le brouillard (exponentiel au carré) laisse 5 % de contraste.
    const visibility = Math.sqrt(-Math.log(.05)) / this.scene.fogDensity;
    // Cycle automatique : tempête entre 150 s et 193 s, toutes les 260 s (voir tick).
    const cycle = this.elapsed % 260;
    const auto = this.mode === "auto", raging = cycle >= 150 && cycle < 193;
    const stormIn = auto && !raging ? (cycle < 150 ? 150 - cycle : 410 - cycle) : null;
    const stormEndsIn = auto && raging ? 193 - cycle : null;
    return { hour, phase, mode: this.mode, storm: this.storm, visibility, stormIn, stormEndsIn, forecast: this.forecast(12) };
  }

  /** Tempête prévue à l'instant `t` (secondes réelles depuis le début de la partie). */
  private stormAt(t: number) {
    if (this.mode !== "auto") return this.mode === "storm";
    const cycle = t % 260;
    return cycle >= 150 && cycle < 193;
  }

  /**
   * Prévisions heure par heure, déduites du cycle réel : 1 heure de jeu = 30 s réelles.
   * `storm` est la part de l'heure passée sous la tempête (0 à 1).
   */
  forecast(hours: number): WeatherForecastSlot[] {
    const first = Math.floor(this.hour) + 1;
    const start = this.elapsed + (first - this.hour) * 30;
    return Array.from({length: hours}, (_, i) => {
      let stormy = 0;
      for (let k = 0; k < 30; k++) stormy += Number(this.stormAt(start + i * 30 + k + .5));
      return { hour: (first + i) % 24, storm: stormy / 30 };
    });
  }

  set({mode, hour, nextStorm}: {mode?: WeatherMode; hour?: number; nextStorm?: boolean}) {
    if (mode === "auto" || mode === "clear" || mode === "storm") this.mode = mode;
    if (hour !== undefined && Number.isFinite(hour)) this.hour = ((hour % 24) + 24) % 24;
    // Triche : avance le cycle automatique jusqu'au début de la prochaine tempête.
    if (nextStorm && this.mode === "auto") {
      const cycle = this.elapsed % 260;
      if (cycle < 150 || cycle >= 193) this.elapsed += cycle < 150 ? 150 - cycle : 410 - cycle;
    }
    this.tick(0);
  }

  tick(dt: number) {
    this.elapsed += dt;
    this.hour = (this.hour + dt * 24 / 720) % 24;
    const storm = this.stormAt(this.elapsed);
    this.storm += (Number(storm) - this.storm) * (1 - Math.exp(-dt / 3));

    const angle = (this.hour - 6) * Math.PI / 12;
    this.sunDirection.set(-Math.cos(angle), Math.sin(angle), -.35).normalize();
    const light = Math.max(0, Math.min(1, (this.sunDirection.y + .12) / .62));
    this.sun.intensity = worldConfig.sunIntensity * light * (1 - this.storm * .83);
    this.ambient.intensity = (.21 + light * worldConfig.ambientIntensity) * (1 - this.storm * .37);
    Color3.LerpToRef(this.night, this.noon, light, this.scene.fogColor);
    Color3.LerpToRef(this.scene.fogColor, this.sand, this.storm * (.33 + .6 * light), this.scene.fogColor);
    this.scene.fogDensity = worldConfig.fogDensity + this.storm * .039;
    if (this.indoor) { this.scene.fogColor.copyFrom(this.indoor.color); this.scene.fogDensity = this.indoor.density; }
    this.sky.setFloat("daylight", light);
    this.sky.setFloat("storm", this.storm);
    this.sky.setFloat("seconds", this.elapsed);
    this.sky.setVector3("sunDirection", this.sunDirection);
    this.sky.setColor3("horizon", this.scene.fogColor);

    if (Math.abs(this.hour - this.lastShadowHour) >= .35) {
      this.lastShadowHour = this.hour;
      this.sunDirection.scaleToRef(-1, this.sun.direction);
      this.sunDirection.scaleToRef(140, this.sun.position);
      this.shadows.getShadowMap()?.resetRefreshCounter();
    }
  }
}
