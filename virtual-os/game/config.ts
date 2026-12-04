export const worldConfig = {
  mapPath: import.meta.env.VITE_MAP_PATH || "/maps/desert.glb",
  name: "Desert Oasis",
  spawnMarker: /^(player[_-]?spawn|spawn)([_-].*)?$/i,
  // Centre de PATH_main, quelques mètres après l’entrée ouest, face à l’oasis. Les coordonnées sont celles du GLB (repère droit).
  spawn: { x: -194.46, z: 146.76, yaw: -1.03 },
  ground: "ENV_terrain",
  collider: /^(COL(?:LIDER|LISION)?[_-])/i,
  ignore: /cutter|_guide$/i,
  decoration: /_flame$|^VEG_(dry|oasis)|^PALM_mesh_\w_\d$/,
  viewDistance: 650,
  fogDensity: 0.0032,
  exposure: 1.05,
  sunIntensity: 2.45,
  ambientIntensity: 0.95,
};

export const physics = {
  gravity: -15, jumpSpeed: 5.7, walk: 3.8, run: 6.8, slow: 1.65,
  acceleration: 23, braking: 30, airAcceleration: 5,
  radius: 0.31, height: 1.78, crouchHeight: 1.12, stepHeight: 0.24,
  maxSlope: Math.PI / 3.2, fixedStep: 1 / 90,
};

export const tabletConfig = {
  modelPath: "" as string, screenMeshName: "TabletScreen",
  openDuration: 1.1, closeDuration: 0.87, allowMovementWhileOpen: false,
};

export const notificationConfig = { hud: true, sound: false, indicator: true };
export type Quality = "Auto" | "Low" | "Medium" | "High" | "Ultra";
export const settings = { quality: "Auto" as Quality, fov: 72, sensitivity: 1, motion: true };
