/**
 * The four square boards fit the box they are given (#952): the grid takes the smaller
 * side, the legend sits beside it in a wide box and below it otherwise, a short box
 * scrolls, and the grid comes before the legend in reading order. A board is not shown
 * until it has its box, so it never flashes at the reference size.
 */

import React from 'react';
import { render, act } from '@testing-library/react';
import { LoShuView } from '../views/LoShuView';
import { HeTuView } from '../views/HeTuView';
import { BranchesCircleView } from '../views/BranchesCircleView';
import { HexagramMatrixView } from '../views/HexagramMatrixView';
import { BOARD_MIN } from '../layout';
import { createMockContext } from './testContext';

function layoutAt(container: HTMLElement, width: number, height: number) {
  const node = container.firstElementChild as HTMLElement & {
    __reactLayoutHandler?: (event: unknown) => void;
  };
  const handler = node.__reactLayoutHandler;
  if (!handler) throw new Error('the view registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }));
}

const px = (node: Element, property: 'width' | 'height') =>
  parseFloat(getComputedStyle(node as HTMLElement)[property]);

const context = (scale = 1) =>
  createMockContext({ scale, situations: { 'solar-time': { shichen: { branch: 'zi' } } } });

const BOARDS = [
  {
    name: 'LoShuView', View: LoShuView, cell: '☰ NW', last: '☰ NW', legend: /Current hour/,
    cellAt: 90, footprint: 286, height: 286, verticalPadding: 20,
  },
  {
    name: 'HeTuView', View: HeTuView, cell: 'Water', last: 'Fire', legend: /Active element/,
    cellAt: 84, footprint: 300, height: 284, verticalPadding: 20,
  },
  {
    name: 'BranchesCircleView', View: BranchesCircleView, cell: '子 Rat', last: '亥 Pig', legend: /Current hour/,
    cellAt: 60, footprint: 340, height: 340, verticalPadding: 20,
  },
  {
    name: 'HexagramMatrixView', View: HexagramMatrixView, cell: 'Hexagram 1', last: 'Hexagram 2', legend: /Sovereign/,
    cellAt: 38, footprint: 352, height: 354, verticalPadding: 20,
  },
];

describe.each(BOARDS)('$name in its box', (board) => {
  const mount = (scale = 1) => {
    const view = render(<board.View context={context(scale)} />);
    const node = (label: string) => view.container.querySelector(`[aria-label="${label}"]`)!;
    const gridFactor = () => px(node(board.cell).firstElementChild!, 'width') / board.cellAt;
    const beside = () => !!view.queryByTestId('board-side-panel');
    return { ...view, node, gridFactor, beside };
  };

  it('is not shown until its box is measured', () => {
    const view = mount();
    const content = view.container.firstElementChild!.firstElementChild as HTMLElement;
    expect(getComputedStyle(content).opacity).toBe('0');
    // mounted all the same, so the layout is the one that will be shown
    expect(view.node(board.cell)).toBeTruthy();
    layoutAt(view.container, 390, 700);
    expect(getComputedStyle(content).opacity).not.toBe('0');
  });

  it.each([1, 1.25])('fits the height of a wide box at screen scale %s', (scale) => {
    const view = mount(scale);
    layoutAt(view.container, 800, 335);
    expect(view.beside()).toBe(true);
    const drawn = board.height * view.gridFactor() + 2 * board.verticalPadding * scale;
    expect(drawn).toBeLessThanOrEqual(335 + 0.1);
    expect(board.footprint * view.gridFactor()).toBeGreaterThanOrEqual(BOARD_MIN);
  });

  it('keeps the width fit in a tall box, with the legend below', () => {
    const view = mount();
    layoutAt(view.container, 390, 700);
    expect(view.beside()).toBe(false);
    const horizontalPadding = board.name === 'HexagramMatrixView' ? 8 : 20;
    expect(board.footprint * view.gridFactor()).toBeCloseTo(390 - 2 * horizontalPadding);
  });

  it('shrinks to leave room for the title and legend in a squarish box', () => {
    const view = mount();
    layoutAt(view.container, 700, 520);
    expect(view.beside()).toBe(false);
    // at least the title above and the legend below fit beside the grid's height
    expect(board.height * view.gridFactor()).toBeLessThanOrEqual(520 - 40 - 100);
  });

  it('puts the legend beside above an aspect of 1.4 and below at or under it', () => {
    const view = mount();
    layoutAt(view.container, 555, 400);
    expect(view.beside()).toBe(false);
    layoutAt(view.container, 560, 400);
    expect(view.beside()).toBe(false);
    layoutAt(view.container, 565, 400);
    expect(view.beside()).toBe(true);
  });

  it('fits a box that leaves 250 dp free', () => {
    const view = mount();
    layoutAt(view.container, 640, 290);
    expect(board.height * view.gridFactor() + 2 * board.verticalPadding).toBeLessThanOrEqual(290 + 0.1);
  });

  it('holds the floor and scrolls below 240 dp of free height', () => {
    const view = mount();
    layoutAt(view.container, 640, 270);
    // a grid BOARD_MIN tall (the matrix is 2 dp taller than wide)
    expect(board.height * view.gridFactor()).toBeCloseTo(BOARD_MIN, -1);
    expect(board.height * view.gridFactor() + 2 * board.verticalPadding).toBeGreaterThan(270);
    const root = view.container.firstElementChild as HTMLElement;
    expect(getComputedStyle(root).overflowY).toBe('auto');
  });

  it('keeps the legend below in a wide box too narrow for a side column', () => {
    const view = mount();
    layoutAt(view.container, 400, 270);
    expect(view.beside()).toBe(false);
  });

  it.each([
    ['below', 390, 700],
    ['beside', 800, 335],
  ])('reads grid then legend with the legend %s', (_, width, height) => {
    const view = mount();
    layoutAt(view.container, width, height);
    const legend = view.getByText(board.legend);
    for (const label of [board.cell, board.last]) {
      expect(view.node(label).compareDocumentPosition(legend) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});
