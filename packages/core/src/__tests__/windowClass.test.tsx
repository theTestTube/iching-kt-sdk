/**
 * Window size classes (dp) and `useContainerSize`.
 *
 * Framework: Vitest + @testing-library/react (via react-native-web)
 */

import React from 'react';
import { act, render } from '@testing-library/react';
import { Text } from 'react-native';
import { heightClass, widthClass, windowClass, useContainerSize } from '../windowClass';

describe('widthClass', () => {
  it.each([
    [0, 'compact'],
    [599, 'compact'],
    [600, 'medium'],
    [839, 'medium'],
    [840, 'expanded'],
    [1199, 'expanded'],
    [1200, 'large'],
    [1599, 'large'],
    [1600, 'extra-large'],
    [3000, 'extra-large'],
  ])('%i dp is %s', (width, expected) => {
    expect(widthClass(width)).toBe(expected);
  });
});

describe('heightClass', () => {
  it.each([
    [0, 'compact'],
    [479, 'compact'],
    [480, 'medium'],
    [899, 'medium'],
    [900, 'expanded'],
    [2000, 'expanded'],
  ])('%i dp is %s', (height, expected) => {
    expect(heightClass(height)).toBe(expected);
  });
});

describe('windowClass', () => {
  it('pairs both classes', () => {
    expect(windowClass(844, 390)).toEqual({ width: 'expanded', height: 'compact' });
    expect(windowClass(390, 844)).toEqual({ width: 'compact', height: 'medium' });
  });
});

describe('useContainerSize', () => {
  it('is zero until measured, then follows onLayout', () => {
    let hook!: ReturnType<typeof useContainerSize>;
    const Probe = () => {
      hook = useContainerSize();
      return <Text>{`${hook.width}x${hook.height}`}</Text>;
    };
    const { getByText } = render(<Probe />);
    expect(getByText('0x0')).toBeTruthy();
    act(() => {
      hook.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 200 } } } as never);
    });
    expect(getByText('320x200')).toBeTruthy();
  });
});
