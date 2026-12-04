import { Camera } from "@babylonjs/core/Cameras/camera";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
import type { Engine } from "@babylonjs/core/Engines/engine";
import type { Scene } from "@babylonjs/core/scene";
import type { GPSMap } from "@/applications/gps/types";
import { worldConfig } from "../config";
import type { World } from "./World";

export async function renderGpsMap(engine: Engine,scene: Scene,world: World): Promise<GPSMap> {
  const {bounds} = world, width=bounds.maxX-bounds.minX, depth=bounds.maxZ-bounds.minZ;
  const cam = new FreeCamera("GPS aérien",new Vector3((bounds.minX+bounds.maxX)/2,world.max.y+16,(bounds.minZ+bounds.maxZ)/2),scene);
  cam.inputs.clear(); cam.mode=Camera.ORTHOGRAPHIC_CAMERA;
  cam.orthoLeft=-width/2;cam.orthoRight=width/2;cam.orthoTop=depth/2;cam.orthoBottom=-depth/2;
  cam.minZ=.1;cam.maxZ=world.max.y-world.min.y+40;
  cam.rotation.x=-Math.PI/2;cam.updateUpVectorFromRotation=true;
  const scale=1024/Math.max(width,depth);
  try {
    const image=await CreateScreenshotUsingRenderTargetAsync(engine,cam,
      {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(depth*scale))},
      "image/png",1,false,undefined,false,false,true,undefined,texture=>{
        texture.renderList=world.meshes.filter(m=>m.isEnabled() && m.isVisible && m.getTotalVertices()>0);
      });
    if (!image.startsWith("data:image/")) throw new Error("Lecture de la carte impossible.");
    return {image,name:worldConfig.name,bounds};
  } finally {cam.dispose();}
}
