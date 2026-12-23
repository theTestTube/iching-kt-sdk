import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  HexagramLines,
  getThemeColors,
  getTranslationSourceForLanguage,
  isOriginLanguage,
  CARD_TYPOGRAPHY,
  CARD_SPACING, useScaledStyles } from '@iching-kt/core';
import type { KnowletCardViewProps } from '@iching-kt/core';
import type { SolarTimeData } from '@iching-kt/provider-solar-time';
import type { EarthlyBranch } from '@iching-kt/provider-time';
import { getSovereignHexagram } from '@iching-kt/data-hexagrams';
import { getHexagram, getHexagramTranslationBySource } from '@iching-kt/data-hexagrams';
import { getTranslation } from './data';

/** Map solar time minutes to earthly branch */
const BRANCHES: EarthlyBranch[] = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];

function getBranchForMinutes(totalMinutes: number): EarthlyBranch {
  // Each shichen = 120 minutes, starting at 23:00 (minute 1380)
  const adjusted = (totalMinutes + 60) % 1440; // shift so zi starts at 0
  const index = Math.floor(adjusted / 120);
  return BRANCHES[index];
}

/**
 * HoursCardView - Compact card showing the current hour's sovereign hexagram.
 */
export function HoursCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);
  const solarTime = context.situations['solar-time'] as SolarTimeData | undefined;

  // Fallback when no solar time data. Guard on the snapshot itself, not on a
  // derived minute value — solar midnight is minute 0, which a truthiness check
  // would wrongly read as "no data".
  if (!solarTime) {
    return (
      <View style={s.content}>
        <Text style={[s.icon, compact && s.iconCompact]}>⏰</Text>
        <Text style={[s.label, { color: colors.textSecondary }]}>
          {context.language === 'zh' ? '時辰' : context.language === 'es' ? 'Hora' : 'Hour'}
        </Text>
      </View>
    );
  }

  // SolarTimeData exposes solarHour/solarMinute; derive minutes-of-day from
  // those real fields (the provider never emits a `solarTimeMinutes` field).
  const solarTimeMinutes = solarTime.solarHour * 60 + solarTime.solarMinute;
  const branch = getBranchForMinutes(solarTimeMinutes);
  const sovereign = getSovereignHexagram(branch);
  const hex = getHexagram(sovereign.hexagramNumber);
  if (!hex) return null;

  const source = getTranslationSourceForLanguage(context.language, context.translationPreferences);
  const translation = getHexagramTranslationBySource(sovereign.hexagramNumber, context.language, source as any);
  const name = translation?.name ?? hex.chinese;
  const t = getTranslation(context.language);
  const branchInfo = t.branches[branch];

  return (
    <View style={s.content}>
      <View style={s.row}>
        <Text style={[styles.unicode, compact && styles.unicodeCompact, { color: colors.text }]}>
          {hex.unicode}
        </Text>
        <View style={s.info}>
          <Text style={[s.branchName, { color: colors.textTertiary }]}>
            {branchInfo.chinese} {branchInfo.timeRange}
          </Text>
          <Text
            style={[s.name, { color: colors.text }, compact && s.nameCompact]}
            numberOfLines={1}
          >
            {name}
          </Text>
        </View>
        <HexagramLines binary={hex.binary} size={compact ? 18 : 24} colorScheme={context.colorScheme} />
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
  // scale-exempt: hours-row-glyph — in-row hexagram glyph sized to the info row, not the display-icon role.
  // Read as `styles.unicode`, never through the scaled map.
  unicode: {
    fontSize: 24,
  },
  unicodeCompact: {
    fontSize: 18,
  },
  info: {
    flex: 1,
  },
  branchName: {
    ...CARD_TYPOGRAPHY.caption,
  },
  name: {
    ...CARD_TYPOGRAPHY.title,
  },
  nameCompact: {
    ...CARD_TYPOGRAPHY.titleCompact,
  },
});
