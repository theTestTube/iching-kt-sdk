import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { KnowletContext, getThemeColors, getAbstractColors, fitToBox, HeroList, scaleValue, useScaledStyles, type FitOptions, type HeroBox } from '@iching-kt/core';
import { YinYangId, YIN_YANG_ORDER, getTranslation, parseYinYangInput } from './data';

/**
 * The coloured header as a wide box's hero (#953): 176 dp tall at its reference (padding, a
 * 72 dp glyph and the pinyin), grown or shrunk to the height the pane leaves it.
 */
const HERO_FIT: FitOptions = { reference: 176, min: 110, max: 300 };

/** The pane around that header at screen scale 1: the toggle block, the header's margin and the end padding. */
const HERO_CHROME = 123;

interface Props {
  context: KnowletContext;
}

export function YinYangView({ context }: Props) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const inputPolarity = parseYinYangInput(context.inputData).polarity;
  const [selected, setSelected] = useState<YinYangId>(inputPolarity ?? 'yin');

  const t = getTranslation(context.language);
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const info = t.polarities[selected];
  const aColor = abstractColors.yinyang[selected].activeColor;
  const dColor = abstractColors.yinyang[selected].defaultColor;
  const headerTextColor = abstractColors.yinyang[selected].activeInk;

  const handlePolarityPress = (id: YinYangId) => {
    setSelected(id);
    context.emitOutput('yinyang', id);
  };

  const handleElementPress = () => {
    context.emitOutput('element', info.elementId);
  };

  const screenScale = context.scale ?? 1;

  // The header fitted to the wide pane. The glyph is geometry and takes the fit alone; the
  // pinyin and the padding take the screen scale on top.
  const fitHero = ({ width, height }: HeroBox) => {
    const free = Math.max(height - HERO_CHROME * screenScale, 1);
    const { scale: fit } = fitToBox(width, free / screenScale, HERO_FIT);
    return {
      header: { paddingVertical: scaleValue(24 * fit, screenScale) },
      chinese: { fontSize: 72 * fit },
      pinyin: { fontSize: scaleValue(20 * fit, screenScale) },
    };
  };

  const renderHero = (heroStyles?: ReturnType<typeof fitHero>) => (
    <>
      {/* Toggle */}
      <View style={[s.toggle, { backgroundColor: colors.surface }]}>
        {YIN_YANG_ORDER.map((id) => {
          const isActive = id === selected;
          const ac = abstractColors.yinyang[id].activeColor;
          const tc = abstractColors.yinyang[id].activeInk;
          return (
            <Pressable
              key={id}
              style={[
                s.toggleButton,
                { backgroundColor: isActive ? ac : colors.background, borderColor: ac },
              ]}
              onPress={() => handlePolarityPress(id)}
            >
              <Text style={[s.toggleChar, { color: isActive ? tc : ac }]}>
                {t.polarities[id].chinese}
              </Text>
              <Text style={[s.togglePinyin, { color: isActive ? tc : colors.textSecondary }]}>
                {t.polarities[id].pinyin}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Header */}
      <View style={[s.header, { backgroundColor: aColor }, heroStyles?.header]}>
        <Text style={[s.headerChinese, { color: headerTextColor }, heroStyles?.chinese]}>{info.chinese}</Text>
        <Text style={[s.headerPinyin, { color: headerTextColor }, heroStyles?.pinyin]}>
          {info.pinyin}
        </Text>
      </View>
    </>
  );

  const list = (
    <>
      {/* Description */}
      <View style={[s.section, { backgroundColor: colors.surface }]}>
        <Text style={[s.description, { color: colors.text }]}>{info.description}</Text>
      </View>

      {/* Qualities */}
      <View style={[s.section, { backgroundColor: colors.surface }]}>
        <Text style={[s.sectionTitle, { color: colors.textSecondary }]}>
          {t.labels.qualities}
        </Text>
        <View style={s.qualitiesWrap}>
          {info.qualities.map((q, i) => (
            <View
              key={i}
              style={[
                s.chip,
                {
                  backgroundColor: i < 3 ? aColor : dColor,
                  borderColor: aColor,
                },
              ]}
            >
              <Text
                style={[
                  s.chipText,
                  {
                    color: i < 3
                      ? headerTextColor
                      : aColor,
                  },
                ]}
              >
                {q}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Element emit button */}
      <View style={[s.section, s.emitRow, { backgroundColor: colors.surface, marginBottom: scaleValue(24, context.scale ?? 1) }]}>
        <Pressable
          style={[s.emitButton, { backgroundColor: dColor, borderColor: aColor }]}
          onPress={handleElementPress}
          onLongPress={() => context.showKnowletSelector('element', info.elementId)}
        >
          <Text style={[s.emitButtonText, { color: aColor }]}>
            {t.labels.element}: {info.elementLabel}
          </Text>
        </Pressable>
      </View>
    </>
  );

  return (
    <HeroList
      backgroundColor={colors.background}
      stackedHero={renderHero()}
      hero={(box) => renderHero(fitHero(box))}
      list={list}
      heroContentStyle={s.heroPane}
    />
  );
}

const styles = StyleSheet.create({
  heroPane: { paddingBottom: 12 },
  toggle: {
    flexDirection: 'row',
    marginTop: 12,
    marginHorizontal: 12,
    borderRadius: 10,
    overflow: 'hidden',
    gap: 12,
    padding: 8,
  },
  toggleButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 2,
  },
  toggleChar: { fontSize: 22, fontWeight: 'bold' },
  togglePinyin: { fontSize: 13 },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  headerChinese: { fontSize: 72, fontWeight: 'bold' },
  headerPinyin: { fontSize: 20, marginTop: 4 },
  section: {
    marginTop: 12,
    marginHorizontal: 12,
    borderRadius: 10,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  description: { fontSize: 15, lineHeight: 22, paddingVertical: 4 },
  qualitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '500' },
  emitRow: { flexDirection: 'row' },
  emitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  emitButtonText: { fontSize: 14, fontWeight: '600' },
});
