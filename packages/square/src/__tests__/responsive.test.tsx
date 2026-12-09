/**
 * The four square boards size themselves from the width they are given (#903).
 *
 * Before this, a board drew one fixed footprint: a 3 × 90 dp island in the middle of a
 * large display, and an overflow on a small phone. Each test drives the layout event the
 * board receives, then reads the sizes it rendered at three widths — 320 dp, the reference
 * width the board was designed at, and 1024 dp, where the cap has to hold.
 */

import React from 'react';
import { render, act } from '@testing-library/react';
import { LoShuView } from '../views/LoShuView';
import { HeTuView } from '../views/HeTuView';
import { BranchesCircleView } from '../views/BranchesCircleView';
import { HexagramMatrixView } from '../views/HexagramMatrixView';
import { BOARD_MAX, BOARD_MIN } from '../layout';
import { createMockContext } from './testContext';

/**
 * The layout event react-native-web hands a view from its ResizeObserver, delivered
 * straight to the handler it keeps on the node: jsdom has no ResizeObserver to fire one.
 */
function layoutAt(container: HTMLElement, width: number) {
  const node = container.firstElementChild as HTMLElement & {
    __reactLayoutHandler?: (event: unknown) => void;
  };
  const handler = node.__reactLayoutHandler;
  if (!handler) throw new Error('the view registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height: 700 } } }));
}

const size = (node: Element | null | undefined, property: 'width' | 'height' | 'fontSize') => {
  if (!node) throw new Error('nothing rendered');
  return parseFloat(getComputedStyle(node as HTMLElement)[property]);
};

const cell = (container: HTMLElement, label: string) =>
  container.querySelector(`[aria-label="${label}"]`)?.firstElementChild;

describe('LoShuView sizes', () => {
  it('renders today’s 90 dp cell at the reference width', () => {
    const { container } = render(<LoShuView context={createMockContext()} />);
    layoutAt(container, 326); // 3 × 90 dp cells + 2 × 8 dp gaps, inside 20 dp of padding

    const square = cell(container, '☰ NW');
    expect(size(square, 'width')).toBeCloseTo(90);
    expect(size(square, 'height')).toBeCloseTo(90);
    expect(size(square?.children[0], 'fontSize')).toBeCloseTo(28); // trigram
    expect(size(square?.children[1], 'fontSize')).toBeCloseTo(18); // number
    expect(size(square?.children[2], 'fontSize')).toBeCloseTo(11); // direction
  });

  it('fills a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<LoShuView context={createMockContext()} />);
    const square = cell(container, '☰ NW');

    layoutAt(container, 320);
    const small = size(square, 'width');
    expect(small).toBeCloseTo((280 / 286) * 90); // 320 - 2 × 20 dp of padding
    expect(size(square?.children[0], 'fontSize')).toBeCloseTo((280 / 286) * 28);

    layoutAt(container, 1024);
    const large = size(square, 'width');
    expect(large).toBeCloseTo((BOARD_MAX / 286) * 90);
    // 3 cells and 2 proportional gaps: the board stops at the cap, it does not follow the width
    expect(large * 3 + (large / 90) * 8 * 2).toBeCloseTo(BOARD_MAX);
    expect(large).toBeGreaterThan(small);
  });

  it('on the 390 dp reference phone fills the width and keeps today’s proportions', () => {
    const { container } = render(<LoShuView context={createMockContext()} />);
    layoutAt(container, 390);

    const square = cell(container, '☰ NW');
    // 390 dp less 20 dp of padding a side: the board grows from today's 286 dp to 350 dp,
    // and the glyphs grow with the cell instead of staying the sizes they used to be.
    expect(size(square, 'width')).toBeCloseTo((350 / 286) * 90);
    expect(size(square?.children[0], 'fontSize') / size(square, 'width')).toBeCloseTo(28 / 90);
    expect(size(square?.children[1], 'fontSize') / size(square, 'width')).toBeCloseTo(18 / 90);
    expect(size(square?.children[2], 'fontSize') / size(square, 'width')).toBeCloseTo(11 / 90);
  });

  it('never draws a cell smaller than the floor', () => {
    const { container } = render(<LoShuView context={createMockContext()} />);
    layoutAt(container, 120);
    expect((size(cell(container, '☰ NW'), 'width') / 90) * 286).toBeCloseTo(BOARD_MIN);
  });
});

describe('HeTuView sizes', () => {
  it('renders today’s 84 dp element at the reference width', () => {
    const { container } = render(<HeTuView context={createMockContext()} />);
    layoutAt(container, 340); // 3 × 84 dp elements + 2 × 24 dp gaps, inside 20 dp of padding

    const water = cell(container, 'Water');
    expect(size(water, 'width')).toBeCloseTo(84);
    expect(size(water, 'height')).toBeCloseTo(84);
    expect(size(water?.children[0], 'fontSize')).toBeCloseTo(12); // name
    expect(size(water?.children[1], 'fontSize')).toBeCloseTo(14); // inner · outer
  });

  it('fills a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<HeTuView context={createMockContext()} />);
    const water = cell(container, 'Water');

    layoutAt(container, 320);
    expect(size(water, 'width')).toBeCloseTo((280 / 300) * 84);

    layoutAt(container, 1024);
    const large = size(water, 'width');
    expect(large).toBeCloseTo((BOARD_MAX / 300) * 84);
    expect(large * 3 + (large / 84) * 24 * 2).toBeCloseTo(BOARD_MAX);
  });
});

describe('BranchesCircleView sizes', () => {
  it('renders today’s 60 dp branch at the reference width', () => {
    const { container } = render(<BranchesCircleView context={createMockContext()} />);
    layoutAt(container, 380); // a 340 dp ring, inside 20 dp of padding

    const branch = cell(container, '子 Rat');
    expect(size(branch, 'width')).toBeCloseTo(60);
    expect(size(branch, 'height')).toBeCloseTo(60);
    expect(size(branch?.children[0], 'fontSize')).toBeCloseTo(18); // hexagram
    expect(size(branch?.children[1], 'fontSize')).toBeCloseTo(12); // chinese
    expect(size(branch?.children[2], 'fontSize')).toBeCloseTo(8); // animal
  });

  it('fills a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<BranchesCircleView context={createMockContext()} />);
    const branch = cell(container, '子 Rat');

    layoutAt(container, 320);
    expect(size(branch, 'width')).toBeCloseTo((280 / 340) * 60);

    layoutAt(container, 1024);
    const large = size(branch, 'width');
    expect(large).toBeCloseTo((BOARD_MAX / 340) * 60);
    expect((large / 60) * 340).toBeCloseTo(BOARD_MAX);
    expect(large).toBeLessThanOrEqual(BOARD_MAX);
  });
});

describe('HexagramMatrixView sizes', () => {
  it('renders today’s 38 dp cell at the reference width', () => {
    const { container } = render(<HexagramMatrixView context={createMockContext()} />);
    layoutAt(container, 368); // a 352 dp matrix (8 × 40 dp cells + a 32 dp header), inside 8 dp of padding

    const square = cell(container, 'Hexagram 1');
    expect(size(square, 'width')).toBeCloseTo(38);
    expect(size(square, 'height')).toBeCloseTo(38);
    expect(size(square?.children[0], 'fontSize')).toBeCloseTo(22); // glyph
    expect(size(square?.children[1], 'fontSize')).toBeCloseTo(8); // number
  });

  it('fills a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<HexagramMatrixView context={createMockContext()} />);
    const square = cell(container, 'Hexagram 1');

    layoutAt(container, 320);
    expect(size(square, 'width')).toBeCloseTo((304 / 352) * 38); // 320 - 2 × 8 dp of padding

    layoutAt(container, 1024);
    const large = size(square, 'width');
    expect(large).toBeCloseTo((BOARD_MAX / 352) * 38);
    expect((large / 38) * 352).toBeCloseTo(BOARD_MAX);
  });
});