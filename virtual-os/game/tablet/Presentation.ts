import { Vector3, Matrix } from "@babylonjs/core/Maths/math.vector";
import { Viewport } from "@babylonjs/core/Maths/math.viewport";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";

// Homographie du rectangle DOM vers les quatre coins de la dalle, en pixels CSS.
// Les termes g/h conservent le raccourcissement perspectif pendant la rotation.
export function projectScreen(host: HTMLElement, screen: AbstractMesh, camera: Camera) {
  const width = host.clientWidth, height = host.clientHeight;
  if (!width || !height) return;
  const box = screen.getBoundingInfo().boundingBox;
  const {minimum: lo, maximum: hi} = box;
  const viewport = new Viewport(0,0,width,height);
  const transform = camera.getViewMatrix().multiply(camera.getProjectionMatrix());
  const world = screen.computeWorldMatrix(true);
  const project = (x:number,y:number) => Vector3.Project(new Vector3(x,y,hi.z),world,transform,viewport);
  const a = project(lo.x,hi.y), b = project(hi.x,hi.y), c = project(hi.x,lo.y), d = project(lo.x,lo.y);
  const bx = b.x-c.x, by = b.y-c.y, dx = d.x-c.x, dy = d.y-c.y;
  const ex = a.x-b.x+c.x-d.x, ey = a.y-b.y+c.y-d.y;
  const det = bx*dy-dx*by;
  if (Math.abs(det)<.00001) return;
  const g = (ex*dy-dx*ey)/det, h = (bx*ey-ex*by)/det;
  const matrix = Matrix.FromValues(
    (b.x-a.x+g*b.x)/width,(b.y-a.y+g*b.y)/width,0,g/width,
    (d.x-a.x+h*d.x)/height,(d.y-a.y+h*d.y)/height,0,h/height,
    0,0,1,0,a.x,a.y,0,1,
  );
  host.style.transform = "matrix3d("+Array.from(matrix.m).join(",")+")";
}
