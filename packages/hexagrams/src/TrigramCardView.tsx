import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getThemeColors, CARD_TYPOGRAPHY, CARD_SPACING, useScaledStyles } from '@iching-kt/core';
import type { KnowletCardViewProps } from '@iching-kt/core';
import { getTrigram, getTrigramTranslation } from '@iching-kt/data-hexagrams';
import type { TrigramId } from '@iching-kt/data-hexagrams';

export function TrigramCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);

  const trigramId = context.inputData?.type === 'trigram'
    ? (context.inputData.value as TrigramId)
    : null;

  if (!trigramId) {
    return (
      <View style={s.content}>
        <Text style={[s.icon, compact && s.iconCompact]}>☰</Text>
        <Text style={[s.label, { color: colors.textSecondary }]}>
          {context.language === 'zh' ? '三畫卦' : context.language === 'es' ? 'Trigramas' : 'Trigrams'}
        </Text>
      </View>
    );
  }

  const trigram = getTrigram(trigramId);
  const translation = getTrigramTranslation(trigramId, context.language);
  if (!trigram) return null;

  return (
    <View style={s.content}>
      <Text style={[s.unicode, compact && s.unicodeCompact, { color: colors.text }]}>
        {trigram.unicode}
      </Text>
      <Text style={[s.name, { color: colors.text }, compact && s.nameCompact]} numberOfLines={1}>
        {translation?.name ?? trigram.chinese}
      </Text>
      <Text style={[s.chinese, { color: colors.textSecondary }]}>
        {trigram.chinese}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    gap: CARD_SPACING.gapXs,
  },
  icon: {
    ...CARD_TYPOGRAPHY.displayIcon,
    textAlign: 'center',
  },
  iconCompact: {
    ...CARD_TYPOGRAPHY.displayIconCompact,
  },
  label: {
    ...CARD_TYPOGRAPHY.label,
    textAlign: 'center',
  },
  unicode: {
    ...CARD_TYPOGRAPHY.displayIcon,
  },
  unicodeCompact: {
    ...CARD_TYPOGRAPHY.displayIconCompact,
  },
  name: {
    ...CARD_TYPOGRAPHY.title,
    textAlign: 'center',
  },
  nameCompact: {
    ...CARD_TYPOGRAPHY.titleCompact,
  },
  chinese: {
    ...CARD_TYPOGRAPHY.caption,
    textAlign: 'center',
  },
});
