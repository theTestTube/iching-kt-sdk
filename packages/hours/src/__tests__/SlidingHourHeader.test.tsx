/**
 * SlidingHourHeader sizes itself from the width it is given (#903).
 *
 * The header used to hold a fixed 200 dp height and a 96 dp shichen whatever room it had.
 * These tests drive its layout event and read the height and glyphs it rendered at the
 * reference width, on a small phone, and on a large display where the cap holds.
 */

import React from 'react';
import { render, act } from '@testing-library/react';
import { SlidingHourHeader } from '../SlidingHourHeader';

const info = (branch: string) => ({ chinese: branch, pinyin: branch, animal: 'Rat' });

const props = {
  branch: 'zi' as const,
  getBranchInfo: info,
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

describe('SlidingHourHeader sizes', () => {
  it('renders today’s 200 dp header at the reference width', () => {
    const { container } = render(<SlidingHourHeader {...props} />);
    layoutAt(container, 350); // a 390 dp phone, which pads 20 dp a side

    expect(size(container.firstElementChild, 'height')).toBeCloseTo(200);
    const [chinese, origin, animal] = hero(container);
    expect(size(chinese, 'fontSize')).toBeCloseTo(96); // shichen
    expect(size(animal, 'fontSize')).toBeCloseTo(28); // animal
    expect(size(origin.children[0], 'fontSize')).toBeCloseTo(18); // pinyin
  });

  it('shrinks on a 320 dp phone and stops at the cap on a 1024 dp display', () => {
    const { container } = render(<SlidingHourHeader {...props} />);

    layoutAt(container, 280); // 320 dp less the screen's padding
    expect(size(container.firstElementChild, 'height')).toBeCloseTo(160);
    expect(size(hero(container)[0], 'fontSize')).toBeCloseTo(76.8);

    layoutAt(container, 1024);
    expect(size(container.firstElementChild, 'height')).toBeCloseTo(320);
    expect(size(hero(container)[0], 'fontSize')).toBeCloseTo(153.6);
  });
});