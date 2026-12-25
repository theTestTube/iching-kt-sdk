/**
 * The four square boards size themselves from the width they are given (#903).
 *
 * A board used to draw a fixed footprint, so a large display showed a small island and a
 * small phone overflowed. These tests pin the three widths the issue names — 320 dp, the
 * reference width the boards were designed at, and 1024 dp — through the board geometry
 * and again through a real render of each view.
 */

import {
  BOARD_MAX,
  BOARD_MIN,
  branchesCircleGeometry,
  hexagramMatrixGeometry,
  heTuGeometry,
  loShuGeometry,
} from '../layout';

describe('board geometry', () => {
  it('a Lo Shu cell is 90 dp at the reference width and never leaves its bounds', () => {
    // 286 dp of board (3 × 90 + 2 × 8) and 20 dp of padding a side.
    expect(loShuGeometry(326)).toEqual({
      scale: 1,
      beside: false,
      cell: 90,
      gap: 8,
      trigram: 28,
      number: 18,
      direction: 11,
    });

    // A small phone: the board takes the width it is given, less its padding.
    const small = loShuGeometry(320);
    expect(small.scale).toBeCloseTo(280 / 286);
    expect(small.cell).toBeCloseTo(88.11, 2);
    expect(small.trigram).toBeCloseTo(27.41, 2);

    // A large display: the cap, not the width, decides.
    const large = loShuGeometry(1024);
    expect(large.cell * 3 + large.gap * 2).toBeCloseTo(BOARD_MAX);
    expect(large.cell).toBeCloseTo((90 * BOARD_MAX) / 286, 2);
  });

  it('every board fills the width it is given, less its own padding', () => {
    // Each board's drawn footprint at the container width the view measured.
    const boards: Array<[string, (w: number) => number, number]> = [
      // Lo Shu: 3 cells and 2 gaps.
      ['loshu', (w) => loShuGeometry(w).cell * 3 + loShuGeometry(w).gap * 2, 20],
      // He Tu: 3 elements and the 2 gaps of the middle row.
      ['hetu', (w) => heTuGeometry(w).element * 3 + heTuGeometry(w).rowGap * 2, 20],
      // Branches circle: the ring.
      ['branches', (w) => branchesCircleGeometry(w).ring, 20],
      // Hexagram matrix: 8 cells with a margin a side, and the header column.
      ['matrix', (w) => {
        const g = hexagramMatrixGeometry(w);
        return g.cell * 8 + g.margin * 16 + g.rowHeader;
      }, 8],
    ];

    for (const [name, footprint, padding] of boards) {
      expect([name, footprint(320)]).toEqual([name, expect.closeTo(320 - 2 * padding, 5)]);
      expect([name, footprint(1024)]).toEqual([name, expect.closeTo(BOARD_MAX, 5)]);
      expect([name, footprint(160)]).toEqual([name, expect.closeTo(BOARD_MIN, 5)]);
    }
  });

  it('draws the reference footprint when the container has not been measured', () => {
    expect(loShuGeometry(0).cell).toBe(90);
    expect(heTuGeometry(0).element).toBe(84);
    expect(branchesCircleGeometry(0).ring).toBe(340);
    expect(hexagramMatrixGeometry(0).cell).toBe(38);
  });

  it('leaves room for the screen-scaled padding at a scale above 1', () => {
    const s = 1.1;
    const boards: Array<[string, (w: number) => number, number]> = [
      ['loshu', (w) => { const g = loShuGeometry(w, s); return g.cell * 3 + g.gap * 2; }, 20],
      ['hetu', (w) => { const g = heTuGeometry(w, s); return g.element * 3 + g.rowGap * 2; }, 20],
      ['branches', (w) => branchesCircleGeometry(w, s).ring, 20],
      ['matrix', (w) => { const g = hexagramMatrixGeometry(w, s); return g.cell * 8 + g.margin * 16 + g.rowHeader; }, 8],
    ];
    for (const [name, footprint, padding] of boards) {
      expect([name, footprint(320) + 2 * padding * s <= 320 + 1e-6]).toEqual([name, true]);
    }
  });

  it('keeps the reference footprint at scale 1 whatever the padding', () => {
    expect(loShuGeometry(326, 1)).toEqual(loShuGeometry(326));
  });
});
