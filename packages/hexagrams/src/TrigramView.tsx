import { View, Text, StyleSheet } from 'react-native';
import { KnowletContext, getThemeColors, isOriginLanguage, fitToBox, HeroList, scaleValue, useScaledStyles, type HeroBox } from '@iching-kt/core';
import { getTrigram, getTrigramTranslation } from '@iching-kt/data-hexagrams';
import type { TrigramId } from '@iching-kt/data-hexagrams';

/**
 * The height of the hero block (glyph, Chinese, pinyin, name) at its reference (#953), with
 * the Chinese labels and without them.
 */
const HERO_HEIGHT = 285;
const HERO_HEIGHT_NO_ORIGIN = 205;

/** The padding of the hero pane, both sides together, at screen scale 1. */
const HERO_PADDING = 40;

interface Props {
  context: KnowletContext;
}

export function TrigramView({ context }: Props) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const trigramId = context.inputData?.type === 'trigram'
    ? (context.inputData.value as TrigramId)
    : 'heaven';

  const colors = getThemeColors(context.colorScheme);
  const hideOriginRef = isOriginLanguage(context.language);
  const trigram = getTrigram(trigramId);
  const translation = getTrigramTranslation(trigramId, context.language);

  if (!trigram || !translation) {
    return (
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <Text style={[s.error, { color: colors.textSecondary }]}>
          {context.language === 'es' ? 'Trigrama no encontrado' :
           context.language === 'zh' ? '未找到三畫卦' :
           'Trigram not found'}
        </Text>
      </View>
    );
  }

  const screenScale = context.scale ?? 1;

  // The hero fitted to the wide pane. The glyphs are geometry and take the fit alone; the
  // other labels take the screen scale on top.
  const fitHero = ({ width, height }: HeroBox) => {
    const reference = hideOriginRef ? HERO_HEIGHT_NO_ORIGIN : HERO_HEIGHT;
    const padding = HERO_PADDING * screenScale;
    const { scale: fit } = fitToBox(
      Math.max(width - padding, 1),
      Math.max(height - padding, 1) / screenScale,
      { reference, min: reference * 0.6, max: reference * 1.3 },
    );
    const k = (value: number) => scaleValue(value * fit, screenScale);
    return {
      unicode: { fontSize: 120 * fit, lineHeight: 140 * fit },
      chinese: { fontSize: 48 * fit, marginTop: -8 * fit },
      pinyin: { fontSize: k(18), marginTop: k(4) },
      name: { fontSize: k(28), marginTop: k(16), marginBottom: k(8) },
    };
  };

  const renderHero = (heroStyles?: ReturnType<typeof fitHero>) => (
    <>
      <View style={s.heroSection}>
        <Text style={[s.unicode, { color: colors.text }, heroStyles?.unicode]}>{trigram.unicode}</Text>
      </View>
      {!hideOriginRef && (
        <Text style={[s.chinese, { color: colors.text }, heroStyles?.chinese]}>{trigram.chinese}</Text>
      )}
      {!hideOriginRef && (
        <Text style={[s.pinyin, { color: colors.textSecondary }, heroStyles?.pinyin]}>{trigram.pinyin}</Text>
      )}
      <Text style={[s.name, { color: colors.text }, heroStyles?.name]}>{translation.name}</Text>
    </>
  );

  const list = (
    <>
      <Text style={[s.description, { color: colors.textSecondary }]}>{translation.description}</Text>

      <View style={[s.binarySection, { borderTopColor: colors.border }]}>
        <Text style={[s.binaryLabel, { color: colors.textTertiary }]}>Binary</Text>
        <Text style={[s.binaryValue, { color: colors.text }]}>{trigram.binary}</Text>
      </View>
    </>
  );

  return (
    <HeroList
      backgroundColor={colors.background}
      stackedHero={renderHero()}
      stackedContentStyle={[s.scrollContent, { backgroundColor: colors.background }]}
      hero={(box) => renderHero(fitHero(box))}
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
    padding: 20,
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
  name: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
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
