/**
 * fitToWidth — the geometry a board derives from the width it is given (#903).
 *
 * The four square boards and the two sliding hero headers used to draw at one fixed
 * footprint whatever space they had. These tests pin the three widths that matter: a
 * small phone, the reference width the drawings were designed at, and a large display
 * where the cap has to stop the growth.
 */

import { fitToBox, fitToWidth, SLIDING_HEADER_FIT } from '../fit';

describe('fitToWidth', () => {
  const board = { padding: 20, reference: 286, min: 240, max: 420 };

  it('draws the reference footprint at the reference width, scaled by exactly 1', () => {
    // 286 dp of board plus 20 dp of padding a side.
    expect(fitToWidth(326, board)).toEqual({ size: 286, scale: 1 });
  });

  it('fills the width it is given between the floor and the cap', () => {
    expect(fitToWidth(320, board).size).toBe(280); // 320 - 2 × 20
    expect(fitToWidth(600, board).size).toBe(420); // capped
    expect(fitToWidth(1024, board).size).toBe(420); // still capped
  });

  it('scales the drawing with the footprint', () => {
    const { size, scale } = fitToWidth(320, board);
    expect(size * 1).toBeCloseTo(280);
    expect(scale).toBeCloseTo(280 / 286);
    // every derived dimension stays proportional
    expect(90 * scale).toBeCloseTo(88.11, 1);
  });

  it('never draws below the floor', () => {
    expect(fitToWidth(120, board).size).toBe(240);
    expect(fitToWidth(0 + 1, board).size).toBe(240);
  });

  it('never draws above the cap', () => {
    expect(fitToWidth(4000, board).size).toBe(420);
    expect(fitToWidth(4000, board).size).toBeLessThanOrEqual(board.max);
  });

  it('draws the reference footprint when the container has not been measured', () => {
    expect(fitToWidth(0, board)).toEqual({ size: 286, scale: 1 });
    expect(fitToWidth(Number.NaN, board)).toEqual({ size: 286, scale: 1 });
    expect(fitToWidth(-10, board)).toEqual({ size: 286, scale: 1 });
  });

  it('takes a reference width other than the footprint, for a drawing that does not fill it', () => {
    // The headers draw 200 dp tall on a 350 dp wide screen: 0.5714 of the width.
    expect(fitToWidth(350, SLIDING_HEADER_FIT)).toEqual({ size: 200, scale: 1 });
    expect(fitToWidth(280, SLIDING_HEADER_FIT).size).toBeCloseTo(160);
    expect(fitToWidth(1024, SLIDING_HEADER_FIT).size).toBe(320);
    expect(fitToWidth(1024, SLIDING_HEADER_FIT).scale).toBeCloseTo(1.6);
    expect(fitToWidth(200, SLIDING_HEADER_FIT).size).toBe(140); // floored
  });

  it('keeps padding out of the drawing at the reference width', () => {
    const unpadded = { ...board, padding: 0, referenceWidth: 286 };
    expect(fitToWidth(286, unpadded)).toEqual({ size: 286, scale: 1 });
    expect(fitToWidth(352, unpadded).size).toBeCloseTo(352);
  });
});

describe('fitToBox', () => {
  const board = { padding: 20, reference: 286, min: 240, max: 420 };

  it('in a wide box takes the height, the smaller side', () => {
    // 800 wide, 326 tall: the height decides, so the reference footprint.
    expect(fitToBox(800, 326, board)).toEqual({ size: 286, scale: 1 });
  });

  it('in a tall box takes the width, the smaller side', () => {
    expect(fitToBox(326, 900, board)).toEqual(fitToWidth(326, board));
  });

  it('in a short box stops at the floor', () => {
    expect(fitToBox(900, 100, board)).toEqual({ size: 240, scale: 240 / 286 });
  });

  it('stops at the cap in a large box', () => {
    expect(fitToBox(1400, 1000, board).size).toBe(420);
  });

  it('ignores an unmeasured axis and draws the reference when neither is measured', () => {
    expect(fitToBox(0, 500, board)).toEqual(fitToWidth(500, board));
    expect(fitToBox(500, 0, board)).toEqual(fitToWidth(500, board));
    expect(fitToBox(0, 0, board)).toEqual({ size: 286, scale: 1 });
  });
});
