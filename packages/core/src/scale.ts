import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Screen-scale layer (#902): one factor, read from the window's short side, applied to
 * fonts, spacing, radii and box dimensions so the interface keeps its
 * proportions from a small phone to a large display.
 *
 * Pure and dependency-free: the app computes the factor once and passes it down through
 * `KnowletContext.scale`; the SDK's shared card components multiply their own tokens.
 */

/** The dp short-side the scale is relative to: a 390 dp phone renders at scale 1. */
export const SCREEN_SCALE_REFERENCE = 390;

/** The floor of the one global bound (#919): a narrow window never renders below the design. */
export const SCREEN_SCALE_MIN = 1;

/**
 * The ceiling of the one global bound (#919). Above this a font would balloon, and
 * Android's own font scaling (`allowFontScaling`, on by default) would compound it. A
 * larger display gets more room, not larger controls.
 */
export const SCREEN_SCALE_MAX = 1.25;

/**
 * A conversation column never stretches past this many dp at scale 1 (`640 × scale`, so
 * 800 dp at the ceiling); a wider window centres it instead of running the text the full
 * width.
 */
export const CONTENT_MAX_WIDTH = 640;

/**
 * The scale for a window of `width` dp: the reference width divided out, clamped to
 * `SCREEN_SCALE_MIN`–`SCREEN_SCALE_MAX`, rounded to two decimals so the value is stable.
 */
export function screenScale(width: number): number {
  const raw = width / SCREEN_SCALE_REFERENCE;
  const clamped = Math.min(SCREEN_SCALE_MAX, Math.max(SCREEN_SCALE_MIN, raw));
  return Math.round(clamped * 100) / 100;
}

/** A length multiplied by the scale, rounded to two decimals to keep values stable. */
export function scaleValue(value: number, scale: number): number {
  return Math.round(value * scale * 100) / 100;
}

/**
 * The screen scale for the current window, from `Math.min(width, height)` so a device
 * that ignores the portrait lock keeps one scale.
 */
export function useScreenScale(): number {
  const { width, height } = useWindowDimensions();
  return screenScale(Math.min(width, height));
}

/**
 * The numeric style properties that carry a length and therefore scale. Everything else
 * is left untouched: border thicknesses (a hairline stays a hairline), strings (colours,
 * font families), percentages, and the unit-less
 * layout numbers (`flex`, `opacity`, `zIndex`, `aspectRatio`, `elevation`, …).
 */
const SCALABLE_PROPERTIES: ReadonlySet<string> = new Set([
  // typographic
  'fontSize',
  'lineHeight',
  'letterSpacing',
  // spacing
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginStart',
  'marginEnd',
  'marginHorizontal',
  'marginVertical',
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingEnd',
  'paddingHorizontal',
  'paddingVertical',
  'gap',
  'rowGap',
  'columnGap',
  // radius
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
  'borderStartStartRadius',
  'borderStartEndRadius',
  'borderEndStartRadius',
  'borderEndEndRadius',
  // box size and offsets
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'top',
  'bottom',
  'left',
  'right',
  'start',
  'end',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function scaleStyleObject(
  style: Record<string, unknown>,
  scale: number,
): Record<string, unknown> {
  const scaled: Record<string, unknown> = {};
  for (const [property, value] of Object.entries(style)) {
    if (isPlainObject(value)) {
      // A nested style (a `StyleSheet.create` map entry, or a shadow offset): recurse.
      scaled[property] = scaleStyleObject(value, scale);
    } else if (typeof value === 'number' && SCALABLE_PROPERTIES.has(property)) {
      scaled[property] = scaleValue(value, scale);
    } else {
      scaled[property] = value;
    }
  }
  return scaled;
}

/**
 * Scale every numeric length in `styles` by `scale`, leaving strings, percentages and
 * unit-less properties untouched. Accepts either a single style object or the map
 * `StyleSheet.create` returns.
 */
export function scaleStyles<T extends Record<string, unknown>>(styles: T, scale: number): T {
  return scaleStyleObject(styles, scale) as T;
}

/**
 * `scaleStyles` for a component: the scaled map at `scale`, memoised, or `styles` itself at
 * scale 1 so the rendered tree is unchanged. Call it before any early return.
 */
export function useScaledStyles<T extends Record<string, unknown>>(styles: T, scale = 1): T {
  return useMemo(() => (scale === 1 ? styles : scaleStyles(styles, scale)), [styles, scale]);
}
