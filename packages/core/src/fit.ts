/**
 * Sizing a drawing from the width it is given (#903).
 *
 * A board draws at one footprint: the size at which its cells, gaps and glyphs were
 * designed. `fitToWidth` takes the width the view measured and returns the footprint to
 * draw at that width plus the factor every one of those numbers multiplies by, so the
 * drawing keeps its proportions on a phone and on a large display, and stops at a floor
 * and a cap so no cell collapses and none grows past a readable size.
 *
 * This is not #902's screen scale: that multiplies a whole interface by one factor taken
 * from the window's short side, while a drawing whose geometry comes from the space it is
 * given keeps its own proportions inside that space.
 */

export interface FitOptions {
  /** Padding the view keeps between its own edge and the drawing, on each side. */
  padding?: number;
  /** Footprint the drawing was designed at. */
  reference: number;
  /**
   * Container width at which the drawing is drawn at `reference`, and therefore the width
   * at which `scale` is exactly 1. Omitted, it is `reference` plus the padding on both
   * sides: a drawing that fills the width it is given.
   */
  referenceWidth?: number;
  /** Smallest footprint drawn, so no cell collapses. */
  min: number;
  /** Largest footprint drawn, so no cell grows past a readable size. */
  max: number;
}

export interface Fit {
  /** The footprint to draw, in dp. */
  size: number;
  /** What every dimension of the drawing multiplies by. */
  scale: number;
}

/**
 * The height the two sliding hero headers (`SlidingHourHeader`, `SlidingMoonHeader`)
 * are drawn at: 200 dp on the 390 dp reference phone, whose screens pad 20 dp a side
 * and so hand the header 350 dp.
 */
export const SLIDING_HEADER_FIT: FitOptions = {
  reference: 200,
  referenceWidth: 350,
  min: 140,
  max: 320,
};

/**
 * `measuredWidth` is the width of the container the view sits in, its own padding
 * included. An unmeasured container — the first render, or a platform that never fires
 * `onLayout` — draws the reference footprint, so the view looks as it did before it knew
 * its width rather than collapsing to the floor.
 */
export function fitToWidth(measuredWidth: number, options: FitOptions): Fit {
  const { padding = 0, reference, referenceWidth = reference + 2 * padding, min, max } = options;

  const measured = Number.isFinite(measuredWidth) && measuredWidth > 0
    ? measuredWidth
    : referenceWidth;
  const available = measured - 2 * padding;
  const referenceAvailable = referenceWidth - 2 * padding;
  const size = Math.min(Math.max((available * reference) / referenceAvailable, min), max);

  return { size, scale: size / reference };
}

/**
 * A drawing that must fit a box of both dimensions (a board beside a panel in landscape):
 * the footprint comes from the smaller side, so it never overflows the shorter axis.
 * `measuredWidth` and `measuredHeight` are the container's own size, padding included;
 * an unmeasured axis (zero, negative or non-finite) is ignored, and with neither measured
 * the reference footprint is drawn, as in `fitToWidth`.
 */
export function fitToBox(measuredWidth: number, measuredHeight: number, options: FitOptions): Fit {
  const valid = (n: number) => Number.isFinite(n) && n > 0;
  const sides = [measuredWidth, measuredHeight].filter(valid);
  return fitToWidth(sides.length ? Math.min(...sides) : NaN, options);
}

/** The hexagram detail's glyph block at its reference: the 140 dp figure and the Chinese under it. */
const HEXAGRAM_GLYPHS = 190;

/** The hero pane under this height, at screen scale 1, sets the trigrams beside the figure. */
const HEXAGRAM_STACKED_HEIGHT = 460;

/** What the rest of the hero (names, meaning, padding) takes at screen scale 1, in each arrangement. */
const HEXAGRAM_STACKED_TEXT = 330;
const HEXAGRAM_COMPACT_TEXT = 170;

/**
 * The detail's wide hero pane (#954): the figure and the trigrams stay in view without scrolling.
 * A short pane, a phone in landscape, is `compact`: the trigrams go beside the figure. The glyphs
 * are geometry and take the fit alone; the text around them keeps the screen scale and is never
 * shrunk. Where it still does not fit (a larger OS font), the pane scrolls.
 */
export function fitHexagramHero(
  { width, height }: { width: number; height: number },
  screenScale: number,
) {
  const compact = height < HEXAGRAM_STACKED_HEIGHT * screenScale;
  const text = (compact ? HEXAGRAM_COMPACT_TEXT : HEXAGRAM_STACKED_TEXT) * screenScale;
  const { scale } = fitToBox(width, Math.max(height - text, 1), {
    reference: HEXAGRAM_GLYPHS,
    min: HEXAGRAM_GLYPHS * 0.45,
    max: HEXAGRAM_GLYPHS * (compact ? 0.8 : 1.3),
  });
  return {
    compact,
    unicode: { fontSize: 120 * scale, lineHeight: 140 * scale },
    chinese: { fontSize: 48 * scale, marginTop: -8 * scale },
  };
}
