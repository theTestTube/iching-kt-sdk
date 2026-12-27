/** ElementsView in a wide and a tall container (#953). */
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { ElementsView } from '../ElementsView';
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

const t = getTranslation('en');
const water = () => createMockContext({ inputData: { type: 'element', value: 'water' } });

/** The pentagram's canvas: the parent of its five nodes. The wood node carries 木. */
const canvas = (scope: Element) => {
  const glyph = [...scope.querySelectorAll('div')].filter((n) => n.textContent === '木' && !n.children.length).pop()!;
  return glyph.parentElement!.parentElement!;
};

describe('ElementsView layout', () => {
  it('keeps the stacked order and the 300 dp pentagram in a tall box', () => {
    const view = render(<ElementsView context={water()} />);
    layoutAt(view.getByTestId('hero-list'), 390, 800);
    expect(view.queryByTestId('hero-pane')).toBeNull();
    expect(parseFloat(css(canvas(view.container)).width)).toBe(300);
    const text = view.container.textContent!;
    expect(text.indexOf(t.elements.water.description)).toBeLessThan(text.indexOf('木'));
    expect(text.indexOf('木')).toBeLessThan(text.indexOf(t.labels.trigram + ':'));
  });

  it.each([1, 1.25])('fits the pentagram beside the details in a wide box at screen scale %s', (scale) => {
    const view = render(<ElementsView context={createMockContext({ scale, inputData: water().inputData })} />);
    layoutAt(view.getByTestId('hero-list'), 800, 335);
    const hero = view.getByTestId('hero-pane');
    const list = view.getByTestId('list-pane');
    expect(list.textContent).toContain(t.elements.water.description);
    expect(hero.textContent).not.toContain(t.elements.water.description);
    const side = parseFloat(css(canvas(hero)).width);
    expect(side).toBeGreaterThanOrEqual(200);
    expect(side).toBeLessThanOrEqual(Math.max(335 - 40 * scale, 200) + 0.1);
  });

  it('keeps the pentagram on the left before and after an element is chosen', () => {
    const view = render(<ElementsView context={createMockContext()} />);
    layoutAt(view.getByTestId('hero-list'), 800, 335);
    fireEvent.click(canvas(view.getByTestId('hero-pane')).firstElementChild!);
    expect(canvas(view.getByTestId('hero-pane'))).toBeTruthy();
    expect(view.getByTestId('list-pane').textContent).toContain(t.elements.fire.chinese);
  });
});
