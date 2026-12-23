import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { KnowletCardViewProps, getThemeColors, getAbstractColors, CARD_TYPOGRAPHY, CARD_SPACING, useScaledStyles } from '@iching-kt/core';
import { getEmptyElementLabel, getTranslation, parseElementInput } from './data';

export function ElementsCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const element = parseElementInput(context.inputData);
  const t = getTranslation(context.language);

  if (!element || !t.elements[element]) {
    return (
      <View style={[s.container, { backgroundColor: colors.surface }]}>
        <Text style={[s.icon]}>☯</Text>
        <Text style={[s.label, { color: colors.textSecondary }]}>
          {getEmptyElementLabel(context.language)}
        </Text>
      </View>
    );
  }

  const info = t.elements[element];
  const aColor = abstractColors.elements[element].activeColor;
  const aInk = abstractColors.elements[element].activeInk;
  const dColor = abstractColors.elements[element].defaultColor;

  return (
    <View style={[s.container, { backgroundColor: colors.surface }]}>
      <View style={[styles.badge, { backgroundColor: aColor }]}>
        <Text style={[styles.chinese, { fontSize: compact ? 22 : 28, color: aInk }]}>{info.chinese}</Text>
      </View>
      <Text style={[s.name, { color: colors.text }]}>
        {element.charAt(0).toUpperCase() + element.slice(1)}
      </Text>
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
    textTransform: 'capitalize',
  },
});
