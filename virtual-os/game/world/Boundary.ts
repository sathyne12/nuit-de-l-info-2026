import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { MapBounds } from "@/applications/gps/types";

export function constrainToMap(p: Vector3,b: MapBounds,radius: number) {
  p.x = Math.min(b.maxX-radius,Math.max(b.minX+radius,p.x));
  p.z = Math.min(b.maxZ-radius,Math.max(b.minZ+radius,p.z));
}

export function makeBoundary(scene: Scene,b: MapBounds,bottom: number,top: number) {
  const mesh = new Mesh("Bordure du monde",scene);
  const corners = [[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
  const positions: number[] = [], indices: number[] = [];
  for (const [x,z] of corners) positions.push(x!,bottom,z!,x!,top,z!);
  for (let i=0;i<4;i++) {
    const a=2*i,c=2*((i+1)%4);
    indices.push(a,c,a+1,a+1,c,c+1);
  }
  const data = new VertexData(); data.positions=positions;data.indices=indices;data.applyToMesh(mesh);
  const mat = new ShaderMaterial("Bandes de la bordure",scene,{
    vertexSource: `precision highp float; attribute vec3 position; uniform mat4 worldViewProjection;
      varying vec3 pos; void main(){pos=position;gl_Position=worldViewProjection*vec4(position,1.);}`,
    fragmentSource: `precision highp float; uniform vec3 observer; uniform float seconds; varying vec3 pos;
      void main(){float distanceXZ=length(pos.xz-observer.xz);float fade=1.-smoothstep(3.,25.,distanceXZ);
        float stripe=step(.49,fract((pos.x+pos.z+pos.y)*.86-seconds*.52));
        gl_FragColor=vec4(mix(vec3(.12,.48,.92),vec3(.23,.78,1.),stripe),fade*(.085+.43*stripe));}`,
  },{attributes:["position"],uniforms:["worldViewProjection","observer","seconds"],needAlphaBlending:true});
  mat.backFaceCulling=false;mat.disableDepthWrite=true;mesh.material=mat;mesh.isPickable=false;
  mesh.freezeWorldMatrix(); mesh.setEnabled(false);
  return (pos: Vector3, time: number) => {
    const distance=Math.min(pos.x-b.minX,b.maxX-pos.x,pos.z-b.minZ,b.maxZ-pos.z);
    const near=distance<25;
    mesh.setEnabled(near);
    if (near) {mat.setVector3("observer",pos);mat.setFloat("seconds",time);}
  };
}
