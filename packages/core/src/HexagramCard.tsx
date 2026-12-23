import { View, Text, StyleSheet } from 'react-native';
import type { KnowletContext } from './types';
import { ActionableElement } from './ActionableElement';
import { getThemeColors } from './theme';
import { useScaledStyles } from './scale';
import { isOriginLanguage, getTranslationSourceForLanguage } from './translations';
import { getHexagram, getHexagramTranslationBySource } from '@iching-kt/data-hexagrams';

interface Props {
  context: KnowletContext;
  hexagramNumber: number;
  label?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: any;
}

/**
 * Miniaturized hexagram card component used for displaying hexagram information
 * in compact views like HoursView.
 *
 * Uses the user's translation source preferences to ensure consistent translations
 * across the application.
 */
export function HexagramCard({
  context,
  hexagramNumber,
  label,
  onPress,
  onLongPress,
  style,
}: Props) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const colors = getThemeColors(context.colorScheme);
  const hexagram = getHexagram(hexagramNumber);

  // Get translation using the user's preferred source for their language
  const translationSource = getTranslationSourceForLanguage(
    context.language,
    context.translationPreferences
  );
  const translation = getHexagramTranslationBySource(
    hexagramNumber,
    context.language,
    translationSource as any
  );

  if (!hexagram || !translation) {
    return (
      <View style={[s.container, { backgroundColor: colors.surfaceSecondary }]}>
        <Text style={[s.error, { color: colors.textSecondary }]}>Hexagram not found</Text>
      </View>
    );
  }

  return (
    <ActionableElement
      scale={context.scale ?? 1}
      outputType="hexagram"
      value={hexagramNumber}
      label={`Hexagram ${hexagram.number}: ${translation.name}`}
      onPress={onPress}
      onLongPress={onLongPress}
      isActive={false}
      defaultColor={colors.surfaceSecondary}
      style={[s.card, style]}
    >
      {label && (
        <View style={s.header}>
          <Text style={[s.label, { color: colors.textSecondary }]}>{label}</Text>
        </View>
      )}
      <View style={s.content}>
        <Text style={[s.unicode, { color: colors.text }]}>{hexagram.unicode}</Text>
        <View style={s.info}>
          <Text style={[s.number, { color: colors.textTertiary }]}>#{hexagram.number}</Text>
          <Text style={[s.name, { color: colors.text }]}>{translation.name}</Text>
          {!isOriginLanguage(context.language) && (
            <Text style={[s.chinese, { color: colors.textSecondary }]}>
              {hexagram.chinese} ({hexagram.pinyin})
            </Text>
          )}
        </View>
      </View>
    </ActionableElement>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  error: {
    fontSize: 14,
  },
  card: {
    width: '100%',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unicode: {
    fontSize: 64,
    marginRight: 16,
  },
  info: {
    flex: 1,
    alignItems: 'flex-end',
  },
  number: {
    fontSize: 12,
    marginBottom: 2,
    textAlign: 'right',
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'right',
  },
  chinese: {
    fontSize: 14,
    textAlign: 'right',
  },
});
