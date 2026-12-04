import type { ComponentType } from "react";

export type OSMode = "demo" | "game";
export type Unsubscribe = () => void;

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Rect extends Point, Size {}

export interface IconProps {
  size?: number | string;
  className?: string;
  strokeWidth?: number | string;
}
/** Toute icône compatible Lucide (ou composant SVG maison). */
export type IconComponent = ComponentType<IconProps>;
