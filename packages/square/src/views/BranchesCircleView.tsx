import { View, Text, StyleSheet } from 'react-native';
import { KnowletContext, ActionableElement, scaleValue, useContainerSize, useScaledStyles, getThemeColors, getAbstractColors } from '@iching-kt/core';
import { resolveActiveBranch } from '../cards/situationInputs';
import type { EarthlyBranch } from '@iching-kt/provider-time';
import { EARTHLY_BRANCHES } from '@iching-kt/provider-time';
import { getSovereignHexagram, getHexagram } from '@iching-kt/data-hexagrams';
import { branchesCircleGeometry } from '../layout';
import { SquareBoard } from './SquareBoard';

interface Props {
  context: KnowletContext;
}

export const BRANCH_INFO: Record<EarthlyBranch, { chinese: string; animal: string; animalEs: string }> = {
  zi: { chinese: '子', animal: 'Rat', animalEs: 'Rata' },
  chou: { chinese: '丑', animal: 'Ox', animalEs: 'Buey' },
  yin: { chinese: '寅', animal: 'Tiger', animalEs: 'Tigre' },
  mao: { chinese: '卯', animal: 'Rabbit', animalEs: 'Conejo' },
  chen: { chinese: '辰', animal: 'Dragon', animalEs: 'Dragón' },
  si: { chinese: '巳', animal: 'Snake', animalEs: 'Serpiente' },
  wu: { chinese: '午', animal: 'Horse', animalEs: 'Caballo' },
  wei: { chinese: '未', animal: 'Goat', animalEs: 'Cabra' },
  shen: { chinese: '申', animal: 'Monkey', animalEs: 'Mono' },
  you: { chinese: '酉', animal: 'Rooster', animalEs: 'Gallo' },
  xu: { chinese: '戌', animal: 'Dog', animalEs: 'Perro' },
  hai: { chinese: '亥', animal: 'Pig', animalEs: 'Cerdo' },
};

export function BranchesCircleView({ context }: Props) {
  const box = useContainerSize();
  const s = context.scale ?? 1;
  // The board's cells and glyphs come from the box-fit geometry (scale-exempt: square-cell-glyph);
  // the title, subtitle and legend take the screen scale on top, as does the frame's padding.
  const styles = useScaledStyles(baseStyles, s);
  const currentBranch = resolveActiveBranch(context);
  const g = branchesCircleGeometry(box.width, s, box.height, !!currentBranch);
  const k = g.scale;
  const sc = (value: number) => scaleValue(value * k, s);
  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);

  const handlePress = (branch: EarthlyBranch) => {
    const sovereign = getSovereignHexagram(branch);
    context.emitOutput('hexagram', sovereign.hexagramNumber);
  };

  const handleLongPress = (branch: EarthlyBranch) => {
    const sovereign = getSovereignHexagram(branch);
    context.showKnowletSelector('hexagram', sovereign.hexagramNumber);
  };

  const renderBranch = (branch: EarthlyBranch, index: number) => {
    const angle = (index * 30 - 90) * (Math.PI / 180);
    const x = Math.cos(angle) * g.radius;
    const y = Math.sin(angle) * g.radius;

    const info = BRANCH_INFO[branch];
    const sovereign = getSovereignHexagram(branch);
    const hexagram = getHexagram(sovereign.hexagramNumber);
    const isActive = branch === currentBranch;
    const activeInk = abstractColors.hexagram.activeInk;

    return (
      <View
        key={branch}
        style={[styles.branchWrapper, { transform: [{ translateX: x }, { translateY: y }] }]}
      >
        <ActionableElement
          outputType="hexagram"
          value={sovereign.hexagramNumber}
          label={`${info.chinese} ${context.language === 'es' ? info.animalEs : info.animal}`}
          onPress={() => handlePress(branch)}
          onLongPress={() => handleLongPress(branch)}
          isActive={isActive}
          colorScheme={context.colorScheme}
          style={[styles.branchItem, { width: g.item, height: g.item, borderRadius: g.item / 2 }]}
          circular
        >
          <Text style={{ fontSize: g.hexagram, color: isActive ? activeInk : colors.text }}>
            {hexagram?.unicode}
          </Text>
          <Text style={{ fontSize: g.chinese, fontWeight: '600', color: isActive ? activeInk : colors.text }}>
            {info.chinese}
          </Text>
          <Text style={{ fontSize: g.animal, color: isActive ? activeInk : colors.textSecondary }}>
            {context.language === 'es' ? info.animalEs : info.animal}
          </Text>
        </ActionableElement>
      </View>
    );
  };

  const currentSovereign = currentBranch ? getSovereignHexagram(currentBranch) : null;
  const currentHexagram = currentSovereign ? getHexagram(currentSovereign.hexagramNumber) : null;

  const title = (
    <>
      <Text style={[styles.title, { fontSize: sc(24), marginBottom: sc(4), color: colors.text }]}>
        {context.language === 'es' ? 'Doce Ramas Terrestres' : 'Twelve Earthly Branches'}
      </Text>
      <Text style={{ fontSize: sc(14), marginBottom: sc(24), color: colors.textSecondary }}>十二地支</Text>
    </>
  );
  const grid = (
    <View style={{ width: g.ring, height: g.ring, alignItems: 'center', justifyContent: 'center' }}>
      <View style={styles.centerInfo}>
        {currentHexagram && (
          <>
            <Text style={{ fontSize: 48 * k, color: colors.text }}>{currentHexagram.unicode}</Text>
            <Text style={{ fontSize: 14 * k, marginTop: 4 * k, color: colors.textSecondary }}>#{currentHexagram.number}</Text>
          </>
        )}
      </View>
      {EARTHLY_BRANCHES.map((branch, index) => renderBranch(branch as EarthlyBranch, index))}
    </View>
  );
  const legend = currentBranch && currentSovereign && (
    <View style={{
      marginTop: sc(24),
      padding: sc(16),
      borderRadius: sc(8),
      alignItems: 'center',
      backgroundColor: colors.surfaceSecondary,
    }}>
      <Text style={[styles.legendTitle, { fontSize: sc(12), marginBottom: sc(4), color: colors.textTertiary }]}>
        {context.language === 'es' ? 'Hora actual' : 'Current hour'}
      </Text>
      <Text style={{ fontSize: sc(16), fontWeight: '500', color: colors.text }}>
        {BRANCH_INFO[currentBranch].chinese} ({currentBranch}) - {
          context.language === 'es'
            ? BRANCH_INFO[currentBranch].animalEs
            : BRANCH_INFO[currentBranch].animal
        }
      </Text>
      <Text style={{ fontSize: sc(12), marginTop: sc(4), color: colors.textSecondary }}>
        {currentSovereign.phase === 'waxing'
          ? (context.language === 'es' ? 'Yang creciente' : 'Yang waxing')
          : (context.language === 'es' ? 'Yin creciente' : 'Yin waxing')}
        {' '}{currentSovereign.yangLines}/6
      </Text>
    </View>
  );

  return (
    <SquareBoard
      onLayout={box.onLayout}
      beside={g.beside}
      screenScale={s}
      backgroundColor={colors.background}
      title={title}
      grid={grid}
      legend={legend}
    />
  );
}

// Only what the box does not decide lives here; every size the ring draws comes from
// `branchesCircleGeometry` (#903).
const baseStyles = StyleSheet.create({
  title: {
    fontWeight: '600',
  },
  centerInfo: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchWrapper: {
    position: 'absolute',
  },
  branchItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendTitle: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
