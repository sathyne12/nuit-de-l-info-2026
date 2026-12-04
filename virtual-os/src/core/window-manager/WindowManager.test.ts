import { describe, expect, it, vi } from "vitest";
import { WindowManager } from "./WindowManager";
import { detectSnapZone, getSnapRect } from "./geometry";

const viewport = { x: 0, y: 0, width: 1600, height: 900 };
const workArea = { x: 0, y: 0, width: 1600, height: 852 };

function createWM(options = {}) {
  const wm = new WindowManager(options);
  wm.setViewport(viewport, workArea, false);
  return wm;
}

describe("WindowManager", () => {
  it("ouvre des fenêtres et gère le focus / z-order", () => {
    const wm = createWM();
    const a = wm.open({ ownerId: "a", title: "A" });
    const b = wm.open({ ownerId: "b", title: "B" });
    expect(wm.state.focusedId).toBe(b);
    expect(wm.getStackOrder()).toEqual([a, b]);
    wm.focus(a);
    expect(wm.state.focusedId).toBe(a);
    expect(wm.getStackOrder()).toEqual([b, a]);
  });

  it("minimise, restaure et redonne le focus à la fenêtre suivante", () => {
    const wm = createWM();
    const a = wm.open({ ownerId: "a", title: "A" });
    const b = wm.open({ ownerId: "b", title: "B" });
    wm.minimize(b);
    expect(wm.get(b)?.mode).toBe("minimized");
    expect(wm.state.focusedId).toBe(a);
    wm.focus(b);
    expect(wm.get(b)?.mode).toBe("normal");
  });

  it("restaure l'état maximisé après minimisation", () => {
    const wm = createWM();
    const a = wm.open({ ownerId: "a", title: "A" });
    wm.maximize(a);
    wm.minimize(a);
    wm.restore(a);
    expect(wm.get(a)?.mode).toBe("maximized");
    expect(wm.getDisplayRect(a)).toEqual(workArea);
    wm.toggleMaximize(a);
    expect(wm.get(a)?.mode).toBe("normal");
  });

  it("respecte les tailles minimales/maximales et la zone de travail", () => {
    const wm = createWM();
    const id = wm.open({
      ownerId: "a",
      title: "A",
      options: { width: 5000, height: 50, minWidth: 300, minHeight: 200, maxWidth: 1000 },
    });
    const win = wm.get(id)!;
    expect(win.bounds.width).toBe(1000);
    expect(win.bounds.height).toBe(200);
    wm.setBounds(id, { x: -5000, y: -300, width: 100, height: 100 });
    const after = wm.get(id)!.bounds;
    expect(after.width).toBe(300);
    expect(after.y).toBe(0);
    expect(after.x + after.width).toBeGreaterThan(0);
  });

  it("ancre une fenêtre et calcule le rectangle affiché", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A" });
    wm.snap(id, "left");
    expect(wm.getDisplayRect(id)).toEqual({ x: 0, y: 0, width: 800, height: 852 });
    wm.snap(id, "bottom-right");
    expect(wm.getDisplayRect(id)).toEqual({ x: 800, y: 426, width: 800, height: 426 });
    wm.restore(id);
    expect(wm.get(id)?.snap).toBeNull();
  });

  it("détecte les zones d'ancrage depuis la position du pointeur", () => {
    expect(detectSnapZone({ x: 2, y: 400 }, workArea)).toBe("left");
    expect(detectSnapZone({ x: 1599, y: 10 }, workArea)).toBe("top-right");
    expect(detectSnapZone({ x: 800, y: 2 }, workArea)).toBe("maximize");
    expect(detectSnapZone({ x: 800, y: 400 }, workArea)).toBeNull();
    expect(getSnapRect("right", workArea).x).toBe(800);
  });

  it("repositionne les fenêtres lorsque le conteneur rétrécit", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A", options: { position: { x: 1400, y: 700 }, width: 600, height: 400 } });
    const small = { x: 0, y: 0, width: 800, height: 600 };
    wm.setViewport(small, { ...small, height: 552 }, false);
    const bounds = wm.get(id)!.bounds;
    expect(bounds.x).toBeLessThan(800);
    expect(bounds.y).toBeLessThan(552);
    expect(bounds.width).toBeLessThanOrEqual(800);
  });

  it("affiche les fenêtres en plein écran de travail en mode compact sans perdre leur géométrie", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A", options: { width: 400, height: 300 } });
    const phone = { x: 0, y: 0, width: 390, height: 844 };
    wm.setViewport(phone, { ...phone, height: 784 }, true);
    expect(wm.getDisplayRect(id)).toEqual({ ...phone, height: 784 });
    wm.setViewport(viewport, workArea, false);
    expect(wm.getDisplayRect(id)?.width).toBeLessThanOrEqual(400);
  });

  it("gère les fenêtres modales (focus redirigé, fermeture en cascade)", () => {
    const wm = createWM();
    const parent = wm.open({ ownerId: "a", title: "Parent" });
    const modal = wm.open({ ownerId: "b", title: "Modal", modalOf: parent });
    const other = wm.open({ ownerId: "c", title: "Other" });
    wm.focus(parent);
    expect(wm.state.focusedId).toBe(modal);
    expect(wm.getStackOrder().slice(-2)).toEqual([parent, modal]);
    wm.close(parent);
    expect(wm.get(modal)).toBeUndefined();
    expect(wm.state.focusedId).toBe(other);
  });

  it("place les fenêtres épinglées au-dessus des autres", () => {
    const wm = createWM();
    const pinned = wm.open({ ownerId: "a", title: "A", options: { alwaysOnTop: true } });
    const b = wm.open({ ownerId: "b", title: "B" });
    expect(wm.getStackOrder()).toEqual([b, pinned]);
  });

  it("mémorise la géométrie par clé", () => {
    const store = new Map<string, { x: number; y: number; width: number; height: number }>();
    const remember = vi.fn((key: string, rect: { x: number; y: number; width: number; height: number }) => store.set(key, rect));
    const wm = createWM({ remember, recall: (key: string) => store.get(key) });
    const id = wm.open({ ownerId: "a", title: "A", persistKey: "a" });
    wm.setBounds(id, { x: 100, y: 120, width: 500, height: 400 });
    wm.close(id);
    const reopened = wm.open({ ownerId: "a", title: "A", persistKey: "a" });
    expect(wm.get(reopened)?.bounds).toEqual({ x: 100, y: 120, width: 500, height: 400 });
  });

  it("rouvre une fenêtre mémorisée hors champ entièrement dans la zone de travail", () => {
    const recall = () => ({ x: -350, y: 800, width: 900, height: 620 });
    const wm = createWM({ recall });
    const id = wm.open({ ownerId: "a", title: "A", persistKey: "a" });
    expect(wm.get(id)?.bounds).toEqual({ x: 0, y: 852 - 620, width: 900, height: 620 });
  });

  it("autorise un glisser partiellement hors champ (barre de titre accessible)", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A", options: { width: 600, height: 400 } });
    wm.setBounds(id, { x: -300, y: 100, width: 600, height: 400 });
    expect(wm.get(id)?.bounds.x).toBe(-300);
  });

  it("réduit à l'affichage une fenêtre plus grande qu'un petit écran, sans perdre sa taille", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A", options: { width: 1000, height: 700 } });
    const small = { x: 0, y: 0, width: 800, height: 600 };
    const smallArea = { ...small, height: 552 };
    wm.setViewport(small, smallArea, false);
    const shown = wm.getDisplayRect(id)!;
    expect(shown.x).toBeGreaterThanOrEqual(0);
    expect(shown.y).toBeGreaterThanOrEqual(0);
    expect(shown.x + shown.width).toBeLessThanOrEqual(800);
    expect(shown.y + shown.height).toBeLessThanOrEqual(552);
    expect(wm.get(id)!.bounds.width).toBe(1000);
    wm.setViewport(viewport, workArea, false);
    expect(wm.getDisplayRect(id)!.width).toBe(1000);
    expect(wm.getDisplayRect(id)!.height).toBe(700);
  });

  it("ramène entièrement dans l'écran une fenêtre qui déborde après un rétrécissement", () => {
    const wm = createWM();
    const id = wm.open({ ownerId: "a", title: "A", options: { position: { x: 900, y: 400 }, width: 500, height: 400 } });
    const small = { x: 0, y: 0, width: 1024, height: 700 };
    const smallArea = { ...small, height: 652 };
    wm.setViewport(small, smallArea, false);
    const shown = wm.getDisplayRect(id)!;
    expect(shown).toEqual({ x: 1024 - 500, y: 652 - 400, width: 500, height: 400 });
  });
});
