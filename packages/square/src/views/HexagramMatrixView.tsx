import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { KnowletContext, ActionableElement, getThemeColors, getAbstractColors } from '@iching-kt/core';
import { getHexagram } from '@iching-kt/data-hexagrams';
import { resolveActiveBranch } from '../cards/situationInputs';
import type { EarthlyBranch } from '@iching-kt/provider-time';
import { getSovereignHexagram, sovereignSequence } from '@iching-kt/data-hexagrams';
import { hexagramMatrixGeometry } from '../layout';

interface Props {
  context: KnowletContext;
}

const TRIGRAM_ORDER = ['heaven', 'lake', 'fire', 'thunder', 'wind', 'water', 'mountain', 'earth'];
const TRIGRAM_SYMBOLS: Record<string, string> = {
  heaven: '☰', lake: '☱', fire: '☲', thunder: '☳',
  wind: '☴', water: '☵', mountain: '☶', earth: '☷',
};

export const HEXAGRAM_MATRIX: number[][] = [
  [1, 43, 14, 34, 9, 5, 26, 11],
  [10, 58, 38, 54, 61, 60, 41, 19],
  [13, 49, 30, 55, 37, 63, 22, 36],
  [25, 17, 21, 51, 42, 3, 27, 24],
  [44, 28, 50, 32, 57, 48, 18, 46],
  [6, 47, 64, 40, 59, 29, 4, 7],
  [33, 31, 56, 62, 53, 39, 52, 15],
  [12, 45, 35, 16, 20, 8, 23, 2],
];

export function HexagramMatrixView({ context }: Props) {
  const [containerWidth, setContainerWidth] = useState(0);
  const g = hexagramMatrixGeometry(containerWidth);
  const k = g.scale;
  const currentBranch = resolveActiveBranch(context);
  const currentSovereign = currentBranch ? getSovereignHexagram(currentBranch) : null;
  const activeHexagram = currentSovereign?.hexagramNumber;
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const handlePress = (hexNum: number) => {
    context.emitOutput('hexagram', hexNum);
  };

  const handleLongPress = (hexNum: number) => {
    context.showKnowletSelector('hexagram', hexNum);
  };

  const isSovereign = (hexNum: number) =>
    sovereignSequence.includes(hexNum as typeof sovereignSequence[number]);

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContainer, { backgroundColor: colors.background }]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <Text style={[styles.title, { fontSize: 24 * k, marginBottom: 4 * k, color: colors.text }]}>
        {context.language === 'es' ? 'Matriz de Hexagramas' : 'Hexagram Matrix'}
      </Text>
      <Text style={{ fontSize: 14 * k, marginBottom: 16 * k, color: colors.textSecondary }}>六十四卦 (64 Hexagrams)</Text>

      {/* Column headers */}
      <View style={[styles.headerRow, { marginBottom: g.gap }]}>
        <View style={{ width: g.header, height: g.header }} />
        {TRIGRAM_ORDER.map((trigram) => (
          <View key={trigram} style={[styles.headerCell, { width: g.cell, height: g.header }]}>
            <Text style={{ fontSize: g.trigramSymbol, color: colors.text }}>{TRIGRAM_SYMBOLS[trigram]}</Text>
          </View>
        ))}
      </View>

      {/* Matrix rows */}
      {HEXAGRAM_MATRIX.map((row, rowIdx) => (
        <View key={rowIdx} style={[styles.matrixRow, { marginBottom: g.gap }]}>
          <View style={[styles.rowHeader, { width: g.rowHeader, height: g.cell }]}>
            <Text style={{ fontSize: g.trigramSymbol, color: colors.text }}>{TRIGRAM_SYMBOLS[TRIGRAM_ORDER[rowIdx]]}</Text>
          </View>

          {row.map((hexNum, colIdx) => {
            const isActive = hexNum === activeHexagram;
            const activeInk = abstractColors.hexagram.activeInk;
            const isSov = isSovereign(hexNum);

            // Get Unicode character for the hexagram (all 64)
            let unicodeChar = '';
            const hexData = getHexagram(hexNum);
            if (hexData && hexData.unicode) {
              unicodeChar = hexData.unicode;
            } else if (hexNum >= 1 && hexNum <= 64) {
              // Unicode range U+4DC0 to U+4DFF (hexagram 1 = U+4DC0)
              unicodeChar = String.fromCodePoint(0x4DC0 + (hexNum - 1));
            }

            // Theme-aware sovereign cell styling
            const sovereignCellStyle = isSov && !isActive ? {
              borderWidth: 1,
              borderColor: context.colorScheme === 'dark' ? '#64b5f6' : '#1a73e8',
              backgroundColor: abstractColors.trigram.defaultColor,
            } : {};

            return (
              <ActionableElement
                key={`${rowIdx}-${colIdx}`}
                outputType="hexagram"
                value={hexNum}
                label={`Hexagram ${hexNum}`}
                onPress={() => handlePress(hexNum)}
                onLongPress={() => handleLongPress(hexNum)}
                isActive={isActive}
                colorScheme={context.colorScheme}
                style={[styles.cell, { width: g.cell, height: g.cell, marginHorizontal: g.margin, borderRadius: 4 * k }, sovereignCellStyle]}
              >
                <Text style={{ fontSize: g.glyph, textAlign: 'center', color: isActive ? activeInk : colors.text }}>
                  {unicodeChar}
                </Text>
                <Text style={{ fontSize: g.number, color: isActive ? activeInk : colors.textTertiary }}>
                  {hexNum}
                </Text>
              </ActionableElement>
            );
          })}
        </View>
      ))}

      <View style={{
        flexDirection: 'row',
        gap: 24 * k,
        marginTop: 16 * k,
        padding: 12 * k,
        borderRadius: 8 * k,
        backgroundColor: colors.surfaceSecondary,
      }}>
        <View style={[styles.legendItem, { gap: 6 * k }]}>
          <View style={{
            width: 12 * k,
            height: 12 * k,
            borderRadius: 2 * k,
            backgroundColor: context.colorScheme === 'dark' ? '#5dade2' : '#1a1a2e',
          }} />
          <Text style={{ fontSize: 12 * k, color: colors.text }}>
            {context.language === 'es' ? 'Actual' : 'Current'}
          </Text>
        </View>
        <View style={[styles.legendItem, { gap: 6 * k }]}>
          <View style={{
            width: 12 * k,
            height: 12 * k,
            borderRadius: 2 * k,
            backgroundColor: abstractColors.trigram.defaultColor,
            borderWidth: 1,
            borderColor: context.colorScheme === 'dark' ? '#64b5f6' : '#1a73e8',
          }} />
          <Text style={{ fontSize: 12 * k, color: colors.text }}>
            {context.language === 'es' ? 'Soberano' : 'Sovereign'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

// Only what the width does not decide lives here; every size the matrix draws comes from
// `hexagramMatrixGeometry` (#903).
const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 8,
  },
  title: {
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
  },
  headerCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  matrixRow: {
    flexDirection: 'row',
  },
  rowHeader: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
