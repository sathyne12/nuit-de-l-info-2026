import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Ray } from "@babylonjs/core/Culling/ray";
import "@babylonjs/core/Collisions/collisionCoordinator";
import type { Scene } from "@babylonjs/core/scene";
import type { Input } from "../input/Input";
import { physics as p } from "../config";
import { constrainToMap } from "../world/Boundary";
import { groundAt, type World } from "../world/World";
import type { MapBounds } from "@/applications/gps/types";

/** Zone où le joueur évolue : le désert ou le labyrinthe de la grotte. */
export interface PlayArea { min: Vector3; max: Vector3; bounds: MapBounds; spawn: Vector3 }

const clearanceOffsets = [[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75]] as const;

export class Player {
  readonly body: Mesh;
  private velocity = Vector3.Zero();
  grounded = false;
  crouched = false;
  private jumpQueued = false;
  private accumulator = 0;
  get speed() { return Math.hypot(this.velocity.x,this.velocity.z); }
  get position() { return this.body.position; }
  get height() { return 2 * this.body.ellipsoid.y; }
  area: PlayArea;

  constructor(private scene: Scene, world: World) {
    this.area = world;
    this.body = new Mesh("Volume joueur",scene);
    this.body.isPickable = false; this.body.isVisible = false;
    this.body.ellipsoid.set(p.radius,p.height/2,p.radius);
    this.body.ellipsoidOffset.y = p.height/2;
    this.respawn();
  }
  teleport(pos: Vector3) {
    this.body.position.copyFrom(pos); this.body.computeWorldMatrix(true);
    this.velocity.setAll(0); this.grounded = false; this.accumulator = 0; this.jumpQueued = false;
  }
  respawn() { this.teleport(this.area.spawn.add(new Vector3(0,.035,0))); }
  jump() { if (this.grounded) this.jumpQueued = true; }
  stop() { this.velocity.x = this.velocity.z = 0; this.jumpQueued = false; this.accumulator = 0; }
  tick(dt: number,input: Input,yaw: number) {
    this.accumulator += Math.min(dt,.10);
    while (this.accumulator >= p.fixedStep) {
      this.accumulator -= p.fixedStep;
      this.step(p.fixedStep,input,yaw);
    }
  }
  private step(dt: number,input: Input,yaw: number) {
    const pos = this.position;
    const {min,max} = this.area;
    if (pos.y < min.y-7 || pos.x < min.x-1 || pos.x > max.x+1 || pos.z < min.z-1 || pos.z > max.z+1) {
      this.respawn(); return;
    }
    const low = input.down("crouch") || (this.crouched && !this.hasHeadroom());
    this.crouched = low;
    this.body.ellipsoid.y = this.body.ellipsoidOffset.y = (low ? p.crouchHeight : p.height)/2;
    const stride = low || input.down("slow") ? p.slow : input.down("sprint") ? p.run : p.walk;
    const side = input.axis("right","left"), forward = input.axis("forward","back");
    const scale = stride / Math.max(1,Math.hypot(side,forward));
    const dx = (side*Math.cos(yaw)-forward*Math.sin(yaw))*scale - this.velocity.x;
    const dz = (-side*Math.sin(yaw)-forward*Math.cos(yaw))*scale - this.velocity.z;
    const acceleration = this.grounded ? (side || forward ? p.acceleration : p.braking) : p.airAcceleration;
    const fraction = Math.min(1,acceleration*dt / Math.max(.001,Math.hypot(dx,dz)));
    this.velocity.x += dx*fraction; this.velocity.z += dz*fraction;
    if (this.jumpQueued && this.grounded) { this.velocity.y = p.jumpSpeed; this.grounded = false; }
    this.jumpQueued = false;
    this.velocity.y += p.gravity*dt;
    const wasGrounded = this.grounded;
    const before = pos.clone();
    const next = pos.add(this.velocity.scale(dt));
    constrainToMap(next,this.area.bounds,p.radius);
    const displacement = next.subtract(pos);
    this.move(displacement);
    const requested = Math.hypot(displacement.x, displacement.z);
    const actual = Math.hypot(pos.x - before.x, pos.z - before.z);
    if (wasGrounded && this.velocity.y <= 0 && requested > .005 && actual < requested * .55) {
      this.tryStep(before, displacement, actual);
    }

    if (this.velocity.y > 0 && pos.y - before.y < this.velocity.y * dt * .25) this.velocity.y = 0;
    const rise = .045;
    const drop = wasGrounded ? .14 : .035;
    const floor = this.velocity.y <= 0 ? this.walkableFloor(pos, rise, drop) : undefined;
    this.grounded = !!floor;
    if (floor) {
      pos.y = floor.y + .012;
      this.velocity.y = 0;
      this.body.computeWorldMatrix(true);
    }
  }

  private move(delta: Vector3) {
    this.body.moveWithCollisions(delta);
    constrainToMap(this.position, this.area.bounds, p.radius);
    this.body.computeWorldMatrix(true);
  }

  private hasHeadroom() {
    return clearanceOffsets.every(([dx,dz]) => {
      const start = this.position.add(new Vector3(dx * p.radius, p.crouchHeight - .07, dz * p.radius));
      const ray = new Ray(start, Vector3.Up(), p.height - p.crouchHeight + .09);
      return !this.scene.pickWithRay(ray, mesh => mesh.checkCollisions && mesh.isEnabled())?.hit;
    });
  }

  private walkableFloor(pos: Vector3, rise: number, drop: number) {
    const hit = groundAt(this.scene,pos.x,pos.y + rise,pos.z,rise + drop);
    const normal = hit?.getNormal(true,false);
    return hit?.pickedPoint && normal && Math.abs(normal.y) >= Math.cos(p.maxSlope) ? hit.pickedPoint : undefined;
  }

  private tryStep(start: Vector3, displacement: Vector3, previousDistance: number) {
    const pos = this.position;
    const backup = pos.clone();
    pos.copyFrom(start);
    this.body.computeWorldMatrix(true);
    this.move(new Vector3(0,p.stepHeight,0));
    if (pos.y - start.y >= p.stepHeight - .025) {
      this.move(new Vector3(displacement.x,0,displacement.z));
      const floor = this.walkableFloor(pos,.025,p.stepHeight + .06);
      if (floor && floor.y <= start.y + p.stepHeight &&
        Math.hypot(pos.x-start.x,pos.z-start.z) > previousDistance + .005) {
        this.move(new Vector3(0,Math.min(0,floor.y + .012 - pos.y),0));
        return;
      }
    }
    pos.copyFrom(backup);
    this.body.computeWorldMatrix(true);
  }
}
