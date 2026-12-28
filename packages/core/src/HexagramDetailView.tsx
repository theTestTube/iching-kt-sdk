import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import type { KnowletContext } from './types';
import { ActionableElement } from './ActionableElement';
import { getThemeColors } from './theme';
import { useScaledStyles } from './scale';
import { HeroList, type HeroBox } from './HeroList';
import { fitHexagramHero } from './fit';
import { getTranslationSourceForLanguage } from './translations';
import { getHexagram, getHexagramTranslationBySource, type TranslationSource } from '@iching-kt/data-hexagrams';

interface Props {
  context: KnowletContext;
  hexagramNumber: number;
}

const TRIGRAM_SYMBOLS: Record<string, string> = {
  heaven: '☰', lake: '☱', fire: '☲', thunder: '☳',
  wind: '☴', water: '☵', mountain: '☶', earth: '☷',
};

export function HexagramDetailView({ context, hexagramNumber }: Props) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);

  // Handle Android hardware back button to go back in knowlet history
  useEffect(() => {
    const onBackPress = () => {
      if (context.popView) {
        context.popView();
        return true; // prevent default exit
      }
      return false;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      subscription.remove();
    };
  }, [context]);
  const hexagram = getHexagram(hexagramNumber);
  // Same source as HexagramCard, so the text does not change on the tap through
  const translationSource = getTranslationSourceForLanguage(context.language, context.translationPreferences);
  const translation = getHexagramTranslationBySource(hexagramNumber, context.language, translationSource as TranslationSource);

  if (!hexagram || !translation) {
    return (
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <Text style={[s.error, { color: colors.textSecondary }]}>Hexagram not found</Text>
      </View>
    );
  }

  const handleTrigramPress = (trigramId: string) => {
    // Trigram detail view could be added later
    context.emitOutput('trigram', trigramId);
  };

  const handleTrigramLongPress = (trigramId: string) => {
    context.showKnowletSelector('trigram', trigramId);
  };

  // In a short wide pane (`compact`) the figure and trigrams come first, side by side, so no wrapped text
  // below them can push the trigrams out of view.
  const renderHero = (fit?: ReturnType<typeof fitHexagramHero>) => {
    const compact = fit?.compact ?? false;
    const unicode = <Text style={[s.unicode, { color: colors.text }, fit?.unicode]}>{hexagram.unicode}</Text>;
    const chinese = <Text style={[s.chinese, { color: colors.text }, fit?.chinese]}>{hexagram.chinese}</Text>;
    const pinyin = <Text style={[s.pinyin, { color: colors.textSecondary }]}>{hexagram.pinyin}</Text>;
    const names = (
      <>
        <Text style={[s.name, { color: colors.text }]}>{translation.name}</Text>
        <Text style={[s.meaning, { color: colors.textSecondary }, compact && s.meaningCompact]}>
          {translation.meaning}
        </Text>
      </>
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
        <View style={s.figure}>{pinyin}</View>
        {names}
      </>
    ) : (
      <>
        <View testID="hexagram-figure" style={s.heroSection}>
          {unicode}
          {chinese}
          {pinyin}
        </View>
        {names}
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

      <View style={[s.binarySection, { borderTopColor: colors.border }]}>
        <Text style={[s.binaryLabel, { color: colors.textTertiary }]}>Binary</Text>
        <Text style={[s.binaryValue, { color: colors.text }]}>{hexagram.binary}</Text>
      </View>
    </>
  );

  return (
    <View style={[s.wrapper, { backgroundColor: colors.background }]}>
      <View style={[s.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => context.popView?.()} style={[s.backButton, { backgroundColor: colors.surfaceSecondary }]} accessibilityLabel="Go back" accessibilityRole="button">
          <Text style={[s.backIcon, { color: colors.primary }]}>←</Text>
          <Text style={[s.backButtonText, { color: colors.primary }]}>
            {context.language === 'es' ? 'Atrás' : 'Back'}
          </Text>
        </Pressable>
        <Text style={[s.headerTitle, { color: colors.text }]}>#{hexagram.number}</Text>
      </View>

      <HeroList
        backgroundColor={colors.background}
        stackedHero={renderHero()}
        stackedContentStyle={s.scrollContent}
        hero={(box: HeroBox) => renderHero(fitHexagramHero(box, context.scale ?? 1))}
        list={list}
        heroContentStyle={s.heroPane}
        listContentStyle={s.scrollContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingRight: 16,
    paddingLeft: 4,
    borderRadius: 6,
  },
  backIcon: {
    fontSize: 20,
    marginRight: 6,
    fontWeight: 'bold',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  heroPane: {
    flexGrow: 1,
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
    marginBottom: 16,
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
  name: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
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
  binarySection: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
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
