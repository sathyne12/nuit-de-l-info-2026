import type { GridPosition, GridSize } from "@/core/types";

export interface GridItemInput {
  id: string;
  position: GridPosition | null;
  size: GridSize;
  /** Taille minimale acceptée quand la place manque (petit écran). Défaut : 1 x 1. */
  minSize?: GridSize;
  /** "start" : placement colonne par colonne depuis le haut-gauche (icônes) ;
   *  "end" : ligne par ligne depuis le haut-droit (widgets). */
  flow: "start" | "end";
}

export interface ResolvedGridItem extends GridPosition, GridSize {
  id: string;
  /** Position différente de celle mémorisée (relogement temporaire). */
  relocated: boolean;
}

export class OccupancyGrid {
  private readonly cells: (string | null)[][];

  constructor(
    readonly columns: number,
    readonly rows: number,
  ) {
    this.cells = Array.from({ length: rows }, () => Array<string | null>(columns).fill(null));
  }

  fits(col: number, row: number, size: GridSize, ignoreId?: string): boolean {
    if (col < 0 || row < 0 || col + size.columns > this.columns || row + size.rows > this.rows) return false;
    for (let r = row; r < row + size.rows; r += 1) {
      for (let c = col; c < col + size.columns; c += 1) {
        const owner = this.cells[r]?.[c];
        if (owner && owner !== ignoreId) return false;
      }
    }
    return true;
  }

  occupy(id: string, col: number, row: number, size: GridSize): void {
    for (let r = row; r < row + size.rows; r += 1) {
      for (let c = col; c < col + size.columns; c += 1) {
        const line = this.cells[r];
        if (line && c < this.columns) line[c] = id;
      }
    }
  }

  findFree(size: GridSize, flow: "start" | "end"): GridPosition | null {
    if (flow === "start") {
      for (let col = 0; col < this.columns; col += 1) {
        for (let row = 0; row < this.rows; row += 1) {
          if (this.fits(col, row, size)) return { col, row };
        }
      }
    } else {
      for (let row = 0; row < this.rows; row += 1) {
        for (let col = this.columns - size.columns; col >= 0; col -= 1) {
          if (this.fits(col, row, size)) return { col, row };
        }
      }
    }
    return null;
  }

  /** Cellule libre la plus proche d'une cible (dépôt d'un glisser-déposer). */
  findNearest(target: GridPosition, size: GridSize, ignoreId?: string): GridPosition | null {
    let best: GridPosition | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let row = 0; row <= this.rows - size.rows; row += 1) {
      for (let col = 0; col <= this.columns - size.columns; col += 1) {
        if (!this.fits(col, row, size, ignoreId)) continue;
        const distance = (col - target.col) ** 2 + (row - target.row) ** 2;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { col, row };
        }
      }
    }
    return best;
  }
}

/**
 * Calcule la disposition effective du bureau pour une grille donnée.
 * Les positions et tailles mémorisées ne sont pas modifiées : sur un petit écran, un élément
 * trop grand est réduit (jusqu'à sa taille minimale) ou relogé temporairement, et retrouve
 * sa place et sa taille sur un grand écran.
 */
export function resolveGridLayout(items: GridItemInput[], columns: number, rows: number): ResolvedGridItem[] {
  const grid = new OccupancyGrid(Math.max(1, columns), Math.max(1, rows));
  const result: ResolvedGridItem[] = [];
  const pending: GridItemInput[] = [];
  let overflowRow = grid.rows;

  for (const item of items) {
    const position = item.position;
    const size = position ? candidateSizes(item, grid).find((candidate) => grid.fits(position.col, position.row, candidate)) : undefined;
    if (position && size) {
      grid.occupy(item.id, position.col, position.row, size);
      result.push({ id: item.id, ...position, ...size, relocated: false });
    } else {
      pending.push(item);
    }
  }
  for (const item of pending) {
    let placed = false;
    for (const size of candidateSizes(item, grid)) {
      const spot = grid.findFree(size, item.flow);
      if (!spot) continue;
      grid.occupy(item.id, spot.col, spot.row, size);
      result.push({ id: item.id, ...spot, ...size, relocated: item.position !== null });
      placed = true;
      break;
    }
    if (!placed) {
      // Plus de place même à la taille minimale : débordement sous la grille (zone défilable).
      const size = candidateSizes(item, grid).at(-1)!;
      result.push({ id: item.id, col: 0, row: overflowRow, ...size, relocated: true });
      overflowRow += size.rows;
    }
  }
  return result;
}

/**
 * Tailles essayées pour un élément, de la plus grande à la plus petite : sa taille mémorisée
 * ramenée aux dimensions de la grille, puis des réductions jusqu'à sa taille minimale.
 */
function candidateSizes(item: GridItemInput, grid: OccupancyGrid): GridSize[] {
  const columns = Math.max(1, Math.min(item.size.columns, grid.columns));
  const rows = Math.max(1, Math.min(item.size.rows, grid.rows));
  const minColumns = Math.max(1, Math.min(item.minSize?.columns ?? 1, columns));
  const minRows = Math.max(1, Math.min(item.minSize?.rows ?? 1, rows));
  const sizes: GridSize[] = [];
  for (let r = rows; r >= minRows; r -= 1) {
    for (let c = columns; c >= minColumns; c -= 1) sizes.push({ columns: c, rows: r });
  }
  // Les plus grandes surfaces d'abord ; à surface égale, on garde la hauteur.
  return sizes.sort((a, b) => b.columns * b.rows - a.columns * a.rows || b.rows - a.rows);
}
