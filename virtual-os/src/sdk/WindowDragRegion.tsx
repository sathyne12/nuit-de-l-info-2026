import type { HTMLAttributes } from "react";
import { useWindow } from "./hooks";

/** Zone de déplacement pour les fenêtres sans bordure (`window.frame: "none"`). */
export function WindowDragRegion({ children, style, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const { dragRegionProps } = useWindow();
  return (
    <div {...rest} {...dragRegionProps} style={{ touchAction: "none", ...style }}>
      {children}
    </div>
  );
}
