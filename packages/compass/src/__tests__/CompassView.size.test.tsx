/**
 * CompassView keeps its rose inside the container it is given (#903).
 *
 * The compass already sized its rose from the space it measured; this pins that it still
 * does at the two widths the boards were resized for — 320 dp and 1024 dp — so the board
 * work cannot starve it.
 */

import React from 'react';
import { render, act } from '@testing-library/react';
import { CompassView } from '../views/CompassView';
import { createMockContext } from './testContext';

/** The layout event react-native-web delivers from its ResizeObserver; jsdom has none. */
function layoutAt(container: HTMLElement, width: number, height: number) {
  const node = container.firstElementChild as HTMLElement & {
    __reactLayoutHandler?: (event: unknown) => void;
  };
  const handler = node.__reactLayoutHandler;
  if (!handler) throw new Error('the compass registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }));
}

const px = (node: Element | null | undefined, property: 'width' | 'height') => {
  if (!node) throw new Error('nothing rendered');
  return parseFloat(getComputedStyle(node as HTMLElement)[property]);
};

describe('CompassView rose size', () => {
  it.each([320, 1024])('renders the rose inside a %i dp container', (width) => {
    const { container } = render(<CompassView context={createMockContext()} />);

    layoutAt(container, width, width);
    const rose = container.firstElementChild?.children[0];

    expect(px(rose, 'width')).toBeCloseTo(width * 0.92);
    expect(px(rose, 'height')).toBeCloseTo(width * 0.92);
    expect(px(rose, 'width')).toBeLessThanOrEqual(width);
  });

  it('follows the short side of a container that is wider than it is tall', () => {
    const { container } = render(<CompassView context={createMockContext()} />);

    layoutAt(container, 1024, 700);
    const rose = container.firstElementChild?.children[0];

    expect(px(rose, 'width')).toBeCloseTo(700 * 0.92);
    expect(px(rose, 'width')).toBeLessThanOrEqual(700);
  });
});