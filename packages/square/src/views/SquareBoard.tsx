import type { ReactNode } from 'react';
import { ScrollView, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useScaledStyles, type ContainerSize } from '@iching-kt/core';
import { SIDE_PANEL_GAP } from '../layout';

interface Props {
  /** The measured box the grid is fitted to. */
  box: ContainerSize;
  /** Whether the legend sits beside the grid. */
  beside: boolean;
  screenScale: number;
  backgroundColor: string;
  contentStyle?: StyleProp<ViewStyle>;
  title: ReactNode;
  grid: ReactNode;
  legend: ReactNode;
}

/**
 * The frame of a square board (#952). The box it measures is the one the grid is fitted to,
 * and it scrolls when the content is taller. In a column the title is above the grid and the
 * legend below it; beside, both move to a side column and the grid takes the full height.
 * The grid always comes before the legend in the tree, which is the order TalkBack reads.
 * Until the box is measured the content is laid out but not shown: it would be drawn at the
 * reference footprint and jump to its size a frame later.
 */
export function SquareBoard({ box, beside, screenScale, backgroundColor, contentStyle, title, grid, legend }: Props) {
  const styles = useScaledStyles(baseStyles, screenScale);
  const measured = box.width > 0 && box.height > 0;
  // Keyed, so the grid is not remounted when the box turns. The wrappers are kept out of
  // Android's view flattening: flattened, the cells would be siblings of the legend and
  // TalkBack, which orders siblings by position, could read the legend between two rows.
  const gridBlock = <View key="grid" collapsable={false}>{grid}</View>;

  return (
    <ScrollView
      style={{ backgroundColor }}
      contentContainerStyle={[styles.content, contentStyle, beside && styles.beside, !measured && styles.unmeasured]}
      onLayout={box.onLayout}
    >
      {beside ? (
        <>
          {gridBlock}
          <View key="side" testID="board-side-panel" style={styles.sidePanel} collapsable={false}>
            {title}
            {legend}
          </View>
        </>
      ) : (
        <>
          <View key="title" style={styles.block}>{title}</View>
          {gridBlock}
          <View key="legend" style={styles.block} collapsable={false}>{legend}</View>
        </>
      )}
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  beside: {
    flexDirection: 'row',
    gap: SIDE_PANEL_GAP,
  },
  unmeasured: {
    opacity: 0,
  },
  block: {
    alignItems: 'center',
  },
  sidePanel: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
});
