import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { KnowletCardViewProps, getThemeColors, getAbstractColors, CARD_TYPOGRAPHY, CARD_SPACING, useScaledStyles } from '@iching-kt/core';
import { getTranslation, parseYinYangInput } from './data';

export function YinYangCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const { polarity, explanation } = parseYinYangInput(context.inputData);
  const t = getTranslation(context.language);

  if (!polarity || !t.polarities[polarity]) {
    return (
      <View style={[s.container, { backgroundColor: colors.surface }]}>
        <Text style={s.icon}>☯</Text>
        <Text style={[s.label, { color: colors.textSecondary }]}>
          {context.language === 'zh' ? '陰陽' : context.language === 'es' ? 'Yin/Yang' : 'Yin/Yang'}
        </Text>
      </View>
    );
  }

  const info = t.polarities[polarity];
  const aColor = abstractColors.yinyang[polarity].activeColor;
  const textColor = abstractColors.yinyang[polarity].activeInk;

  return (
    <View style={[s.container, { backgroundColor: colors.surface }]}>
      <View style={[styles.badge, { backgroundColor: aColor }]}>
        <Text style={[styles.chinese, { fontSize: compact ? 22 : 28, color: textColor }]}>
          {info.chinese}
        </Text>
      </View>
      <Text style={[s.name, { color: colors.text }]}>{info.pinyin}</Text>
      {explanation && (
        <Text
          testID="yinyang-card-explanation"
          style={[s.explanation, { color: colors.textSecondary }]}
          numberOfLines={compact ? 3 : undefined}
        >
          {explanation}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: CARD_SPACING.padding,
    gap: CARD_SPACING.gap,
  },
  icon: {
    ...CARD_TYPOGRAPHY.displayIcon,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // scale-exempt: badge — the 52px badge and its glyph keep one fixed size together; both are read
  // as `styles.badge` and `styles.chinese`, never through the scaled map.
  chinese: {
    fontWeight: 'bold',
  },
  label: {
    ...CARD_TYPOGRAPHY.label,
  },
  name: {
    ...CARD_TYPOGRAPHY.title,
  },
  explanation: {
    ...CARD_TYPOGRAPHY.caption,
    lineHeight: 15,
    textAlign: 'center',
  },
});
