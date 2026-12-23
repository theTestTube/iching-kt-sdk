import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { KnowletContext, ActionableElement, scaleValue, useScaledStyles, getThemeColors, getAbstractColors, inkOn } from '@iching-kt/core';
import type { EarthlyBranch } from '@iching-kt/provider-solar-time';
import { resolveActiveBranch } from '../cards/situationInputs';
import { loShuGeometry } from '../layout';

interface Props {
  context: KnowletContext;
}

/**
 * Lo Shu Magic Square (洛書)
 *
 * Traditional 3x3 arrangement:
 *   4  9  2
 *   3  5  7
 *   8  1  6
 *
 * Mapped to trigrams and directions
 */
export const LO_SHU_GRID = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

export const LO_SHU_TRIGRAMS: Record<number, { trigram: string; trigramId: string; direction: string; element: string }> = {
  1: { trigram: '☵', trigramId: 'water', direction: 'N', element: 'Water' },
  2: { trigram: '☷', trigramId: 'earth', direction: 'SW', element: 'Earth' },
  3: { trigram: '☳', trigramId: 'thunder', direction: 'E', element: 'Wood' },
  4: { trigram: '☴', trigramId: 'wind', direction: 'SE', element: 'Wood' },
  5: { trigram: '☯', trigramId: 'center', direction: 'Center', element: 'Earth' },
  6: { trigram: '☰', trigramId: 'heaven', direction: 'NW', element: 'Metal' },
  7: { trigram: '☱', trigramId: 'lake', direction: 'W', element: 'Metal' },
  8: { trigram: '☶', trigramId: 'mountain', direction: 'NE', element: 'Earth' },
  9: { trigram: '☲', trigramId: 'fire', direction: 'S', element: 'Fire' },
};

export const BRANCH_TO_LOSHU: Record<EarthlyBranch, number> = {
  zi: 1, chou: 8, yin: 3, mao: 3, chen: 4, si: 9,
  wu: 9, wei: 2, shen: 7, you: 7, xu: 6, hai: 1,
};

// Map element names to abstract color keys
const ELEMENT_TO_KEY: Record<string, 'water' | 'wood' | 'fire' | 'earth' | 'metal'> = {
  Water: 'water',
  Wood: 'wood',
  Fire: 'fire',
  Earth: 'earth',
  Metal: 'metal',
};

export function LoShuView({ context }: Props) {
  const [containerWidth, setContainerWidth] = useState(0);
  const s = context.scale ?? 1;
  const g = loShuGeometry(containerWidth, s);
  const k = g.scale;
  // The board's cells and glyphs come from the width-fit geometry (scale-exempt: square-cell-glyph);
  // the title, subtitle, legend and container padding take the screen scale on top.
  const sc = (value: number) => scaleValue(value * k, s);
  const styles = useScaledStyles(baseStyles, s);
  const currentBranch = resolveActiveBranch(context);
  const activeLoshu = currentBranch ? BRANCH_TO_LOSHU[currentBranch] : undefined;
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const handlePress = (num: number) => {
    const info = LO_SHU_TRIGRAMS[num];
    if (info && num !== 5) {
      // Trigram detail view could be added later
      context.emitOutput('trigram', info.trigramId);
    }
  };

  const handleLongPress = (num: number) => {
    const info = LO_SHU_TRIGRAMS[num];
    if (info && num !== 5) {
      context.showKnowletSelector('trigram', info.trigramId);
    }
  };

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <Text style={[styles.title, { fontSize: sc(24), marginBottom: sc(4), color: colors.text }]}>
        {context.language === 'es' ? 'Cuadrado Lo Shu' : 'Lo Shu Square'}
      </Text>
      <Text style={{ fontSize: sc(14), marginBottom: sc(24), color: colors.textSecondary }}>洛書</Text>

      <View style={{ gap: g.gap }}>
        {LO_SHU_GRID.map((row, rowIdx) => (
          <View key={rowIdx} style={[styles.row, { gap: g.gap }]}>
            {row.map((num) => {
              const info = LO_SHU_TRIGRAMS[num];
              const isActive = num === activeLoshu;
              const elementKey = ELEMENT_TO_KEY[info.element];
              const pair = elementKey ? abstractColors.elements[elementKey] : undefined;
              const bgColor = pair?.activeColor ?? colors.surfaceSecondary;
              const activeInk = pair?.activeInk ?? inkOn(bgColor);

              return (
                <ActionableElement
                  key={num}
                  outputType="trigram"
                  value={info.trigramId}
                  label={`${info.trigram} ${info.direction}`}
                  onPress={() => handlePress(num)}
                  onLongPress={() => handleLongPress(num)}
                  isActive={isActive}
                  activeColor={bgColor}
                  colorScheme={context.colorScheme}
                  disabled={num === 5}
                  style={[styles.cell, { width: g.cell, height: g.cell }]}
                >
                  <Text style={{ fontSize: g.trigram, marginBottom: 4 * k, color: isActive ? activeInk : colors.text }}>
                    {info.trigram}
                  </Text>
                  <Text style={{ fontSize: g.number, fontWeight: '600', color: isActive ? activeInk : colors.text }}>
                    {num}
                  </Text>
                  <Text style={{ fontSize: g.direction, marginTop: 2 * k, color: isActive ? activeInk : colors.textSecondary }}>
                    {info.direction}
                  </Text>
                </ActionableElement>
              );
            })}
          </View>
        ))}
      </View>

      {currentBranch && (
        <View style={{
          marginTop: sc(24),
          padding: sc(12),
          borderRadius: sc(8),
          backgroundColor: colors.surfaceSecondary,
        }}>
          <Text style={{ fontSize: sc(14), color: colors.text }}>
            {context.language === 'es' ? 'Hora actual: ' : 'Current hour: '}
            {currentBranch} ({activeLoshu})
          </Text>
        </View>
      )}
    </View>
  );
}

// Only what the width does not decide lives here; every size the board draws comes from
// `loShuGeometry` (#903).
const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
