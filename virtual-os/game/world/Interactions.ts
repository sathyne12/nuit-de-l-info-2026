import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { GameNotificationPayload } from "@/core/types/bridge";
import { bindings } from "../input/Input";

export interface Interaction {
  id: string; name: string; label: string; range: number;
  matches: (mesh: AbstractMesh) => boolean;
  properties: Record<string,string>;
  run: (notify: (n: GameNotificationPayload) => void) => void;
}
export const objects: Interaction[] = [{
  id: "palmier-rive-sud", name: "Palmier de la rive sud", label: "Observer le palmier", range: 4.5,
  matches: m => m.name === "PALM_mesh_C" && m.parent?.name === "VEG_palm_07",
  properties: { secteur: "Rive sud" },
  run: notify => notify({ title: "Palmier de la rive sud", message: "Observation enregistrée sur la tablette.", type: "success" }),
}];

export class Interactions {
  current?: Interaction;
  private registered = new Map<number,Interaction>();
  constructor(private scene: Scene, meshes: AbstractMesh[]) {
    for (const mesh of meshes) {
      const item = objects.find(obj => obj.matches(mesh));
      if (item) this.registered.set(mesh.uniqueId,item);
    }
  }
  get available() { return [...new Set(this.registered.values())].map(({id,name,properties}) => ({id,name,properties})); }
  inspect(camera: FreeCamera) {
    const range = Math.max(0,...objects.map(o => o.range));
    const hit = this.scene.pickWithRay(camera.getForwardRay(range),m => m.isEnabled() && (m.checkCollisions || this.registered.has(m.uniqueId)));
    const obj = hit?.pickedMesh && this.registered.get(hit.pickedMesh.uniqueId);
    this.current = obj && hit.distance <= obj.range ? obj : undefined;
    return this.current ? bindings.interact[0]?.replace("Key","") + "  ·  " + this.current.label : "";
  }
}
