import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getThemeColors, CARD_TYPOGRAPHY, CARD_SPACING, useScaledStyles } from '@iching-kt/core';
import type { KnowletCardViewProps } from '@iching-kt/core';
import type { MoonPhaseData } from '@iching-kt/provider-moon-phase';
import { getTranslation } from './data';

const PHASE_EMOJIS: Record<string, string> = {
  new_moon: '🌑',
  waxing_crescent: '🌒',
  first_quarter: '🌓',
  waxing_gibbous: '🌔',
  full_moon: '🌕',
  waning_gibbous: '🌖',
  last_quarter: '🌗',
  waning_crescent: '🌘',
};

export function MoonCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);
  const moonData = context.situations['moon-phase'] as MoonPhaseData | undefined;

  if (!moonData?.phaseName) {
    return (
      <View style={s.content}>
        <Text style={[s.icon, compact && s.iconCompact]}>🌙</Text>
        <Text style={[s.label, { color: colors.textSecondary }]}>
          {context.language === 'zh' ? '月相' : context.language === 'es' ? 'Luna' : 'Moon'}
        </Text>
      </View>
    );
  }

  const t = getTranslation(context.language);
  const phaseInfo = t.phases[moonData.phaseName];
  const emoji = PHASE_EMOJIS[moonData.phaseName] ?? '🌙';

  return (
    <View style={s.content}>
      <View style={s.row}>
        <Text style={[styles.emoji, compact && styles.emojiCompact]}>{emoji}</Text>
        <View style={s.info}>
          <Text style={[s.phaseName, { color: colors.text }, compact && s.phaseNameCompact]} numberOfLines={1}>
            {phaseInfo.phaseName}
          </Text>
          {phaseInfo.trigramSymbol && (
            <Text style={[s.trigram, { color: colors.textSecondary }]}>
              {phaseInfo.trigramSymbol} {phaseInfo.chinese}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    gap: CARD_SPACING.gapSm,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CARD_SPACING.gap,
  },
  // scale-exempt: moon-row-glyph — in-row phase emoji sized to the info row, not the display-icon role.
  // Read as `styles.emoji`, never through the scaled map.
  emoji: {
    fontSize: 24,
  },
  emojiCompact: {
    fontSize: 18,
  },
  info: {
    flex: 1,
  },
  phaseName: {
    ...CARD_TYPOGRAPHY.title,
  },
  phaseNameCompact: {
    ...CARD_TYPOGRAPHY.titleCompact,
  },
  trigram: {
    ...CARD_TYPOGRAPHY.caption,
  },
});
