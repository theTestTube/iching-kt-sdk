import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  ScrollView,
  View,
  type NativeScrollEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useContainerSize } from './windowClass';

/** A box wider than this many times its height is wide, as for a board's side legend (#952). */
export const HERO_BESIDE_ASPECT = 1.4;

/** The narrowest wide box two panes are drawn in. */
export const HERO_BESIDE_MIN_WIDTH = 480;

/** The size of the hero's pane, padding included. */
export interface HeroBox {
  width: number;
  height: number;
}

export interface HeroListProps {
  backgroundColor: string;
  /** The wide layout's left pane, sized from the box it is given. */
  hero: (box: HeroBox) => ReactNode;
  /** The list: the wide layout's right pane, and below `stackedHero` in a tall box. */
  list: ReactNode;
  /** The hero as drawn above the list in a tall box. */
  stackedHero?: ReactNode;
  /** The whole tall content, for a view whose hero is not above its list. */
  stacked?: ReactNode;
  stackedContentStyle?: StyleProp<ViewStyle>;
  heroContentStyle?: StyleProp<ViewStyle>;
  listContentStyle?: StyleProp<ViewStyle>;
}

/**
 * A board with a hero and a list (#953): stacked in a tall box; in a wide one the hero on the
 * left and the list on the right, each scrolling on its own. Until the box is measured the
 * content is laid out but not shown, so a wide box never flashes the stacked layout.
 *
 * The list's `ScrollView` is the stacked one too and stays mounted when the box turns, so the
 * reader keeps their place: the offset moves by the height of the hero above the list. That place
 * is held, and applied again as the hero and the content change size, until the reader scrolls.
 */
export function HeroList(props: HeroListProps) {
  const { backgroundColor, hero, list, stackedHero, stacked, stackedContentStyle, heroContentStyle, listContentStyle } = props;
  const { width, height, onLayout } = useContainerSize();
  const wide = height > 0 && width >= HERO_BESIDE_MIN_WIDTH && width / height > HERO_BESIDE_ASPECT;

  const scroller = useRef<ScrollView>(null);
  const offset = useRef(0);
  /** The last offset the list reported, and the height of its content. */
  const listAt = useRef(0);
  const contentHeight = useRef(0);
  /** Where the list starts in the stacked content; `null` until the hero above it is measured. */
  const listTop = useRef<number | null>(null);
  /**
   * The place held since a turn, counted from the top of the list, the offset last asked for, and
   * whether the event that answers it is still to come.
   */
  const wanted = useRef<{ inList: number; sized: boolean; target: number | null; echo: boolean } | null>(
    null,
  );
  const wasWide = useRef(wide);

  useLayoutEffect(() => {
    if (wasWide.current === wide) return;
    wasWide.current = wide;
    // A place still held is the reader's: the offset may be what shorter content clamped it to.
    const held = wanted.current?.inList ?? 0;
    const taken = offset.current > 0;
    const inList =
      held || (wide ? Math.max(offset.current - (listTop.current ?? 0), 0) : offset.current);
    // At the top stays at the top, where the hero is.
    wanted.current = held || taken ? { inList, sized: false, target: null, echo: false } : null;
    // The hero is drawn anew in the next tall box, so it is measured anew.
    if (wide) listTop.current = null;
  }, [wide]);

  // Applied once the turned content has its size, or the old height would clamp it, and in a tall
  // box once the hero's height is known. The two are reported in either order.
  const restoreOffset = () => {
    const place = wanted.current;
    if (!place?.sized) return;
    const top = wide || stacked !== undefined ? 0 : listTop.current;
    if (top === null) return;
    place.target = place.inList + top;
    // Only a scroll that moves the list is answered; one still to come from an earlier move stays.
    const reach = Math.max(Math.min(place.target, contentHeight.current - height), 0);
    if (Math.abs(reach - listAt.current) > 1) place.echo = true;
    scrollToOffset(place.target);
  };

  const scrollToOffset = (y: number) => {
    offset.current = y;
    scroller.current?.scrollTo({ y, animated: false });
  };

  // The hero may be drawn at a provisional height first and grow once it has measured itself.
  const moveListTop = (y: number) => {
    const before = listTop.current;
    listTop.current = y;
    if (wanted.current) restoreOffset();
    else if (before !== null && y !== before && offset.current > 0 && offset.current >= before) {
      scrollToOffset(offset.current + y - before);
    }
  };

  const releasePlace = () => {
    wanted.current = null;
  };

  // A drag is the reader's. So is a scroll that neither lands where it was asked to nor stops at
  // the end of shorter content, as a wheel or an accessibility scroll reports no drag. The first
  // event after a scroll of our own that moves the list is not judged: it may be late, or clamped
  // by content that has grown since.
  const followScroll = ({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent) => {
    const y = contentOffset.y;
    // Newer than the last content size report when the two cross.
    contentHeight.current = contentSize.height;
    offset.current = y;
    listAt.current = y;
    const place = wanted.current;
    if (!place || place.target === null) return;
    const { target, echo } = place;
    place.echo = false;
    if (echo || Math.abs(y - target) <= 1) return;
    if (y < target && y >= contentSize.height - layoutMeasurement.height - 1) return;
    releasePlace();
  };

  return (
    <View
      testID="hero-list"
      onLayout={onLayout}
      style={[FILL, wide && ROW, { backgroundColor }, width === 0 && UNMEASURED]}
    >
      {wide && (
        <ScrollView key="hero" testID="hero-pane" style={FILL} contentContainerStyle={heroContentStyle}>
          {hero({ width: width / 2, height })}
        </ScrollView>
      )}
      <ScrollView
        key="list"
        ref={scroller}
        testID="list-pane"
        style={FILL}
        contentContainerStyle={wide ? listContentStyle : stackedContentStyle}
        onScroll={(event) => followScroll(event.nativeEvent)}
        onScrollBeginDrag={releasePlace}
        scrollEventThrottle={16}
        onContentSizeChange={(_, contentSizeHeight) => {
          contentHeight.current = contentSizeHeight;
          if (wanted.current) wanted.current.sized = true;
          restoreOffset();
        }}
      >
        {wide ? (
          list
        ) : (
          stacked ?? (
            <>
              {stackedHero}
              <View
                testID="list-start"
                onLayout={(event) => moveListTop(event.nativeEvent.layout.y)}
              />
              {list}
            </>
          )
        )}
      </ScrollView>
    </View>
  );
}

// Flex only, nothing a screen scale would change.
const FILL = { flex: 1, width: '100%' } as const;
const ROW = { flexDirection: 'row' } as const;
const UNMEASURED = { opacity: 0 } as const;
