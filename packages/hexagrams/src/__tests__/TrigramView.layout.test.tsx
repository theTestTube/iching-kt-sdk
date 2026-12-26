/** TrigramView in a wide and a tall container (#953). */
import React from 'react';
import { render, act } from '@testing-library/react';
import { getTrigram, getTrigramTranslation } from '@iching-kt/data-hexagrams';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { TrigramView } from '../TrigramView';

const createMockContext = (overrides: Partial<KnowletContext> = {}): KnowletContext => ({
  situations: {},
  settings: {},
  language: 'en',
  colorScheme: 'light',
  translationPreferences: DEFAULT_TRANSLATION_PREFERENCES,
  jumpTo: vi.fn(),
  pushView: vi.fn(),
  popView: vi.fn(),
  currentView: null,
  emitOutput: vi.fn(),
  showKnowletSelector: vi.fn(),
  ...overrides,
});

/** The layout event react-native-web delivers from its ResizeObserver; jsdom has none. */
function layoutAt(node: Element, width: number, height: number) {
  const handler = (node as Element & { __reactLayoutHandler?: (event: unknown) => void }).__reactLayoutHandler;
  if (!handler) throw new Error('the node registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }));
}

const css = (node: Element) => getComputedStyle(node as HTMLElement);

const trigram = getTrigram('heaven')!;
const { description } = getTrigramTranslation('heaven', 'en')!;

const glyph = (scope: Element) =>
  [...scope.querySelectorAll('div')].find((n) => n.textContent === trigram.unicode && !n.children.length)!;

describe('TrigramView layout', () => {
  it('stacks the glyph over the description in a tall box, at today’s size', () => {
    const view = render(<TrigramView context={createMockContext()} />);
    layoutAt(view.getByTestId('hero-list'), 390, 700);
    expect(view.queryByTestId('hero-pane')).toBeNull();
    expect(parseFloat(css(glyph(view.container)).fontSize)).toBe(120);
  });

  it.each([1, 1.25])('fits the glyph beside the description in a wide box at screen scale %s', (scale) => {
    const view = render(<TrigramView context={createMockContext({ scale })} />);
    layoutAt(view.getByTestId('hero-list'), 800, 300);
    const hero = view.getByTestId('hero-pane');
    expect(view.getByTestId('list-pane').textContent).toContain(description);
    expect(hero.textContent).not.toContain(description);
    // the 285 dp hero block, at the fitted glyph's factor, stays inside the pane
    const fit = parseFloat(css(glyph(hero)).fontSize) / 120;
    expect(285 * fit * scale + 40 * scale).toBeLessThanOrEqual(300 + 0.1);
  });
});
