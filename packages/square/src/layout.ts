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
 */

import { fitToWidth, type FitOptions } from '@iching-kt/core';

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

/**
 * The fit with the view's padding grown by the screen scale (#951). The reference width stays
 * the one the board was designed at, so a scale of 1 fits exactly as before.
 */
function fitScaled(containerWidth: number, options: FitOptions, screenScale: number) {
  const padding = options.padding ?? 0;
  return fitToWidth(containerWidth, {
    ...options,
    padding: padding * screenScale,
    referenceWidth: options.reference + 2 * padding * screenScale,
  });
}

export interface LoShuGeometry {
  scale: number;
  cell: number;
  gap: number;
  trigram: number;
  number: number;
  direction: number;
}

export function loShuGeometry(containerWidth: number, screenScale = 1): LoShuGeometry {
  const { scale } = fitScaled(containerWidth, LO_SHU_FIT, screenScale);
  return {
    scale,
    cell: 90 * scale,
    gap: 8 * scale,
    trigram: 28 * scale,
    number: 18 * scale,
    direction: 11 * scale,
  };
}

export interface HeTuGeometry {
  scale: number;
  element: number;
  gap: number;
  rowGap: number;
  name: number;
  numbers: number;
  dot: number;
  dotGap: number;
}

export function heTuGeometry(containerWidth: number, screenScale = 1): HeTuGeometry {
  const { scale } = fitScaled(containerWidth, HE_TU_FIT, screenScale);
  return {
    scale,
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
  ring: number;
  radius: number;
  item: number;
  hexagram: number;
  chinese: number;
  animal: number;
}

export function branchesCircleGeometry(containerWidth: number, screenScale = 1): BranchesCircleGeometry {
  const { scale } = fitScaled(containerWidth, BRANCHES_CIRCLE_FIT, screenScale);
  return {
    scale,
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
  cell: number;
  margin: number;
  header: number;
  rowHeader: number;
  gap: number;
  glyph: number;
  number: number;
  trigramSymbol: number;
}

export function hexagramMatrixGeometry(containerWidth: number, screenScale = 1): HexagramMatrixGeometry {
  const { scale } = fitScaled(containerWidth, HEXAGRAM_MATRIX_FIT, screenScale);
  return {
    scale,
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