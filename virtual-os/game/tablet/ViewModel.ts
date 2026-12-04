import { Vector3, Quaternion } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import type { Scene } from "@babylonjs/core/scene";
import { tabletConfig } from "../config";
import { projectScreen } from "./Presentation";

function smooth(t: number) { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }
function material(scene: Scene,name: string,color: string) {
  const m = new StandardMaterial(name,scene); m.diffuseColor = Color3.FromHexString(color); m.specularColor.setAll(.18); return m;
}
export class EquipmentMount extends TransformNode {
  attach(mesh: TransformNode) {
    mesh.parent = this;
    for (const child of mesh.getChildMeshes()) { child.renderingGroupId = 2; child.isPickable = false; }
  }
}
export async function makeViewModel(scene: Scene,camera: Camera,host: HTMLElement) {
  const rig = new EquipmentMount("Équipement FPS",scene); rig.parent = camera;
  const model = new TransformNode("Tablette et mains",scene);
  const graphite = material(scene,"Coque graphite","#343b35"), sleeve = material(scene,"Manches","#405c53"),
    glove = material(scene,"Gants de terrain","#aa8256"), rubber = material(scene,"Caoutchouc","#151e1c");
  function box(name: string,w:number,h:number,d:number,x:number,y:number,z:number,mat: StandardMaterial) {
    const m = CreateBox(name,{width:w,height:h,depth:d},scene); m.parent = model; m.position.set(x,y,z); m.material = mat; return m;
  }
  function ellipsoid(name: string,size: Vector3,pos: Vector3,mat: StandardMaterial) {
    const m = CreateSphere(name,{diameter:1,segments:10},scene);
    m.parent = model; m.scaling.copyFrom(size); m.position.copyFrom(pos); m.material = mat; return m;
  }
  let screen: AbstractMesh;
  const width = .30, height = .19;
  if (tabletConfig.modelPath) {
    const imported = await ImportMeshAsync(tabletConfig.modelPath,scene);
    const panel = imported.meshes.find(m => m.name === tabletConfig.screenMeshName && m.getTotalVertices());
    if (!panel) throw new Error("Dalle introuvable dans le modèle de tablette.");
    // Ramène la face locale XY du modèle dans le repère du support, quelle que soit sa hiérarchie.
    const normalize = new TransformNode("Calage de la dalle",scene);
    const inverse = panel.computeWorldMatrix(true).clone().invert();
    normalize.rotationQuaternion = Quaternion.Identity();
    inverse.decompose(normalize.scaling,normalize.rotationQuaternion,normalize.position);
    for (const node of [...imported.meshes,...imported.transformNodes]) if (!node.parent) node.parent = normalize;
    const frame = new TransformNode("Format tablette",scene); frame.parent = model; normalize.parent = frame;
    const bounds = panel.getBoundingInfo().boundingBox;
    frame.scaling.set(width/(2*bounds.extendSize.x),height/(2*bounds.extendSize.y),width/(2*bounds.extendSize.x));
    frame.position.copyFrom(bounds.center.multiply(frame.scaling).negate());
    frame.position.z = -bounds.maximum.z*frame.scaling.z;
    screen = panel;
  } else {
    box("Coque",.327,.216,.013,0,0,-.009,graphite);
    box("Bordure",.317,.206,.003,0,0,-.003,rubber);
    screen = box(tabletConfig.screenMeshName,width,height,.001,0,0,-.0005,rubber);
    box("Bouton de veille",.027,.004,.006,.102,.109,-.008,graphite);
  }
  for (const side of [-1,1]) {
    const x = side*.161;
    const arm = ellipsoid("Avant-bras",new Vector3(.076,.29,.088),new Vector3(x+side*.029,-.201,.048),sleeve);
    arm.rotation.x = -.52; arm.rotation.z = side*.21;
    ellipsoid("Paume",new Vector3(.061,.098,.052),new Vector3(x,-.084,-.006),glove);
    for (let i=0;i<4;i++) ellipsoid("Doigt",new Vector3(.031,.017,.031),new Vector3(x+side*.004,-.055-i*.017,.001),glove);
    const thumb = ellipsoid("Pouce",new Vector3(.024,.068,.025),new Vector3(x-side*.012,-.066,.013),glove);
    thumb.rotation.z = -side*.36;
  }
  rig.attach(model); rig.setEnabled(false);
  return {
    draw(t: number) {
      rig.setEnabled(t>0 && t<1);
      host.style.opacity = t>0 ? "1" : "0";
      host.style.visibility = t>0 ? "visible" : "hidden";
      if (t===0) return;
      if (t===1) { host.style.transform = "none"; return; }
      const lift = smooth(t/.49), enter = smooth((t-.52)/.48);
      const depth = .46-.27*enter;
      rig.position.set((1-lift)*.13,-.51*(1-lift)-.035*(1-enter),-depth);
      rig.rotation.set(-.65*(1-lift)-.16*(1-enter),-.12*(1-lift),-.11*(1-lift));
      const viewHeight = 2*depth*Math.tan(camera.fov/2);
      rig.scaling.set(1+(viewHeight*host.clientWidth/host.clientHeight/width-1)*enter,1+(viewHeight/height-1)*enter,1);
      rig.computeWorldMatrix(true); model.computeWorldMatrix(true);
      projectScreen(host,screen,camera);
    }
  };
}
