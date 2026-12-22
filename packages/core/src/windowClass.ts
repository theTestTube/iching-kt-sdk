import { useCallback, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';

/**
 * Android window size classes (dp), the contract the landscape layouts branch on.
 * A class is read from the window (or a measured container) and never from the device.
 */
export type WidthClass = 'compact' | 'medium' | 'expanded' | 'large' | 'extra-large';
export type HeightClass = 'compact' | 'medium' | 'expanded';

export interface WindowClass {
  width: WidthClass;
  height: HeightClass;
}

/** Lower bound, in dp, of each width class above `compact`. */
export const WIDTH_CLASS_BREAKPOINTS = { medium: 600, expanded: 840, large: 1200, extraLarge: 1600 } as const;

/** Lower bound, in dp, of each height class above `compact`. */
export const HEIGHT_CLASS_BREAKPOINTS = { medium: 480, expanded: 900 } as const;

export function widthClass(width: number): WidthClass {
  if (width >= WIDTH_CLASS_BREAKPOINTS.extraLarge) return 'extra-large';
  if (width >= WIDTH_CLASS_BREAKPOINTS.large) return 'large';
  if (width >= WIDTH_CLASS_BREAKPOINTS.expanded) return 'expanded';
  if (width >= WIDTH_CLASS_BREAKPOINTS.medium) return 'medium';
  return 'compact';
}

export function heightClass(height: number): HeightClass {
  if (height >= HEIGHT_CLASS_BREAKPOINTS.expanded) return 'expanded';
  if (height >= HEIGHT_CLASS_BREAKPOINTS.medium) return 'medium';
  return 'compact';
}

export function windowClass(width: number, height: number): WindowClass {
  return { width: widthClass(width), height: heightClass(height) };
}

/** The window size classes of the current window; re-reads on rotation and resize. */
export function useWindowClass(): WindowClass {
  const { width, height } = useWindowDimensions();
  return windowClass(width, height);
}

export interface ContainerSize {
  /** The measured width in dp; 0 until the first layout. */
  width: number;
  /** The measured height in dp; 0 until the first layout. */
  height: number;
  /** Pass to the container's `onLayout`. */
  onLayout: (event: LayoutChangeEvent) => void;
}

/**
 * The size of the view `onLayout` is attached to. Zero until measured: feed it to
 * `fitToWidth` / `fitToBox`, which draw the reference footprint for an unmeasured side.
 */
export function useContainerSize(): ContainerSize {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);
  return { ...size, onLayout };
}
