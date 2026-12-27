/**
 * HeroList (#953): stacked in a tall box, hero beside list in a wide one, and not shown
 * until the box is measured.
 */
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import { Text } from 'react-native';
import { HeroList } from '../HeroList';

/** The layout event react-native-web delivers from its ResizeObserver; jsdom has none. */
function layoutAt(node: Element, width: number, height: number, y = 0) {
  const handler = (node as Element & { __reactLayoutHandler?: (event: unknown) => void }).__reactLayoutHandler;
  if (!handler) throw new Error('the node registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y, width, height } } }));
}

/**
 * A drag starting on a scroll view. react-native-web never reports one from a DOM event, so the
 * handler is called as the device would.
 */
function drag(node: Element) {
  let fiber = (node as any)[Object.keys(node).find((key) => key.startsWith('__reactFiber'))!];
  while (fiber && !fiber.memoizedProps?.onScrollBeginDrag) fiber = fiber.return;
  if (!fiber) throw new Error('the node registers no onScrollBeginDrag handler');
  act(() => fiber.memoizedProps.onScrollBeginDrag({ nativeEvent: {} }));
}

const css = (node: Element) => getComputedStyle(node as HTMLElement);

const mount = () =>
  render(
    <HeroList
      backgroundColor="#fff"
      stackedHero={<Text>stacked</Text>}
      hero={({ width, height }) => <Text>{`hero ${width}x${height}`}</Text>}
      list={<Text>list</Text>}
    />,
  );

/** Every offset a scroll view was told to go to; jsdom implements no scrolling. */
let scrolled: number[] = [];
const nativeScroll = HTMLElement.prototype.scroll;
beforeEach(() => {
  vi.useFakeTimers();
  scrolled = [];
  HTMLElement.prototype.scroll = function (options?: unknown) {
    // The offset moves, so a later scroll event reports it, as in a browser.
    this.scrollTop = (options as ScrollToOptions).top!;
    scrolled.push(this.scrollTop);
  };
});
afterEach(() => {
  vi.useRealTimers();
  HTMLElement.prototype.scroll = nativeScroll;
});

describe('HeroList', () => {
  it('lays out the stacked tree, unshown, until measured', () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    expect(css(root).opacity).toBe('0');
    expect(view.getByText('stacked')).toBeTruthy();
    layoutAt(root, 390, 700);
    expect(css(root).opacity).not.toBe('0');
  });

  it('puts the hero pane, half the box wide, before the list in a wide box', () => {
    const view = mount();
    layoutAt(view.getByTestId('hero-list'), 800, 335);
    expect(view.queryByText('stacked')).toBeNull();
    const hero = view.getByTestId('hero-pane');
    const list = view.getByTestId('list-pane');
    expect(hero.textContent).toBe('hero 400x335');
    expect(list.textContent).toBe('list');
    expect(view.getByTestId('hero-list').children).toHaveLength(2);
    expect(hero.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ['at an aspect of 1.4', 560, 400, false],
    ['just above 1.4', 565, 400, true],
    ['too narrow for two panes', 470, 270, false],
    ['with no height measured', 800, 0, false],
  ])('is %s', (_, width, height, wide) => {
    const view = mount();
    layoutAt(view.getByTestId('hero-list'), width, height);
    expect(view.queryByTestId('hero-pane') !== null).toBe(wide);
  });

  it('keeps the same scroll view, at the same place in the list, when the box turns', () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 390, 700);
    const list = view.getByTestId('list-pane');
    layoutAt(view.getByTestId('list-start'), 390, 200, 200);
    list.scrollTop = 260;
    fireEvent.scroll(list);

    layoutAt(root, 800, 335);
    expect(view.getByTestId('list-pane')).toBe(list);
    layoutAt(list.firstElementChild!, 400, 500); // the content reports its new size
    layoutAt(root, 390, 700);
    expect(view.getByTestId('list-pane')).toBe(list);
    layoutAt(list.firstElementChild!, 390, 900);
    layoutAt(view.getByTestId('list-start'), 390, 0, 200); // the hero is mounted and measured anew

    expect(scrolled).toEqual([60, 260]);
  });

  it('finds the place in the list of a board that was first drawn wide', () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 800, 335);
    const list = view.getByTestId('list-pane');
    list.scrollTop = 60;
    fireEvent.scroll(list);

    layoutAt(root, 390, 700);
    layoutAt(list.firstElementChild!, 390, 900);
    expect(scrolled).toEqual([]); // the hero's height is not known yet
    layoutAt(view.getByTestId('list-start'), 390, 0, 200);

    expect(scrolled).toEqual([260]);
  });

  /** A wide board scrolled 100 down the list, turned tall before its hero is measured. */
  const turnedTall = () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 900, 500);
    const list = view.getByTestId('list-pane');
    list.scrollTop = 100;
    fireEvent.scroll(list);
    layoutAt(root, 673, 800);
    layoutAt(list.firstElementChild!, 673, 900);
    layoutAt(view.getByTestId('list-start'), 673, 0, 200);
    return { view, list };
  };

  it('follows the start of the list when the hero is measured after the place was restored', () => {
    const { view } = turnedTall();
    layoutAt(view.getByTestId('list-start'), 673, 0, 320);
    expect(scrolled[scrolled.length - 1]).toBe(420);
  });

  /** A scroll past react-native-web's scroll throttle, which would drop one right after another. */
  const scrollLater = (list: HTMLElement, y: number) => {
    vi.advanceTimersByTime(200);
    list.scrollTop = y;
    fireEvent.scroll(list);
  };

  /** The sizes a scroll event reports, which jsdom leaves at 0. */
  const sized = (list: HTMLElement, content: number, viewport: number) => {
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: content });
    Object.defineProperty(list, 'offsetHeight', { configurable: true, value: viewport });
  };

  it('moves with the list when the first scroll was clamped', () => {
    const { view, list } = turnedTall();
    scrollLater(list, 250); // the shorter content could not reach 300
    layoutAt(view.getByTestId('list-start'), 673, 0, 320);
    expect(scrolled[scrolled.length - 1]).toBe(420);
  });

  /**
   * A wide 673 by 500 box, 70 into a list 429 high, turned tall under a hero drawn 314 high
   * that then measures itself at 434: the first scroll is clamped above the list.
   */
  const clampedAboveList = () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 900, 500);
    const list = view.getByTestId('list-pane');
    list.scrollTop = 70;
    fireEvent.scroll(list);
    layoutAt(root, 673, 500);
    layoutAt(list.firstElementChild!, 673, 743);
    layoutAt(view.getByTestId('list-start'), 673, 0, 314);
    sized(list, 743, 500);
    scrollLater(list, 243);
    return { view, list, root };
  };

  it.each(['list-start', 'the content size'])('follows a clamp above the list when %s is reported first', (first) => {
    const { view, list } = clampedAboveList();
    const reports = [
      () => layoutAt(view.getByTestId('list-start'), 673, 0, 434),
      () => layoutAt(list.firstElementChild!, 673, 863),
    ];
    for (const report of first === 'list-start' ? reports : reports.reverse()) report();
    expect(scrolled[scrolled.length - 1]).toBe(504);
  });

  it('keeps the place through a clamped turn and back to wide', () => {
    const { view, list, root } = clampedAboveList();
    layoutAt(root, 900, 500);
    layoutAt(list.firstElementChild!, 450, 429);
    expect(scrolled[scrolled.length - 1]).toBe(70);
  });

  it.each([
    ['drags', (list: HTMLElement) => drag(list)],
    ['scrolls without a drag', () => {}],
  ])('leaves a reader who %s back up to the hero where they are', (_, start) => {
    const { view, list } = turnedTall();
    sized(list, 900, 500);
    scrollLater(list, 300);
    start(list);
    scrollLater(list, 50);
    layoutAt(view.getByTestId('list-start'), 673, 0, 320);
    layoutAt(list.firstElementChild!, 673, 1020);
    expect(scrolled).toEqual([300]);
  });

  it('still follows a header that grows under a reader in the list', () => {
    const { view, list } = turnedTall();
    sized(list, 900, 500);
    scrollLater(list, 300);
    scrollLater(list, 350);
    layoutAt(view.getByTestId('list-start'), 673, 0, 320);
    expect(scrolled).toEqual([300, 470]);
  });
  /** Wide, 100 into the list, past react-native-web's trailing scroll event, then turned tall. */
  const turnedTallSettled = (list0: number) => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 900, 500);
    const list = view.getByTestId('list-pane');
    list.scrollTop = list0;
    fireEvent.scroll(list);
    vi.advanceTimersByTime(200);
    return { view, root, list };
  };

  it('is not released by a late event that carries the offset from before the restore', () => {
    const { view, root, list } = turnedTallSettled(100);
    layoutAt(root, 673, 500);
    layoutAt(list.firstElementChild!, 673, 900);
    layoutAt(view.getByTestId('list-start'), 673, 0, 200);
    sized(list, 900, 500);
    scrollLater(list, 100);
    layoutAt(view.getByTestId('list-start'), 673, 0, 320);
    expect(scrolled[scrolled.length - 1]).toBe(420);
  });

  it('is not released by a clamped event delivered after the content has grown', () => {
    const { view, root, list } = turnedTallSettled(70);
    layoutAt(root, 673, 500);
    layoutAt(list.firstElementChild!, 673, 743);
    layoutAt(view.getByTestId('list-start'), 673, 0, 314);
    sized(list, 863, 500);
    scrollLater(list, 243);
    layoutAt(view.getByTestId('list-start'), 673, 0, 434);
    expect(scrolled[scrolled.length - 1]).toBe(504);
  });

  // A restore that does not move the list sends no event, so the next one is the reader's.
  // Exactly one event each time: react-native-web's trailing one would release the place anyway.
  it('is released by one scroll after a restore to where the list already is', () => {
    const view = render(<HeroList backgroundColor="#fff" hero={() => null} list={null} stacked={<Text>all</Text>} />);
    const root = view.getByTestId('hero-list');
    layoutAt(root, 390, 700);
    const list = view.getByTestId('list-pane');
    sized(list, 1500, 700);
    scrollLater(list, 120);
    vi.advanceTimersByTime(200);

    layoutAt(root, 800, 335);
    layoutAt(list.firstElementChild!, 400, 1400);
    scrollLater(list, 300);
    layoutAt(root, 390, 700);
    layoutAt(list.firstElementChild!, 390, 1500);

    expect(scrolled[scrolled.length - 1]).toBe(300);
  });

  it('is released by one scroll after growing content asks for the same place again', () => {
    const view = mount();
    const root = view.getByTestId('hero-list');
    layoutAt(root, 390, 700);
    const list = view.getByTestId('list-pane');
    layoutAt(view.getByTestId('list-start'), 390, 0, 200);
    scrollLater(list, 320);
    vi.advanceTimersByTime(200);

    layoutAt(root, 800, 335);
    sized(list, 1500, 335);
    layoutAt(list.firstElementChild!, 400, 1500);
    scrollLater(list, 120);
    vi.advanceTimersByTime(200);
    layoutAt(list.firstElementChild!, 400, 1520);
    scrollLater(list, 300);
    layoutAt(root, 390, 700);
    layoutAt(list.firstElementChild!, 390, 1500);
    layoutAt(view.getByTestId('list-start'), 390, 0, 200);

    expect(scrolled[scrolled.length - 1]).toBe(500);
  });

  it('is released by one scroll after a clamped restore that cannot move the list', () => {
    const { view, list } = clampedAboveList();
    sized(list, 863, 500);
    layoutAt(list.firstElementChild!, 673, 863);
    scrollLater(list, 363);
    vi.advanceTimersByTime(200);
    layoutAt(view.getByTestId('list-start'), 673, 0, 434);
    const asked = scrolled.length;
    scrollLater(list, 100);
    layoutAt(list.firstElementChild!, 673, 883);

    expect(scrolled).toHaveLength(asked);
  });

  it('is released by one scroll after a header that shrinks is reported before the content', () => {
    const { view, list } = clampedAboveList();
    sized(list, 726, 500);
    scrollLater(list, 226);
    vi.advanceTimersByTime(200);
    layoutAt(view.getByTestId('list-start'), 673, 0, 297);
    layoutAt(list.firstElementChild!, 673, 726);
    const asked = scrolled.length;
    scrollLater(list, 100);
    layoutAt(list.firstElementChild!, 673, 746);

    expect(scrolled).toHaveLength(asked);
  });

});
