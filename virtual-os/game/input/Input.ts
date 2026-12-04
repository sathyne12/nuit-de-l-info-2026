export const bindings = {
  forward: ["KeyW", "KeyZ"], back: ["KeyS"], left: ["KeyA", "KeyQ"], right: ["KeyD"],
  sprint: ["ShiftLeft", "ShiftRight"], slow: ["AltLeft"], crouch: ["ControlLeft", "ControlRight"],
  jump: ["Space"], interact: ["KeyE"], tablet: ["KeyT"], pause: ["Escape"],
};
export type Action = keyof typeof bindings;
export type Context = "gameplay" | "tablet" | "menu" | "disabled";
const actions = Object.keys(bindings) as Action[];

export class Input {
  context: Context = "menu";
  private held = new Set<string>();
  private listeners = new AbortController();
  constructor(onPress: (action: Action, event: KeyboardEvent) => void, look: (x: number, y: number) => void) {
    const options = { signal: this.listeners.signal };
    window.addEventListener("keydown", (e) => {
      const action = actions.find(a => bindings[a].includes(e.code));
      if (!action || e.isComposing || e.metaKey || this.context === "disabled") return;
      if (this.context === "tablet") {
        if (action !== "tablet" || e.ctrlKey || e.altKey || e.shiftKey ||
          (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true],[role=textbox]"))) return;
      } else if (this.context === "menu" && action !== "pause") return;
      e.preventDefault();
      if (this.context === "gameplay") this.held.add(e.code);
      if (!e.repeat) onPress(action, e);
    }, options);
    window.addEventListener("keyup", e => this.held.delete(e.code), options);
    window.addEventListener("mousemove", e => {
      if (this.context === "gameplay" && document.pointerLockElement) look(e.movementX, e.movementY);
    }, options);
    window.addEventListener("blur", () => this.held.clear(), options);
  }
  setContext(context: Context) { this.held.clear(); this.context = context; }
  down(action: Action) { return bindings[action].some(key => this.held.has(key)); }
  axis(plus: Action, minus: Action) { return Number(this.down(plus)) - Number(this.down(minus)); }
  dispose() { this.listeners.abort(); }
}
