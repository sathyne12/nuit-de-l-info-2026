import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { Player } from "./Player";
import { settings, worldConfig } from "../config";

export class View {
  readonly camera: FreeCamera;
  yaw = 0;
  pitch = 0;
  /** Effets du labyrinthe : secousse (m), roulis (rad) et champ de vision ajouté (°). */
  shake = 0;
  roll = 0;
  fovBoost = 0;
  private phase = 0;
  private eye = 1.65;
  constructor(scene: Scene) {
    this.camera = new FreeCamera("Exploration",new Vector3(-31,17,35),scene);
    this.camera.minZ = .025; this.camera.maxZ = worldConfig.viewDistance;
    this.camera.inputs.clear();
    this.camera.setTarget(new Vector3(29,2,-23));
  }
  look(dx: number,dy: number) {
    this.yaw -= dx*.0019*settings.sensitivity;
    this.pitch = Math.max(-1.48,Math.min(1.48,this.pitch + dy*.0019*settings.sensitivity));
  }
  follow(player: Player,dt: number) {
    const smooth = 1-Math.exp(-dt*12);
    this.phase += player.speed*dt*2.3;
    this.eye += (player.height-.13-this.eye)*smooth;
    const bob = settings.motion && player.grounded ? .019*Math.min(1,player.speed/3)*Math.sin(this.phase) : 0;
    this.camera.position.copyFrom(player.position);
    this.camera.position.y += this.eye+bob;
    if (this.shake > 0 && settings.motion) {
      this.camera.position.x += (Math.random()-.5)*this.shake;
      this.camera.position.y += (Math.random()-.5)*this.shake;
      this.camera.position.z += (Math.random()-.5)*this.shake;
    }
    const boost = settings.motion ? Math.max(0,player.speed-3.8)*1.3 : 0;
    this.camera.fov += ((settings.fov+boost+this.fovBoost)*Math.PI/180-this.camera.fov)*smooth;
    // FreeCamera en repère droit utilise -Z comme direction avant.
    this.camera.rotation.set(-this.pitch,this.yaw,settings.motion ? this.roll : 0);
    this.camera.getViewMatrix(true);
  }
}
