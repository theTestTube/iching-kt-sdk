/** The chosen view of the hours knowlet survives a container size change (#954). */
import React, { useState } from 'react';
import { render, act } from '@testing-library/react';
import type { KnowletContext } from '@iching-kt/core';
import { DEFAULT_TRANSLATION_PREFERENCES } from '@iching-kt/core';
import { hoursKnowlet } from '../index';

/** A host that holds the chosen view, as the app's provider does. */
function Host() {
  const [currentView, setCurrentView] = useState<KnowletContext['currentView']>({
    id: 'hexagram-detail',
    params: { hexagramNumber: 23 },
  });
  const context: KnowletContext = {
    situations: {},
    settings: {},
    language: 'en',
    colorScheme: 'light',
    translationPreferences: DEFAULT_TRANSLATION_PREFERENCES,
    jumpTo: vi.fn(),
    pushView: (id, params) => setCurrentView({ id, params }),
    popView: () => setCurrentView(null),
    currentView,
    emitOutput: vi.fn(),
    showKnowletSelector: vi.fn(),
  };
  const View = hoursKnowlet.View;
  return <View context={context} />;
}

/** The layout event react-native-web delivers from its ResizeObserver; jsdom has none. */
function layoutAt(node: Element, width: number, height: number) {
  const handler = (node as Element & { __reactLayoutHandler?: (event: unknown) => void }).__reactLayoutHandler;
  if (!handler) throw new Error('the node registers no onLayout handler');
  act(() => handler({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }));
}

describe('hours knowlet, hexagram detail', () => {
  it('keeps the chosen view open from one column to two panes and back', () => {
    const view = render(<Host />);
    for (const [width, height, panes] of [[390, 700, false], [800, 300, true], [390, 700, false]] as const) {
      layoutAt(view.getByTestId('hero-list'), width, height);
      expect(view.queryByTestId('hero-pane') !== null).toBe(panes);
      expect(view.getByText('#23')).toBeTruthy();
    }
  });
});
