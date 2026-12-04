import { describe, expect, it } from "vitest";
import { OccupancyGrid, resolveGridLayout, type GridItemInput } from "./grid";

const icon = (id: string, position: GridItemInput["position"] = null): GridItemInput => ({
  id,
  position,
  size: { columns: 1, rows: 1 },
  flow: "start",
});

describe("grille du bureau", () => {
  it("place automatiquement les icônes colonne par colonne", () => {
    const layout = resolveGridLayout([icon("a"), icon("b"), icon("c")], 4, 2);
    expect(layout.map(({ id, col, row }) => [id, col, row])).toEqual([
      ["a", 0, 0],
      ["b", 0, 1],
      ["c", 1, 0],
    ]);
  });

  it("place les widgets depuis le coin haut-droit", () => {
    const layout = resolveGridLayout(
      [{ id: "w", position: null, size: { columns: 2, rows: 1 }, flow: "end" }],
      6,
      4,
    );
    expect(layout[0]).toMatchObject({ col: 4, row: 0 });
  });

  it("respecte les positions mémorisées et reloge les conflits", () => {
    const layout = resolveGridLayout([icon("a", { col: 1, row: 1 }), icon("b", { col: 1, row: 1 })], 3, 3);
    expect(layout.find((item) => item.id === "a")).toMatchObject({ col: 1, row: 1, relocated: false });
    expect(layout.find((item) => item.id === "b")).toMatchObject({ col: 0, row: 0, relocated: true });
  });

  it("reloge temporairement les éléments hors grille sur petit écran", () => {
    const layout = resolveGridLayout([icon("a", { col: 10, row: 0 })], 3, 3);
    expect(layout[0]).toMatchObject({ col: 0, row: 0, relocated: true });
  });

  it("trouve la cellule libre la plus proche", () => {
    const grid = new OccupancyGrid(4, 4);
    grid.occupy("x", 2, 2, { columns: 1, rows: 1 });
    expect(grid.findNearest({ col: 2, row: 2 }, { columns: 1, rows: 1 })).not.toEqual({ col: 2, row: 2 });
    expect(grid.findNearest({ col: 2, row: 2 }, { columns: 1, rows: 1 }, "x")).toEqual({ col: 2, row: 2 });
  });

  it("déborde sous la grille quand il n'y a plus de place", () => {
    const layout = resolveGridLayout([icon("a"), icon("b")], 1, 1);
    expect(layout[1]).toMatchObject({ row: 1, relocated: true });
  });

  it("réduit un widget plus haut que l'écran au lieu de le pousser sous la grille", () => {
    const layout = resolveGridLayout(
      [{ id: "w", position: null, size: { columns: 3, rows: 7 }, minSize: { columns: 2, rows: 4 }, flow: "end" }],
      10,
      5,
    );
    expect(layout[0]).toMatchObject({ col: 7, row: 0, columns: 3, rows: 5 });
  });

  it("réduit un widget jusqu'à sa taille minimale pour trouver une place", () => {
    const layout = resolveGridLayout(
      [
        { id: "grand", position: { col: 0, row: 0 }, size: { columns: 3, rows: 3 }, flow: "end" },
        { id: "w", position: null, size: { columns: 3, rows: 3 }, minSize: { columns: 1, rows: 2 }, flow: "end" },
      ],
      4,
      3,
    );
    expect(layout.find((item) => item.id === "w")).toMatchObject({ col: 3, row: 0, columns: 1, rows: 3 });
  });

  it("garde la position mémorisée d'un widget réduit (déplacé sur un petit écran)", () => {
    const layout = resolveGridLayout(
      [{ id: "w", position: { col: 1, row: 1 }, size: { columns: 3, rows: 7 }, minSize: { columns: 2, rows: 4 }, flow: "end" }],
      10,
      5,
    );
    expect(layout[0]).toMatchObject({ col: 1, row: 1, columns: 3, rows: 4, relocated: false });
  });
});
