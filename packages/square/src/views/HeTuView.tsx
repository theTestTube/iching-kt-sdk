import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { KnowletContext, ActionableElement, scaleValue, useScaledStyles, getThemeColors, getAbstractColors, inkOn } from '@iching-kt/core';
import { resolveActiveBranch } from '../cards/situationInputs';
import type { EarthlyBranch } from '@iching-kt/provider-time';
import { heTuGeometry } from '../layout';

interface Props {
  context: KnowletContext;
}

interface ElementData {
  name: string;
  nameEs: string;
  inner: number;
  outer: number;
  branches: EarthlyBranch[];
}

export const ELEMENTS: Record<string, ElementData> = {
  water: {
    name: 'Water', nameEs: 'Agua',
    inner: 1, outer: 6,
    branches: ['zi', 'hai'],
  },
  fire: {
    name: 'Fire', nameEs: 'Fuego',
    inner: 2, outer: 7,
    branches: ['wu', 'si'],
  },
  wood: {
    name: 'Wood', nameEs: 'Madera',
    inner: 3, outer: 8,
    branches: ['yin', 'mao'],
  },
  metal: {
    name: 'Metal', nameEs: 'Metal',
    inner: 4, outer: 9,
    branches: ['shen', 'you'],
  },
  earth: {
    name: 'Earth', nameEs: 'Tierra',
    inner: 5, outer: 10,
    branches: ['chen', 'xu', 'chou', 'wei'],
  },
};

export function getActiveElement(branch?: EarthlyBranch): string | undefined {
  if (!branch) return undefined;
  for (const [key, data] of Object.entries(ELEMENTS)) {
    if (data.branches.includes(branch)) return key;
  }
  return undefined;
}

export function HeTuView({ context }: Props) {
  const [containerWidth, setContainerWidth] = useState(0);
  const s = context.scale ?? 1;
  const g = heTuGeometry(containerWidth, s);
  const k = g.scale;
  // The board's cells and glyphs come from the width-fit geometry (scale-exempt: square-cell-glyph);
  // the title, subtitle, legend and container padding take the screen scale on top.
  const sc = (value: number) => scaleValue(value * k, s);
  const styles = useScaledStyles(baseStyles, s);
  const currentBranch = resolveActiveBranch(context);
  const activeElement = getActiveElement(currentBranch);
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const handlePress = (elementKey: string) => {
    // Element detail view could be added later
    context.emitOutput('element', elementKey);
  };

  const handleLongPress = (elementKey: string) => {
    context.showKnowletSelector('element', elementKey);
  };

  const renderElement = (elementKey: string) => {
    const data = ELEMENTS[elementKey];
    const isActive = elementKey === activeElement;
    const elementColors = abstractColors.elements[elementKey as keyof typeof abstractColors.elements];
    const activeColor = elementColors?.activeColor || colors.surfaceSecondary;
    const activeInk = elementColors?.activeInk ?? inkOn(activeColor);

    return (
      <ActionableElement
        key={elementKey}
        outputType="element"
        value={elementKey}
        label={context.language === 'es' ? data.nameEs : data.name}
        onPress={() => handlePress(elementKey)}
        onLongPress={() => handleLongPress(elementKey)}
        isActive={isActive}
        activeColor={activeColor}
        colorScheme={context.colorScheme}
        style={{ width: g.element, height: g.element, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={[{ fontSize: g.name, fontWeight: '600', color: colors.text }, isActive && { color: activeInk }]}>
          {context.language === 'es' ? data.nameEs : data.name}
        </Text>
        <Text style={[{ fontSize: g.numbers, marginTop: 2 * k, color: colors.text }, isActive && { color: activeInk }]}>
          {data.inner} · {data.outer}
        </Text>
        <View style={[styles.dotsRow, { gap: g.dotGap, marginTop: 4 * k }]}>
          {Array(data.inner).fill(0).map((_, i) => (
            <View
              key={i}
              style={{
                width: g.dot,
                height: g.dot,
                borderRadius: g.dot / 2,
                backgroundColor: isActive ? activeInk : colors.text,
              }}
            />
          ))}
        </View>
      </ActionableElement>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <Text style={[styles.title, { fontSize: sc(24), marginBottom: sc(4), color: colors.text }]}>
        {context.language === 'es' ? 'Mapa del Río' : 'River Map'}
      </Text>
      <Text style={{ fontSize: sc(14), marginBottom: sc(24), color: colors.textSecondary }}>河圖 He Tu</Text>

      <View style={{ alignItems: 'center', gap: g.gap }}>
        <View style={styles.centered}>{renderElement('water')}</View>
        <View style={[styles.middleRow, { gap: g.rowGap }]}>
          <View style={styles.centered}>{renderElement('metal')}</View>
          <View>{renderElement('earth')}</View>
          <View style={styles.centered}>{renderElement('wood')}</View>
        </View>
        <View style={styles.centered}>{renderElement('fire')}</View>
      </View>

      {currentBranch && activeElement && (
        <View style={{
          marginTop: sc(24),
          padding: sc(12),
          borderRadius: sc(8),
          backgroundColor: colors.surfaceSecondary,
        }}>
          <Text style={{ fontSize: sc(14), color: colors.text }}>
            {context.language === 'es' ? 'Elemento activo: ' : 'Active element: '}
            {context.language === 'es'
              ? ELEMENTS[activeElement].nameEs
              : ELEMENTS[activeElement].name}
          </Text>
        </View>
      )}
    </View>
  );
}

// Only what the width does not decide lives here; every size the cross draws comes from
// `heTuGeometry` (#903).
const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontWeight: '600',
  },
  centered: {
    alignItems: 'center',
  },
  middleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
  },
});
