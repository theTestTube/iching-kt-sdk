/**
 * SlidingMoonHeader sizes itself from the width it is given (#903).
 *
 * The header used to hold a fixed 200 dp height and a 96 dp hero whatever room it had.
 * These tests drive its layout event and read the height and glyphs it rendered at the
 * reference width, on a small phone, and on a large display where the cap holds.
 */

import React from 'react';
import { render, act } from '@testing-library/react';
import { SlidingMoonHeader } from '../SlidingMoonHeader';

const display = (phaseId: string) => ({
  heroSymbol: '☳',
  phaseName: phaseId,
  chinese: '震',
  pinyin: 'zhen',
});

const props = {
  phaseId: 'new_moon' as const,
  getPhaseDisplay: display,
  hideOriginRef: false,
  textColor: '#000',
  textSecondaryColor: '#666',
};

/** The layout event react-native-web delivers from its ResizeObserver; jsdom has none. */
function layoutAt(container: HTMLElement, width: number) {
  const node = container.firstElementChild as HTMLElement & {
    __reactLayoutHandler?: (event: unknown) => void;
  };
  const handler = node.__reactLayoutHandler;
  if (!handler) throw new Error('the header registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height: 200 } } }));
}

const size = (node: Element | null | undefined, property: 'height' | 'fontSize') => {
  if (!node) throw new Error('nothing rendered');
  return parseFloat(getComputedStyle(node as HTMLElement)[property]);
};

/** The centre slot: the header renders five, `SLOTS = [-2, -1, 0, 1, 2]`. */
const hero = (container: HTMLElement) => {
  const slot = (container.firstElementChild as HTMLElement | null)?.children[2];
  if (!slot) throw new Error('no centre slot');
  return slot.children;
};

describe('SlidingMoonHeader sizes', () => {
  it('renders today’s 200 dp header at the reference width', () => {
    const { container } = render(<SlidingMoonHeader {...props} />);
    layoutAt(container, 350); // a 390 dp phone, which pads 20 dp a side

    expect(size(container.firstElementChild, 'height')).toBeCloseTo(200);
    const [symbol, origin, phaseName] = hero(container);
    expect(size(symbol, 'fontSize')).toBeCloseTo(96); // hero symbol
    expect(size(origin.children[0], 'fontSize')).toBeCloseTo(18); // chinese
    expect(size(origin.children[1], 'fontSize')).toBeCloseTo(14); // pinyin
    expect(size(phaseName, 'fontSize')).toBeCloseTo(28); // phase name
  });

  it('shrinks on a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<SlidingMoonHeader {...props} />);

    layoutAt(container, 280); // 320 dp less the screen's padding
    expect(size(container.firstElementChild, 'height')).toBeCloseTo(160);
    expect(size(hero(container)[0], 'fontSize')).toBeCloseTo(76.8);

    layoutAt(container, 1024);
    expect(size(container.firstElementChild, 'height')).toBeCloseTo(320);
    expect(size(hero(container)[0], 'fontSize')).toBeCloseTo(153.6);
  });
});