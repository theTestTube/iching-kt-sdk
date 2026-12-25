/**
 * The geometry of the four square boards (#903).
 *
 * Each board was drawn at one footprint: a Lo Shu cell of 90 dp with an 8 dp gap, a He Tu
 * element of 84 dp, a 340 dp branches ring, a 38 dp matrix cell. These functions take the
 * width the view measured and hand back that footprint's dimensions at that width, so the
 * board fills the space it is given between a floor and a cap instead of staying a fixed
 * island in the middle of a large display or overflowing a small phone.
 *
 * The numbers beside each `reference` are the ones the views drew before, so a board at
 * the width it was designed for renders exactly what it rendered then.
 *
 * With a measured height the box fits both ways (#952): the footprint comes from the smaller
 * side, the legend sits beside the grid in a wide box and below it otherwise, and a grid at
 * its floor scrolls.
 */

import { fitToBox, type FitOptions } from '@iching-kt/core';

/** Smallest board drawn: below this a 3 × 3 cell stops being readable and tappable. */
export const BOARD_MIN = 240;

/** Largest board drawn: past this the cells read as furniture on a large display. */
export const BOARD_MAX = 420;

/** 3 × 90 dp cells and 2 × 8 dp gaps, inside the view's 20 dp padding: a 326 dp container. */
export const LO_SHU_FIT: FitOptions = { padding: 20, reference: 286, min: BOARD_MIN, max: BOARD_MAX };

/** 3 × 84 dp elements and 2 × 24 dp gaps: the river map's cross, in a 340 dp container. */
export const HE_TU_FIT: FitOptions = { padding: 20, reference: 300, min: BOARD_MIN, max: BOARD_MAX };

/** A 120 dp ring of twelve branches plus a 50 dp margin around it, in a 380 dp container. */
export const BRANCHES_CIRCLE_FIT: FitOptions = { padding: 20, reference: 340, min: BOARD_MIN, max: BOARD_MAX };

/** A 32 dp header column and 8 × 40 dp cells, inside the 8 dp padding: a 368 dp container. */
export const HEXAGRAM_MATRIX_FIT: FitOptions = { padding: 8, reference: 352, min: BOARD_MIN, max: BOARD_MAX };

/** A box wider than this many times its height has room for the legend beside the grid. */
export const LEGEND_BESIDE_ASPECT = 1.4;

/** The narrowest side column the title and legend are drawn in, and its distance from the grid. */
export const SIDE_PANEL_MIN = 160;
export const SIDE_PANEL_GAP = 16;

/**
 * What a board keeps of its box around the grid, in dp at the reference footprint: the grid's
 * height there, the padding above and below, and the heights of the title block and of the
 * legend. The title and legend grow with the board, so in a column they are part of what the
 * height has to hold.
 */
export interface BoardChrome {
  gridHeight: number;
  verticalPadding: number;
  title: number;
  legend: number;
}

export const LO_SHU_CHROME: BoardChrome = { gridHeight: 286, verticalPadding: 20, title: 76, legend: 67 };
export const HE_TU_CHROME: BoardChrome = { gridHeight: 284, verticalPadding: 20, title: 76, legend: 67 };
export const BRANCHES_CIRCLE_CHROME: BoardChrome = { gridHeight: 340, verticalPadding: 20, title: 76, legend: 117 };
export const HEXAGRAM_MATRIX_CHROME: BoardChrome = { gridHeight: 354, verticalPadding: 20, title: 68, legend: 56 };

/** The space a view measured. A `height` of 0 is unmeasured: only the width then counts. */
export interface BoardBox {
  width: number;
  height?: number;
  /** Whether a legend is drawn under the grid and so needs room there. */
  legend?: boolean;
}

/**
 * The fit of the grid in its box, with the view's padding grown by the screen scale (#951).
 * The reference width stays the one the board was designed at, so a scale of 1 and an
 * unmeasured height fit exactly as the width alone does.
 */
function fitBoard(box: BoardBox, options: FitOptions, chrome: BoardChrome, screenScale: number) {
  const { width, height = 0, legend = true } = box;
  const padding = (options.padding ?? 0) * screenScale;
  const sideRoom = width - 2 * padding - (SIDE_PANEL_GAP + SIDE_PANEL_MIN) * screenScale;
  const beside =
    height > 0 && width / height > LEGEND_BESIDE_ASPECT && sideRoom >= options.min;

  // The height the fit is handed is the width that would draw a grid this tall.
  let fitHeight = 0;
  if (height > 0) {
    const around = beside ? 0 : (chrome.title + (legend ? chrome.legend : 0)) * screenScale;
    const free = height - 2 * chrome.verticalPadding * screenScale;
    const footprint = (free * options.reference) / (chrome.gridHeight + around);
    // Never shorter than a grid `min` tall: with less room than that, the board scrolls.
    const floor = (options.min * options.reference) / chrome.gridHeight;
    fitHeight = Math.max(footprint, floor) + 2 * padding;
  }
  const fitWidth = beside ? sideRoom + 2 * padding : width;

  const fit = fitToBox(fitWidth, fitHeight, {
    ...options,
    padding,
    referenceWidth: options.reference + 2 * padding,
  });
  return { ...fit, beside };
}

export interface LoShuGeometry {
  scale: number;
  /** Whether the legend sits beside the grid. */
  beside: boolean;
  cell: number;
  gap: number;
  trigram: number;
  number: number;
  direction: number;
}

export function loShuGeometry(
  containerWidth: number,
  screenScale = 1,
  containerHeight = 0,
  legend = true,
): LoShuGeometry {
  const box = { width: containerWidth, height: containerHeight, legend };
  const { scale, beside } = fitBoard(box, LO_SHU_FIT, LO_SHU_CHROME, screenScale);
  return {
    scale,
    beside,
    cell: 90 * scale,
    gap: 8 * scale,
    trigram: 28 * scale,
    number: 18 * scale,
    direction: 11 * scale,
  };
}

export interface HeTuGeometry {
  scale: number;
  /** Whether the legend sits beside the grid. */
  beside: boolean;
  element: number;
  gap: number;
  rowGap: number;
  name: number;
  numbers: number;
  dot: number;
  dotGap: number;
}

export function heTuGeometry(
  containerWidth: number,
  screenScale = 1,
  containerHeight = 0,
  legend = true,
): HeTuGeometry {
  const box = { width: containerWidth, height: containerHeight, legend };
  const { scale, beside } = fitBoard(box, HE_TU_FIT, HE_TU_CHROME, screenScale);
  return {
    scale,
    beside,
    element: 84 * scale,
    gap: 16 * scale,
    rowGap: 24 * scale,
    name: 12 * scale,
    numbers: 14 * scale,
    dot: 6 * scale,
    dotGap: 3 * scale,
  };
}

export interface BranchesCircleGeometry {
  scale: number;
  /** Whether the legend sits beside the grid. */
  beside: boolean;
  ring: number;
  radius: number;
  item: number;
  hexagram: number;
  chinese: number;
  animal: number;
}

export function branchesCircleGeometry(
  containerWidth: number,
  screenScale = 1,
  containerHeight = 0,
  legend = true,
): BranchesCircleGeometry {
  const box = { width: containerWidth, height: containerHeight, legend };
  const { scale, beside } = fitBoard(box, BRANCHES_CIRCLE_FIT, BRANCHES_CIRCLE_CHROME, screenScale);
  return {
    scale,
    beside,
    ring: 340 * scale,
    radius: 120 * scale,
    item: 60 * scale,
    hexagram: 18 * scale,
    chinese: 12 * scale,
    animal: 8 * scale,
  };
}

export interface HexagramMatrixGeometry {
  scale: number;
  /** Whether the legend sits beside the grid. */
  beside: boolean;
  cell: number;
  margin: number;
  header: number;
  rowHeader: number;
  gap: number;
  glyph: number;
  number: number;
  trigramSymbol: number;
}

export function hexagramMatrixGeometry(
  containerWidth: number,
  screenScale = 1,
  containerHeight = 0,
  legend = true,
): HexagramMatrixGeometry {
  const box = { width: containerWidth, height: containerHeight, legend };
  const { scale, beside } = fitBoard(box, HEXAGRAM_MATRIX_FIT, HEXAGRAM_MATRIX_CHROME, screenScale);
  return {
    scale,
    beside,
    cell: 38 * scale,
    margin: 1 * scale,
    header: 32 * scale,
    rowHeader: 32 * scale,
    gap: 2 * scale,
    glyph: 22 * scale,
    number: 8 * scale,
    trigramSymbol: 16 * scale,
  };
}