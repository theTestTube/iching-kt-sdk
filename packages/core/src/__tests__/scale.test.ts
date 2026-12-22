/**
 * Screen-scale contract (#902).
 *
 * `screenScale` turns a window's short side into one factor; `scaleValue` and
 * `scaleStyles` apply it to lengths only. The property allowlist is the guard that keeps
 * unit-less numbers and non-length values (percentages, colours) from being multiplied.
 */

import {
  CONTENT_MAX_WIDTH,
  SCREEN_SCALE_MAX,
  SCREEN_SCALE_MIN,
  SCREEN_SCALE_REFERENCE,
  scaleStyles,
  scaleValue,
  screenScale,
} from '../scale';

describe('screenScale', () => {
  it('uses a 390 dp reference at scale 1', () => {
    expect(SCREEN_SCALE_REFERENCE).toBe(390);
    expect(screenScale(390)).toBe(1);
  });

  it('bounds the scale to 1–1.25 with one global bound', () => {
    expect(SCREEN_SCALE_MIN).toBe(1);
    expect(SCREEN_SCALE_MAX).toBe(1.25);
  });

  it('holds the floor on a narrow window (320 dp)', () => {
    expect(screenScale(320)).toBe(1);
    expect(screenScale(100)).toBe(1);
  });

  it('scales between the bounds (488 dp short side)', () => {
    expect(screenScale(488)).toBe(1.25); // 488 / 390 = 1.2512…, at the ceiling
    expect(screenScale(400)).toBe(1.03); // 400 / 390 = 1.0256…
    expect(screenScale(450)).toBe(1.15); // 450 / 390 = 1.1538…
  });

  it('holds the ceiling on a large display (1440 dp)', () => {
    expect(screenScale(1440)).toBe(1.25);
    expect(screenScale(4000)).toBe(1.25);
  });
});

describe('scaleValue', () => {
  it('multiplies and rounds to two decimals', () => {
    expect(scaleValue(15, 1)).toBe(15);
    expect(scaleValue(15, 2)).toBe(30);
    expect(scaleValue(10, 1.03)).toBe(10.3);
    expect(scaleValue(48, 1.25)).toBe(60);
  });
});

describe('scaleStyles', () => {
  it('scales typographic, spacing, radius and box-size numbers, never border widths', () => {
    const scaled = scaleStyles(
      {
        fontSize: 15,
        lineHeight: 20,
        letterSpacing: 0.5,
        padding: 8,
        paddingHorizontal: 12,
        marginTop: 4,
        gap: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderBottomWidth: 0.5,
        width: 100,
        height: 160,
        top: 2,
      },
      2,
    );

    expect(scaled).toEqual({
      fontSize: 30,
      lineHeight: 40,
      letterSpacing: 1,
      padding: 16,
      paddingHorizontal: 24,
      marginTop: 8,
      gap: 12,
      borderRadius: 32,
      borderWidth: 1,
      borderBottomWidth: 0.5,
      width: 200,
      height: 320,
      top: 4,
    });
  });

  it('leaves unit-less properties untouched (flex, opacity, zIndex, aspectRatio)', () => {
    const scaled = scaleStyles(
      {
        flex: 1,
        flexGrow: 2,
        flexShrink: 0,
        opacity: 0.5,
        zIndex: 3,
        aspectRatio: 1.5,
        elevation: 4,
        fontSize: 12,
      },
      2,
    );

    expect(scaled.flex).toBe(1);
    expect(scaled.flexGrow).toBe(2);
    expect(scaled.flexShrink).toBe(0);
    expect(scaled.opacity).toBe(0.5);
    expect(scaled.zIndex).toBe(3);
    expect(scaled.aspectRatio).toBe(1.5);
    expect(scaled.elevation).toBe(4);
    expect(scaled.fontSize).toBe(24);
  });

  it('leaves strings, percentages and arrays untouched', () => {
    const scaled = scaleStyles(
      {
        color: '#333333',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        maxWidth: '80%',
        width: '100%',
        fontWeight: '600',
        transform: [{ scale: 1 }],
      },
      2,
    );

    expect(scaled.color).toBe('#333333');
    expect(scaled.backgroundColor).toBe('rgba(0, 0, 0, 0.5)');
    expect(scaled.maxWidth).toBe('80%');
    expect(scaled.width).toBe('100%');
    expect(scaled.fontWeight).toBe('600');
    expect(scaled.transform).toEqual([{ scale: 1 }]);
  });

  it('scales every named style in a StyleSheet.create map', () => {
    const scaled = scaleStyles(
      {
        container: { padding: 8, flex: 1 },
        title: { fontSize: 13, fontWeight: '600' },
      },
      2,
    );

    expect(scaled.container).toEqual({ padding: 16, flex: 1 });
    expect(scaled.title).toEqual({ fontSize: 26, fontWeight: '600' });
  });

  it('is a no-op at scale 1', () => {
    const source = { fontSize: 15, padding: 8, flex: 1, color: '#fff' };
    expect(scaleStyles(source, 1)).toEqual(source);
  });

  it('pins the 640 dp conversation cap at scale 1 (800 dp at the ceiling)', () => {
    expect(CONTENT_MAX_WIDTH).toBe(640);
    expect(CONTENT_MAX_WIDTH * SCREEN_SCALE_MAX).toBe(800);
  });
});
