/** YinYangView in a wide and a tall container (#953). */
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { YinYangView } from '../YinYangView';
import { getTranslation } from '../data';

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

const { yin, yang } = getTranslation('en').polarities;

/** The big glyph of the header: the last of the glyph's renderings, after the toggle's. */
const glyph = (scope: Element, chinese: string) =>
  [...scope.querySelectorAll('div')].filter((node) => node.textContent === chinese && !node.children.length).pop()!;

describe('YinYangView layout', () => {
  it('stacks the header over the description in a tall box, at today’s size', () => {
    const view = render(<YinYangView context={createMockContext()} />);
    layoutAt(view.getByTestId('hero-list'), 390, 700);
    expect(view.queryByTestId('hero-pane')).toBeNull();
    expect(parseFloat(css(glyph(view.container, yin.chinese)).fontSize)).toBe(72);
  });

  it.each([1, 1.25])('fits the header beside the details in a wide box at screen scale %s', (scale) => {
    const view = render(<YinYangView context={createMockContext({ scale })} />);
    const root = view.getByTestId('hero-list');
    layoutAt(root, 800, 335);
    const hero = view.getByTestId('hero-pane');
    expect(view.getByTestId('list-pane').textContent).toContain(yin.description);
    expect(hero.textContent).not.toContain(yin.description);
    const fitted = parseFloat(css(glyph(hero, yin.chinese)).fontSize);
    // the 176 dp block the glyph belongs to stays inside what the toggle leaves
    expect((fitted / 72) * 176 * scale).toBeLessThanOrEqual(335 - 123 * scale + 0.1);

    layoutAt(root, 1200, 600);
    expect(parseFloat(css(glyph(view.getByTestId('hero-pane'), yin.chinese)).fontSize)).toBeGreaterThan(fitted);
  });

  it('keeps the chosen polarity when the box turns', () => {
    const view = render(<YinYangView context={createMockContext()} />);
    const root = view.getByTestId('hero-list');
    layoutAt(root, 390, 700);
    fireEvent.click(view.getByText(yang.pinyin)); // only the toggle shows it
    layoutAt(root, 800, 335);
    expect(view.getByTestId('list-pane').textContent).toContain(yang.description);
  });
});
