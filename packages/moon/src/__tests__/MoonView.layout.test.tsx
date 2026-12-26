/** MoonView in a wide and a tall container (#953). */
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { MoonView } from '../MoonView';
import { PHASE_ORDER } from '@iching-kt/provider-moon-phase';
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
function layoutAt(node: Element, width: number, height: number, y = 0) {
  const handler = (node as Element & { __reactLayoutHandler?: (event: unknown) => void }).__reactLayoutHandler;
  if (!handler) throw new Error('the node registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y, width, height } } }));
}

const css = (node: Element) => getComputedStyle(node as HTMLElement);

const MARKER = getTranslation('en').phases[PHASE_ORDER[0]].lunarDayRange;
const context = (scale: number) =>
  createMockContext({ scale, situations: { 'moon-phase': { phaseName: PHASE_ORDER[0], phaseProgress: 0.5 } } as never });

/** The sliding header: the one node inside `scope` that measures its own width. */
const header = (scope: Element) =>
  [...scope.querySelectorAll('div')].find(
    (node) =>
      typeof (node as any).__reactLayoutHandler === 'function' &&
      // Not the hero list's own nodes: its root, its mark and each scroll view's content.
      !['hero-list', 'list-start'].includes(node.getAttribute('data-testid') ?? '') &&
      !node.parentElement?.getAttribute('data-testid')?.endsWith('-pane'),
  )!;

describe('MoonView layout', () => {
  it('stacks the header over the details in a tall box, at the width fit', () => {
    const view = render(<MoonView context={context(1)} />);
    layoutAt(view.getByTestId('hero-list'), 390, 700);
    expect(view.queryByTestId('hero-pane')).toBeNull();
    layoutAt(header(view.container), 350, 200);
    expect(parseFloat(css(header(view.container)).height)).toBeCloseTo(200);
  });

  it.each([1, 1.25])('fits the hero beside the details in a wide box at screen scale %s', (scale) => {
    const view = render(<MoonView context={context(scale)} />);
    layoutAt(view.getByTestId('hero-list'), 800, 300);
    const hero = view.getByTestId('hero-pane');
    const list = view.getByTestId('list-pane');
    expect(hero.textContent).toContain(MARKER);
    expect(list.textContent).not.toContain(MARKER);
    expect(list.textContent!.length).toBeGreaterThan(0);

    layoutAt(header(hero), 400 - 40 * scale, 200);
    const height = parseFloat(css(header(hero)).height);
    expect(height).toBeGreaterThanOrEqual(140);
    expect(height).toBeLessThanOrEqual(Math.max(300 - 114 * scale, 140) + 0.1);
  });

  it('keeps the place in the list when a wide box turns tall and the header then grows', () => {
    vi.useFakeTimers();
    const scrolled: number[] = [];
    const nativeScroll = HTMLElement.prototype.scroll;
    HTMLElement.prototype.scroll = function (options?: unknown) {
      // The offset moves, so a later scroll event reports it, as in a browser.
      this.scrollTop = (options as ScrollToOptions).top!;
      scrolled.push(this.scrollTop);
    };
    try {
      const view = render(<MoonView context={context(1)} />);
      const root = view.getByTestId('hero-list');
      layoutAt(root, 900, 500);
      const list = view.getByTestId('list-pane');
      list.scrollTop = 100;
      fireEvent.scroll(list);

      layoutAt(root, 673, 800);
      // The list starts under the header, which is drawn at its reference height until measured.
      const headerHeight = () => parseFloat(css(header(view.container)).height);
      const reference = headerHeight();
      layoutAt(list.firstElementChild!, 673, 900);
      layoutAt(view.getByTestId('list-start'), 633, 0, reference);
      // The header is not at its full height yet, so the scroll is clamped above the list.
      vi.advanceTimersByTime(200);
      list.scrollTop = reference - 40;
      fireEvent.scroll(list);
      layoutAt(header(view.container), 633, reference);
      const grown = headerHeight();
      expect(grown).toBeGreaterThan(reference);
      layoutAt(view.getByTestId('list-start'), 633, 0, grown);

      expect(scrolled[scrolled.length - 1]).toBeCloseTo(100 + grown);
    } finally {
      HTMLElement.prototype.scroll = nativeScroll;
      vi.useRealTimers();
    }
  });
});
