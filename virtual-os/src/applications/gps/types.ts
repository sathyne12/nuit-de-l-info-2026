export interface MapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type GPSMap = {
  name: string;
  image: string;
  bounds: MapBounds;
};

declare module "@/core/types/bridge" {
  interface GameToOSEventMap {
    "gps:map": GPSMap;
    "gps:error": { message: string };
  }
  interface OSToGameEventMap {
    "gps:request": Record<string, never>;
  }
}
