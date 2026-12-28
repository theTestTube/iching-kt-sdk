/** HexagramView in a wide and a tall container (#954). */
import React from 'react';
import { render, act } from '@testing-library/react';
import { getHexagram, getHexagramTranslationBySource } from '@iching-kt/data-hexagrams';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { HexagramView } from '../HexagramView';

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
  inputData: { type: 'hexagram', value: { hexagramNumber: 1, changingLines: [2] } },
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

const hexagram = getHexagram(1)!;
const { judgment, image, name, lines } = getHexagramTranslationBySource(1, 'en', 'legge')!;
const changing = lines!.find((line) => line.position === 2)!.text;

const glyphSize = (scope: Element) =>
  parseFloat(
    getComputedStyle(
      [...scope.querySelectorAll('div')].find((n) => n.textContent === hexagram.unicode && !n.children.length)!,
    ).fontSize,
  );

/**
 * jsdom lays nothing out, so the hero's height is summed from its styles: a text is one line,
 * a row is its tallest child, a column the sum of its children.
 */
function heightOf(node: Element): number {
  const style = getComputedStyle(node as HTMLElement);
  const px = (value: string) => parseFloat(value) || 0;
  const children = [...node.children].map(heightOf);
  const content = children.length
    ? style.flexDirection === 'row'
      ? Math.max(...children)
      : children.reduce((sum, h) => sum + h, 0)
    : node.textContent
      ? px(style.lineHeight) || px(style.fontSize || '14px') * 1.25
      : 0;
  return (
    content +
    px(style.paddingTop) + px(style.paddingBottom) +
    px(style.marginTop) + px(style.marginBottom) +
    px(style.borderTopWidth) + px(style.borderBottomWidth)
  );
}

const renderDetail = (context = createMockContext()) => render(<HexagramView context={context} />);

describe('HexagramView layout', () => {
  it('is one column in a tall box, at today’s size', () => {
    const view = renderDetail();
    layoutAt(view.getByTestId('hero-list'), 390, 700);
    expect(view.queryByTestId('hero-pane')).toBeNull();
    const text = view.getByTestId('list-pane').textContent!;
    expect(text).toContain(name);
    expect(text.indexOf('Lower')).toBeLessThan(text.indexOf(judgment));
    expect(glyphSize(view.container)).toBe(120);
  });

  it('keeps the hero and trigrams on the left and the text on the right in a wide box', () => {
    const view = renderDetail();
    layoutAt(view.getByTestId('hero-list'), 800, 300);
    const hero = view.getByTestId('hero-pane');
    const list = view.getByTestId('list-pane');
    for (const part of [hexagram.unicode, name, 'Upper', 'Lower']) {
      expect(hero.textContent).toContain(part);
      expect(list.textContent).not.toContain(part);
    }
    for (const part of [judgment, image, changing, 'Binary']) {
      expect(list.textContent).toContain(part);
      expect(hero.textContent).not.toContain(part);
    }
  });

  it.each([
    [1, 800, 310],
    [1.25, 1000, 403],
    [1, 1280, 700],
  ])('shows the whole hero, trigrams included, at screen scale %s in a %sx%s box', (scale, width, height) => {
    const view = renderDetail(createMockContext({ scale }));
    layoutAt(view.getByTestId('hero-list'), width, height);
    const hero = view.getByTestId('hero-pane').firstElementChild!;
    expect(hero.textContent).toContain('Lower');
    expect(heightOf(hero)).toBeLessThanOrEqual(height);
  });

  it('puts the trigrams beside the figure only in a short pane', () => {
    const view = renderDetail();
    const figureAndTrigramsShareARow = () => {
      const row = view.getByTestId('hexagram-figure').parentElement!;
      return getComputedStyle(row).flexDirection === 'row';
    };
    layoutAt(view.getByTestId('hero-list'), 800, 310);
    expect(figureAndTrigramsShareARow()).toBe(true);
    // first in the pane: a name or meaning that wraps grows below the trigrams, not above them
    const row = view.getByTestId('hexagram-figure').parentElement!;
    expect(row.previousElementSibling).toBeNull();
    const short = glyphSize(view.getByTestId('hero-pane'));
    layoutAt(view.getByTestId('hero-list'), 1280, 700);
    expect(figureAndTrigramsShareARow()).toBe(false);
    expect(glyphSize(view.getByTestId('hero-pane'))).toBeGreaterThan(short);
  });

  it('stays on the same hexagram, with the same list, when the box turns both ways', () => {
    const context = createMockContext();
    const view = renderDetail(context);
    layoutAt(view.getByTestId('hero-list'), 390, 700);
    const list = view.getByTestId('list-pane');
    for (const [width, height] of [[800, 300], [390, 700]] as const) {
      layoutAt(view.getByTestId('hero-list'), width, height);
      expect(view.getByTestId('list-pane')).toBe(list);
      expect(view.getByText(judgment)).toBeTruthy();
    }
    expect(context.popView).not.toHaveBeenCalled();
  });
});
