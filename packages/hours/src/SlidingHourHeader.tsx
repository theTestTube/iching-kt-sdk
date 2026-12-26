import { useRef, useState, useEffect } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { fitToBox, scaleValue, SLIDING_HEADER_FIT } from '@iching-kt/core';
import type { EarthlyBranch } from '@iching-kt/provider-time';

interface BranchDisplayInfo {
  chinese: string;
  pinyin: string;
  animal: string;
}

interface Props {
  branch: EarthlyBranch;
  getBranchInfo: (branch: EarthlyBranch) => BranchDisplayInfo;
  hideOriginRef: boolean;
  textColor: string;
  textSecondaryColor: string;
  /** The screen scale (#951), on top of the width fit. */
  scale?: number;
  /** The height the header may take, in a wide box (#953); omitted, only the width fits it. */
  maxHeight?: number;
}

const BRANCH_ORDER: EarthlyBranch[] = [
  'zi', 'chou', 'yin', 'mao', 'chen', 'si',
  'wu', 'wei', 'shen', 'you', 'xu', 'hai',
];

function getOffsetBranch(currentBranch: EarthlyBranch, offset: number): EarthlyBranch {
  const currentIndex = BRANCH_ORDER.indexOf(currentBranch);
  const targetIndex = (currentIndex + offset + 12) % 12;
  return BRANCH_ORDER[targetIndex];
}

const SLOTS = [-2, -1, 0, 1, 2];

function scaleForPosition(pos: number): number {
  return Math.abs(pos) === 0 ? 1 : 0.5;
}

function opacityForPosition(pos: number): number {
  return Math.abs(pos) <= 1 ? 1 : 0;
}

function pinyinOpacityForPosition(pos: number): number {
  return pos === 0 ? 1 : 0;
}

export function SlidingHourHeader({ branch, getBranchInfo, hideOriginRef, textColor, textSecondaryColor, scale: screenScale = 1, maxHeight = 0 }: Props) {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const prevBranchRef = useRef<EarthlyBranch | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    if (prevBranchRef.current === null) {
      prevBranchRef.current = branch;
      return;
    }
    if (prevBranchRef.current === branch) return;

    const oldIndex = BRANCH_ORDER.indexOf(prevBranchRef.current);
    const newIndex = BRANCH_ORDER.indexOf(branch);
    const diff = (newIndex - oldIndex + 12) % 12;
    // diff <= 6 means forward (next pressed), > 6 means backward (prev pressed)
    const startValue = diff <= 6 ? 1 : -1;

    slideAnim.setValue(startValue);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    prevBranchRef.current = branch;
  }, [branch, slideAnim]);

  // The header's height and its hero glyph come from the width it is given (#903): 200 dp
  // and a 96 dp shichen on the 350 dp a 390 dp phone leaves it, and proportional either side.
  // Under a height bound it is the smaller of the two: `fitToBox` reads a side as a width.
  const { size: fitHeight, scale: fit } = fitToBox(
    containerWidth,
    (maxHeight * SLIDING_HEADER_FIT.referenceWidth!) / SLIDING_HEADER_FIT.reference,
    SLIDING_HEADER_FIT,
  );
  // The header and its hero are board geometry: the width fit alone, never the screen scale.
  // The secondary labels take the screen scale on top.
  const height = fitHeight;
  const k = (value: number) => scaleValue(value * fit, screenScale);
  const slotWidth = containerWidth / 3;

  const renderSlot = (slot: number) => {
    const slotBranch = getOffsetBranch(branch, slot);
    const info = getBranchInfo(slotBranch);

    // Each slot's effective position = slot + slideAnim
    // slideAnim ranges from -1 to 0 to 1
    const translateX = slideAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [
        (slot - 1) * slotWidth,
        slot * slotWidth,
        (slot + 1) * slotWidth,
      ],
    });

    const scale = slideAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [
        scaleForPosition(slot - 1),
        scaleForPosition(slot),
        scaleForPosition(slot + 1),
      ],
    });

    const opacity = slideAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [
        opacityForPosition(slot - 1),
        opacityForPosition(slot),
        opacityForPosition(slot + 1),
      ],
    });

    const pinyinOp = slideAnim.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [
        pinyinOpacityForPosition(slot - 1),
        pinyinOpacityForPosition(slot),
        pinyinOpacityForPosition(slot + 1),
      ],
    });

    return (
      <Animated.View
        key={slot}
        style={[
          styles.slot,
          {
            opacity,
            transform: [
              { translateX },
              { scale },
            ],
          },
        ]}
      >
        <Text style={{ fontSize: 96 * fit, fontWeight: '200', color: textColor }}>{info.chinese}</Text>
        {!hideOriginRef && (
          <Animated.View style={{ opacity: pinyinOp }}>
            <Text style={{ fontSize: k(18), fontStyle: 'italic', color: textSecondaryColor }}>{info.pinyin} shí</Text>
          </Animated.View>
        )}
        <Text style={{ fontSize: k(28), fontWeight: '600', marginBottom: k(8), color: textColor }}>{info.animal}</Text>
      </Animated.View>
    );
  };

  return (
    <View
      style={[styles.container, { height }]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {containerWidth > 0 && SLOTS.map(renderSlot)}
    </View>
  );
}

// Only what the width does not decide lives here; the height and every glyph come from
// `SLIDING_HEADER_FIT` (#903).
const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
