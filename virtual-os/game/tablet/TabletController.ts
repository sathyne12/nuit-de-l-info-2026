import type { TabletState as OSState } from "@/core/types/bridge";
import { tabletConfig } from "../config";

export type TabletState = OSState | "ENTERING_FULLSCREEN" | "EXITING_FULLSCREEN";
export const bridgeState = (state: TabletState): OSState =>
  state === "ENTERING_FULLSCREEN" || state === "EXITING_FULLSCREEN" ? "TABLET_3D" : state;

export class TabletController {
  state: TabletState = "CLOSED";
  progress = 0;
  rate = 1;
  private target: 0 | 1 = 0;
  get opening() { return this.target === 1; }
  constructor(private changed: (state: TabletState) => void) {}
  request(open: boolean) {
    this.target = open ? 1 : 0;
    this.updateState();
  }
  toggle() { this.request(!this.target); }
  advance(dt: number) {
    const delta = dt*this.rate / (this.target ? tabletConfig.openDuration : tabletConfig.closeDuration);
    this.progress = Math.max(0,Math.min(1,this.progress+(this.target ? delta : -delta)));
    this.updateState();
  }
  private updateState() {
    const t = this.progress;
    let next: TabletState;
    if (t === this.target) next = this.target ? "FULLSCREEN" : "CLOSED";
    else if (t < .45) next = this.target ? "OPENING" : "CLOSING";
    else if (t <= .57) next = "TABLET_3D";
    else next = this.target ? "ENTERING_FULLSCREEN" : "EXITING_FULLSCREEN";
    if (next !== this.state) { this.state = next; this.changed(next); }
  }
}
