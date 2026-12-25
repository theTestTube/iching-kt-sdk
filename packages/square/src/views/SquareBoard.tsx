import type { ReactNode } from 'react';
import { ScrollView, View, StyleSheet, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useScaledStyles } from '@iching-kt/core';
import { SIDE_PANEL_GAP } from '../layout';

interface Props {
  onLayout: (event: LayoutChangeEvent) => void;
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
 */
export function SquareBoard({ onLayout, beside, screenScale, backgroundColor, contentStyle, title, grid, legend }: Props) {
  const styles = useScaledStyles(baseStyles, screenScale);
  // Keyed, so the grid is not remounted when the box turns. The wrappers are kept out of
  // Android's view flattening: flattened, the cells would be siblings of the legend and
  // TalkBack, which orders siblings by position, could read the legend between two rows.
  const gridBlock = <View key="grid" collapsable={false}>{grid}</View>;

  return (
    <ScrollView
      style={{ backgroundColor }}
      contentContainerStyle={[styles.content, contentStyle, beside && styles.beside]}
      onLayout={onLayout}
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
  block: {
    alignItems: 'center',
  },
  sidePanel: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
});
