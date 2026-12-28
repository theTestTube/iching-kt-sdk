import { View, Text, StyleSheet } from 'react-native';
import { KnowletContext, ActionableElement, getThemeColors, getTranslationSourceForLanguage, isOriginLanguage, useScaledStyles, HeroList, fitHexagramHero, type HeroBox } from '@iching-kt/core';
import { getHexagram, getHexagramTranslationBySource, TranslationSource, HexagramLineText } from '@iching-kt/data-hexagrams';

interface Props {
  context: KnowletContext;
}

const TRIGRAM_SYMBOLS: Record<string, string> = {
  heaven: '☰', lake: '☱', fire: '☲', thunder: '☳',
  wind: '☴', water: '☵', mountain: '☶', earth: '☷',
};

interface HexagramInputData {
  hexagramNumber: number;
  changingLines?: number[];
  isRelating?: boolean;
}

function parseHexagramInput(inputData?: { type: string; value: unknown }): HexagramInputData {
  if (inputData?.type !== 'hexagram') {
    return { hexagramNumber: 1 };
  }
  const value = inputData.value;
  if (typeof value === 'number') {
    return { hexagramNumber: value };
  }
  if (typeof value === 'object' && value !== null && 'hexagramNumber' in value) {
    const obj = value as { hexagramNumber: number; changingLines?: number[]; isRelating?: boolean };
    return {
      hexagramNumber: obj.hexagramNumber,
      changingLines: obj.changingLines,
      isRelating: obj.isRelating,
    };
  }
  return { hexagramNumber: 1 };
}

function getLinesToShow(lines: HexagramLineText[], changingLines?: number[]): HexagramLineText[] {
  if (!changingLines || changingLines.length === 0) {
    return lines;
  }
  return lines.filter((line) => changingLines.includes(line.position));
}

function getLinesTitle(language: string): string {
  if (language === 'zh') return '爻辭';
  if (language === 'es') return 'Las Líneas';
  return 'The Lines';
}

export function HexagramView({ context }: Props) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const parsed = parseHexagramInput(context.inputData);

  // Get translation source from user preferences (with defaults)
  const translationSource = getTranslationSourceForLanguage(
    context.language,
    context.translationPreferences
  ) as TranslationSource;

  const colors = getThemeColors(context.colorScheme);
  const hideOriginRef = isOriginLanguage(context.language);
  const hexagram = getHexagram(parsed.hexagramNumber);
  const translation = getHexagramTranslationBySource(
    parsed.hexagramNumber,
    context.language,
    translationSource
  );

  if (!hexagram || !translation) {
    return (
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <Text style={[s.error, { color: colors.textSecondary }]}>
          {context.language === 'es' ? 'Hexagrama no encontrado' : 'Hexagram not found'}
        </Text>
      </View>
    );
  }

  const handleTrigramPress = (trigramId: string) => {
    context.emitOutput('trigram', trigramId);
  };

  const handleTrigramLongPress = (trigramId: string) => {
    context.showKnowletSelector('trigram', trigramId);
  };

  const linesToShow = translation.lines && !parsed.isRelating
    ? getLinesToShow(translation.lines, parsed.changingLines)
    : null;

  // In a short wide pane (`compact`) the figure and trigrams come first, side by side, so no wrapped text
  // below them can push the trigrams out of view.
  const renderHero = (fit?: ReturnType<typeof fitHexagramHero>) => {
    const compact = fit?.compact ?? false;
    const unicode = <Text style={[s.unicode, { color: colors.text }, fit?.unicode]}>{hexagram.unicode}</Text>;
    const chinese = !hideOriginRef && (
      <Text style={[s.chinese, { color: colors.text }, fit?.chinese]}>{hexagram.chinese}</Text>
    );
    const pinyin = !hideOriginRef && (
      <Text style={[s.pinyin, { color: colors.textSecondary }]}>{hexagram.pinyin}</Text>
    );
    const names = (
      <>
        <Text style={[s.number, { color: colors.textTertiary }]}>#{hexagram.number}</Text>
        <Text style={[s.name, { color: colors.text }]}>{translation.name}</Text>
        <Text style={[s.translationSource, { color: colors.textTertiary }]}>
          {translationSource === 'zhouyi' ? '周易 Zhouyi' : 'James Legge (1882)'}
        </Text>
      </>
    );
    const meaning = (
      <Text style={[s.meaning, { color: colors.textSecondary }, compact && s.meaningCompact]}>
        {translation.meaning}
      </Text>
    );
    const trigrams = (
      <View style={[s.trigramRow, compact && s.trigramRowCompact]}>
        <ActionableElement
          scale={context.scale ?? 1}
          outputType="trigram"
          value={hexagram.upperTrigram}
          label={`Upper trigram: ${hexagram.upperTrigram}`}
          onPress={() => handleTrigramPress(hexagram.upperTrigram)}
          onLongPress={() => handleTrigramLongPress(hexagram.upperTrigram)}
          isActive={false}
          colorScheme={context.colorScheme}
          style={compact ? [s.trigramBox, s.trigramBoxCompact] : s.trigramBox}
        >
          <Text style={[s.trigramLabel, { color: colors.textTertiary }]}>
            {context.language === 'es' ? 'Superior' : 'Upper'}
          </Text>
          <Text style={[s.trigramSymbol, { color: colors.text }]}>{TRIGRAM_SYMBOLS[hexagram.upperTrigram]}</Text>
          <Text style={[s.trigramValue, { color: colors.text }]}>{hexagram.upperTrigram}</Text>
        </ActionableElement>

        <ActionableElement
          scale={context.scale ?? 1}
          outputType="trigram"
          value={hexagram.lowerTrigram}
          label={`Lower trigram: ${hexagram.lowerTrigram}`}
          onPress={() => handleTrigramPress(hexagram.lowerTrigram)}
          onLongPress={() => handleTrigramLongPress(hexagram.lowerTrigram)}
          isActive={false}
          colorScheme={context.colorScheme}
          style={compact ? [s.trigramBox, s.trigramBoxCompact] : s.trigramBox}
        >
          <Text style={[s.trigramLabel, { color: colors.textTertiary }]}>
            {context.language === 'es' ? 'Inferior' : 'Lower'}
          </Text>
          <Text style={[s.trigramSymbol, { color: colors.text }]}>{TRIGRAM_SYMBOLS[hexagram.lowerTrigram]}</Text>
          <Text style={[s.trigramValue, { color: colors.text }]}>{hexagram.lowerTrigram}</Text>
        </ActionableElement>
      </View>
    );

    return compact ? (
      <>
        <View style={s.figureRow}>
          <View testID="hexagram-figure" style={s.figure}>
            {unicode}
            {chinese}
          </View>
          {trigrams}
        </View>
        <View style={s.heroSection}>{names}</View>
        {pinyin}
        {meaning}
      </>
    ) : (
      <>
        <View testID="hexagram-figure" style={s.heroSection}>
          {unicode}
          {names}
        </View>
        {chinese}
        {pinyin}
        {meaning}
        {/* Actionable trigrams */}
        {trigrams}
      </>
    );
  };

  const list = (
    <>
      <View style={s.section}>
        <Text style={[s.sectionTitle, { color: colors.textTertiary }]}>
          {context.language === 'es' ? 'El Dictamen' : 'The Judgment'}
        </Text>
        <Text style={[s.sectionText, { color: colors.text }]}>{translation.judgment}</Text>
      </View>

      <View style={s.section}>
        <Text style={[s.sectionTitle, { color: colors.textTertiary }]}>
          {context.language === 'es' ? 'La Imagen' : 'The Image'}
        </Text>
        <Text style={[s.sectionText, { color: colors.text }]}>{translation.image}</Text>
      </View>

      {linesToShow && linesToShow.length > 0 && (
        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: colors.textTertiary }]}>
            {getLinesTitle(context.language)}
          </Text>
          {linesToShow.map((line) => (
            <View key={line.position} style={s.lineEntry}>
              <Text style={[s.lineName, { color: colors.textSecondary }]}>
                {line.name}
              </Text>
              <Text style={[s.lineText, { color: colors.text }]}>
                {line.text}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={[s.binarySection, { borderTopColor: colors.border }]}>
        <Text style={[s.binaryLabel, { color: colors.textTertiary }]}>Binary</Text>
        <Text style={[s.binaryValue, { color: colors.text }]}>{hexagram.binary}</Text>
      </View>
    </>
  );

  return (
    <HeroList
      backgroundColor={colors.background}
      stackedHero={renderHero()}
      stackedContentStyle={[s.scrollContent, { backgroundColor: colors.background }]}
      hero={(box: HeroBox) => renderHero(fitHexagramHero(box, context.scale ?? 1))}
      list={list}
      heroContentStyle={s.heroPane}
      listContentStyle={s.scrollContent}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontSize: 16,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  heroPane: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  figureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  figure: {
    alignItems: 'center',
  },
  meaningCompact: {
    marginBottom: 8,
  },
  trigramRowCompact: {
    gap: 8,
    marginBottom: 0,
  },
  trigramBoxCompact: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  heroSection: {
    alignItems: 'center',
  },
  unicode: {
    fontSize: 120,
    lineHeight: 140,
  },
  chinese: {
    fontSize: 48,
    fontWeight: '300',
    marginTop: -8,
  },
  pinyin: {
    fontSize: 18,
    fontStyle: 'italic',
    marginTop: 4,
  },
  number: {
    fontSize: 14,
    marginBottom: 4,
  },
  name: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  translationSource: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  meaning: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  trigramRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 24,
  },
  trigramBox: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  trigramLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  trigramSymbol: {
    fontSize: 32,
    marginVertical: 4,
  },
  trigramValue: {
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  section: {
    width: '100%',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionText: {
    fontSize: 16,
    lineHeight: 24,
  },
  lineEntry: {
    marginBottom: 16,
  },
  lineName: {
    fontSize: 14,
    fontWeight: '600',
    fontStyle: 'italic',
    marginBottom: 4,
  },
  lineText: {
    fontSize: 16,
    lineHeight: 24,
  },
  binarySection: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    width: '100%',
  },
  binaryLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  binaryValue: {
    fontSize: 24,
    fontFamily: 'monospace',
    letterSpacing: 4,
    marginTop: 4,
  },
});
