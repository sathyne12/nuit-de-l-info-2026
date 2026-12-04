import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Ray } from "@babylonjs/core/Culling/ray";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import "@babylonjs/core/Meshes/instancedMesh";
import "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Weather } from "./Weather";
import { makeBoundary } from "./Boundary";
import { worldConfig } from "../config";

type Tile = { positions: number[]; indices: number[]; lookup: Map<number, number> };

// Le terrain original garde un seul draw call. Les requêtes physiques ne visitent
// que les triangles des tuiles dont la boîte intersecte le joueur ou le rayon.
function tileCollider(source: Mesh) {
  const pos = source.getVerticesData(VertexBuffer.PositionKind), faces = source.getIndices();
  if (!pos || !faces) return;
  const tiles = new Map<string, Tile>(), mat = source.computeWorldMatrix(true);
  for (let i = 0; i < faces.length; i += 3) {
    const first = faces[i]! * 3;
    const key = Math.floor(pos[first]! / 16) + "/" + Math.floor(pos[first + 2]! / 16);
    let tile = tiles.get(key);
    if (!tile) { tile = { positions: [], indices: [], lookup: new Map() }; tiles.set(key, tile); }
    for (let k = i; k < i + 3; k++) {
      const index = faces[k]!;
      let local = tile.lookup.get(index);
      if (local === undefined) {
        local = tile.positions.length / 3;
        tile.lookup.set(index, local);
        const point = Vector3.TransformCoordinates(Vector3.FromArray(pos, index * 3), mat);
        tile.positions.push(point.x, point.y, point.z);
      }
      tile.indices.push(local);
    }
  }
  for (const [key, tile] of tiles) {
    const mesh = new Mesh("Sol " + key, source.getScene());
    const geom = new VertexData();
    geom.positions = tile.positions; geom.indices = tile.indices; geom.applyToMesh(mesh);
    mesh.isVisible = false; mesh.checkCollisions = true;
    mesh.freezeWorldMatrix();
  }
}

export function groundAt(scene: Scene, x: number, y: number, z: number, range: number) {
  return scene.pickWithRay(new Ray(new Vector3(x,y,z), Vector3.Down(), range), m => m.checkCollisions && m.isEnabled());
}

function createSky(scene: Scene) {
  const sky = CreateSphere("Ciel", { diameter: 900, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  sky.infiniteDistance = true; sky.isPickable = false;
  const shader = new ShaderMaterial("Atmosphère", scene, {
    vertexSource: 'precision highp float; attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 dir; void main(){dir=position;gl_Position=worldViewProjection*vec4(position,1.);}',
    fragmentSource: `precision highp float; varying vec3 dir;
      uniform float daylight, storm, seconds; uniform vec3 sunDirection, horizon;
      void main(){
        vec3 n=normalize(dir); float h=max(n.y,0.);
        vec3 day=mix(horizon,vec3(.22,.49,.66),smoothstep(0.,.65,h));
        vec3 night=mix(horizon,vec3(.019,.028,.083),smoothstep(0.,.45,h));
        vec2 cell=floor(n.xz*360.); float seed=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        float star=step(.995,seed)*(1.-smoothstep(.06,.22,length(fract(n.xz*360.)-.5)));
        night+=vec3(.62,.72,1.)*star*smoothstep(.02,.2,h);
        float sun=max(dot(n,sunDirection),0.), moon=max(dot(n,-sunDirection),0.);
        day+=vec3(.24,.16,.07)*pow(sun,18.)+vec3(.52,.46,.31)*smoothstep(.9992,.9996,sun);
        night+=vec3(.59,.68,.85)*smoothstep(.9989,.9995,moon);
        vec3 sky=mix(night,day,daylight);
        float gust=sin(n.x*27.+n.y*50.+n.z*13.+seconds*1.7)*.5+.5;
        sky=mix(sky,horizon*(.86+.25*gust),storm*(.69+.24*gust));
        gl_FragColor=vec4(sky,1.);
      }`,
  }, { attributes: ["position"], uniforms: ["worldViewProjection","daylight","storm","seconds","sunDirection","horizon"] });
  shader.backFaceCulling = false; shader.disableDepthWrite = true; sky.material = shader;
  return shader;
}

export async function loadWorld(scene: Scene, progress: (fraction: number) => void) {
  const result = await ImportMeshAsync(worldConfig.mapPath, scene, { onProgress: e => {
    if (e.lengthComputable && e.total) progress(e.loaded / e.total);
  } });
  if (scene.isDisposed) throw new Error("Chargement interrompu.");
  scene.useRightHandedSystem = true;
  scene.collisionsEnabled = true;
  const dedicated = result.meshes.filter(m => worldConfig.collider.test(m.name));
  const solids = new Set(dedicated);
  for (const mesh of result.meshes) {
    if (!mesh.getTotalVertices()) continue;
    if (worldConfig.ignore.test(mesh.name)) { mesh.setEnabled(false); continue; }
    mesh.computeWorldMatrix(true);
    mesh.receiveShadows = true;
    mesh.checkCollisions = dedicated.length > 0 ? solids.has(mesh) : !worldConfig.decoration.test(mesh.name);
    if (solids.has(mesh)) mesh.isVisible = false;
    if (mesh instanceof Mesh && mesh.checkCollisions && mesh.getTotalVertices() > 20000) {
      tileCollider(mesh); mesh.checkCollisions = false;
    }
    mesh.freezeWorldMatrix();
  }
  scene.clearColor = new Color4(.86,.8,.67,1);
  scene.fogMode = Scene.FOGMODE_EXP2; scene.fogColor = new Color3(.90,.80,.65); scene.fogDensity = worldConfig.fogDensity;
  scene.imageProcessingConfiguration.exposure = worldConfig.exposure;
  for (const light of result.lights) if (light instanceof DirectionalLight) light.setEnabled(false);
  const sun = new DirectionalLight("Soleil jeu", new Vector3(.55,-.58,.65).normalize(), scene);
  sun.position = new Vector3(-80,110,-95); sun.intensity = worldConfig.sunIntensity;
  sun.diffuse = new Color3(1,.89,.73);
  const ambient = new HemisphericLight("Ciel diffus", Vector3.Up(), scene);
  ambient.groundColor = new Color3(.45,.32,.21); ambient.intensity = worldConfig.ambientIntensity;
  const shadows = new ShadowGenerator(2048, sun);
  shadows.usePercentageCloserFiltering = true; shadows.bias = .0008; shadows.normalBias = .035;
  for (const m of result.meshes) if (m.isVisible && m.getTotalVertices() && /^(PALM_mesh|CAVE_|ROCK_|VEG_oasis)/.test(m.name)) shadows.addShadowCaster(m,false);
  const sky = createSky(scene);
  const marker = [...result.transformNodes, ...result.meshes].find(m => worldConfig.spawnMarker.test(m.name));
  const anchor = marker ? Vector3.TransformCoordinates(Vector3.Zero(),marker.computeWorldMatrix(true)) : new Vector3(worldConfig.spawn.x,0,worldConfig.spawn.z);
  const meshBoxes = result.meshes.filter(m => m.getTotalVertices() && m.isEnabled()).map(m => m.getBoundingInfo().boundingBox);
  const min = meshBoxes.reduce((a,b) => Vector3.Minimize(a,b.minimumWorld),new Vector3(Infinity,Infinity,Infinity));
  const max = meshBoxes.reduce((a,b) => Vector3.Maximize(a,b.maximumWorld),new Vector3(-Infinity,-Infinity,-Infinity));
  const surface = groundAt(scene,anchor.x,marker ? anchor.y+2 : max.y+5,anchor.z,max.y-min.y+20);
  if (!surface?.pickedPoint && !marker) throw new Error("Point de départ hors du sol. Vérifiez la configuration de la carte.");
  const spawn = surface?.pickedPoint?.clone() ?? anchor.clone();
  const heading = marker ? Vector3.TransformNormal(new Vector3(0,0,-1), marker.getWorldMatrix()) : new Vector3(0,0,-1);
  const terrain = result.meshes.find(m => m.name === worldConfig.ground && m.getTotalVertices());
  const extent = terrain?.getBoundingInfo().boundingBox;
  const lower = extent?.minimumWorld ?? min, upper = extent?.maximumWorld ?? max;
  const bounds = { minX:lower.x, maxX:upper.x, minZ:lower.z, maxZ:upper.z };
  const border = makeBoundary(scene,bounds,min.y-8,max.y+80);
  const shadowMap = shadows.getShadowMap();
  if (shadowMap) shadowMap.refreshRate = 0;
  const weather = new Weather(scene,sun,ambient,sky,shadows);
  return { weather, bounds, border, spawn, yaw: marker ? Math.atan2(-heading.x,-heading.z) : worldConfig.spawn.yaw, min, max, shadows, meshes: result.meshes };
}
export type World = Awaited<ReturnType<typeof loadWorld>>;
