import type { Engine } from "@babylonjs/core/Engines/engine";
import type { Scene } from "@babylonjs/core/scene";
import type { Quality } from "../config";

const presets = { Low: [.7,0], Medium: [1,1], High: [1.35,1], Ultra: [2,1] } as const;
type Level = keyof typeof presets;
export class Graphics {
  private auto: Level = "High";
  private seconds = 0;
  private frames = 0;
  private warmWindows = 0;
  current: Quality = "Auto";
  constructor(private engine: Engine,private scene: Scene) { this.set("Auto"); }
  set(quality: Quality) {
    this.current = quality;
    const [density,shadow] = presets[quality === "Auto" ? this.auto : quality];
    this.engine.setHardwareScalingLevel(1/Math.min(window.devicePixelRatio || 1,density));
    this.scene.shadowsEnabled = !!shadow;
    this.seconds = this.frames = this.warmWindows = 0;
  }
  sample(dt: number) {
    if (this.current !== "Auto") return;
    this.seconds += dt; this.frames++;
    if (this.seconds < 5) return;
    const fps = this.frames/this.seconds;
    this.warmWindows = fps > 57 ? this.warmWindows+1 : 0;
    this.seconds = this.frames = 0;
    const levels: Level[] = ["Low","Medium","High"];
    const i = levels.indexOf(this.auto);
    const next = fps < 38 ? Math.max(0,i-1) : this.warmWindows >= 4 ? Math.min(2,i+1) : i;
    if (i !== next) { this.auto = levels[next]!; this.set("Auto"); }
  }
}
