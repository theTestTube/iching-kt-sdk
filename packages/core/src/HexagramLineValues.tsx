import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { ColorScheme } from './types';
import { getAbstractColors, getThemeColors, inkOn } from './theme';
import { useScaledStyles } from './scale';

interface HexagramLineValuesProps {
  /** Array of 6 line values (index 0 = line 1 bottom). Values: 6|7|8|9|null */
  lines: (number | null)[];
  /** 0-5: highlights that row as the currently active line */
  activeIndex?: number;
  /** Width of the graphical line area (default 40) */
  size?: number;
  /** Color scheme for theme-aware defaults */
  colorScheme?: ColorScheme;
  /** Custom style for the outer container */
  style?: StyleProp<ViewStyle>;

  /** Screen-scale factor (#902); `1` leaves the styles unchanged. */
  scale?: number;
}

/**
 * HexagramLineValues - Renders six hexagram lines from coin-toss values (6/7/8/9/null).
 *
 * Displays lines from top (index 5) to bottom (index 0), matching traditional I Ching convention.
 * - 7 (young yang): solid bar, stable color
 * - 8 (young yin): broken line with gap, stable color
 * - 9 (old yang): solid bar with × marker, changing/accent color
 * - 6 (old yin): broken line with × marker, changing/accent color
 * - null: placeholder (greyed-out broken line)
 *
 * Optional activeIndex highlights the row being set.
 */
export function HexagramLineValues({
  lines,
  activeIndex,
  size = 40,
  colorScheme = 'light',
  style,
  scale = 1,
}: HexagramLineValuesProps) {
  const s = useScaledStyles(styles, scale);
  const abstractColors = getAbstractColors(colorScheme);
  const themeColors = getThemeColors(colorScheme);

  const lineHeight = Math.max(2, Math.floor(size / 8));
  const lineGap = Math.max(2, Math.floor(size / 10));
  const yinGapWidth = Math.max(3, Math.floor(size / 5));
  const slotHeight = lineHeight + lineGap;
  const markerFontSize = Math.floor(slotHeight * 1);

  // Render from top to bottom (index 5 first, index 0 last)
  const displayOrder = [5, 4, 3, 2, 1, 0];

  return (
    <View style={[s.container, { width: size }, style]}>
      {displayOrder.map((lineIdx, displayIdx) => {
        const value = lines[lineIdx] ?? null;
        const isActive = lineIdx === activeIndex;
        const isChanging = value === 6 || value === 9;
        const isYang = value === 7 || value === 9;
        const isNull = value === null;

        const lineColor = isNull
          ? abstractColors.lines.yin + '4D' // 30% opacity for placeholder
          : isChanging
            ? themeColors.accent
            : isYang
              ? abstractColors.lines.yang
              : abstractColors.lines.yin;

        const markerChar = value === 9 ? '×' : value === 6 ? '○' : null;

        // Line segments shared between normal and changing render paths
        const lineSegments = isYang || isNull ? (
          <View style={[s.solidLine, { backgroundColor: lineColor, height: lineHeight }]} />
        ) : (
          <>
            <View style={[s.yinSegment, { backgroundColor: lineColor, height: lineHeight }]} />
            <View style={{ width: yinGapWidth }} />
            <View style={[s.yinSegment, { backgroundColor: lineColor, height: lineHeight }]} />
          </>
        );

        return (
          <View
            key={lineIdx}
            style={[
              s.lineRow,
              { height: slotHeight },
              isActive && { backgroundColor: themeColors.surface },
            ]}
          >
            <View style={[StyleSheet.absoluteFill, s.lineArea]}>
              {lineSegments}
            </View>
            {isChanging && (() => {
              const markerTopOffset = value === 6 ? -7 : -3;
              // '×' sits on the solid changing line (accent); '○' sits in the gap of the
              // yin line, on the row ground (surface when the row is active).
              const glyphGround = value === 9
                ? themeColors.accent
                : isActive ? themeColors.surface : themeColors.background;
              const fillColor = inkOn(glyphGround);
              const outlineColor = inkOn(fillColor);
              const sw = 1.5;
              const offsets: [number, number][] = [
                [-sw, -sw], [0, -sw], [sw, -sw],
                [-sw, 0],             [sw, 0],
                [-sw, sw],  [0, sw],  [sw, sw],
              ];
              const base = {
                position: 'absolute' as const,
                top: markerTopOffset,
                left: 0,
                right: 0,
                bottom: -markerTopOffset,
                fontSize: markerFontSize,
                textAlign: 'center' as const,
                textAlignVertical: 'center' as const,
                fontWeight: '700' as const,
                includeFontPadding: false,
              };
              return (
                <>
                  {offsets.map(([dx, dy], i) => (
                    <Text
                      key={`o${i}`}
                      style={[base, {
                        color: outlineColor,
                        transform: [{ translateX: dx }, { translateY: dy }],
                      }]}
                    >
                      {markerChar}
                    </Text>
                  ))}
                  <Text style={[base, { color: fillColor }]}>
                    {markerChar}
                  </Text>
                </>
              );
            })()}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
  },
  lineRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineArea: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  solidLine: {
    flex: 1,
  },
  yinSegment: {
    flex: 1,
  },
});
