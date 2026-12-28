import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { getThemeColors, getAbstractColors, useScaledStyles } from '@iching-kt/core';
import type { KnowletCardViewProps } from '@iching-kt/core';
import type { RotationData } from '@iching-kt/provider-rotation';
import { getDirectionForHeading } from '../directions';

/**
 * Location seal state for the compass card (#68). Carried on the pinned card's
 * render context as `inputData = { type: 'gps', value: CompassLocationInput }`.
 * INDEPENDENT of the rotation-presence axis: a card can have a live
 * magnetometer AND unavailable location, or vice-versa.
 */
export type CompassLocationState = 'acquiring' | 'precise' | 'coarse' | 'unavailable';

export interface CompassLocationInput {
  /** Terminal or in-flight seal state. Undefined → render no location row. */
  locationState?: CompassLocationState;
  /** Sealed coordinates (present once precise/coarse). */
  frozenPosition?: { latitude: number; longitude: number };
  /** Live, display-only fallback (timezone centroid) shown while acquiring. */
  displayPosition?: { latitude: number; longitude: number };
}

function readLocationInput(inputData: KnowletCardViewProps['context']['inputData']): CompassLocationInput | undefined {
  if (!inputData || inputData.type !== 'gps') return undefined;
  return inputData.value as CompassLocationInput | undefined;
}

const LOCATION_LABELS: Record<string, { acquiring: string; precise: string; coarse: string; unavailable: string }> = {
  en: { acquiring: 'Locating…', precise: 'Precise', coarse: 'Approx.', unavailable: 'Location unavailable' },
  es: { acquiring: 'Ubicando…', precise: 'Precisa', coarse: 'Aprox.', unavailable: 'Ubicación no disponible' },
  zh: { acquiring: '定位中…', precise: '精確', coarse: '大約', unavailable: '無法定位' },
};

function formatCoords(p: { latitude: number; longitude: number }): string {
  return `${p.latitude.toFixed(1)}°, ${p.longitude.toFixed(1)}°`;
}

/**
 * Compass CardView — rotation-presence model (#66), two states:
 *  live:     a `rotation` situation is present → stable current-heading trigram
 *            + N orbits (inside rotating layer, no counter-rotation → feet toward center)
 *            + ^ fixed at 12 o'clock outside rotating layer (top of the screen)
 *            + heading readout.
 *  degraded: no `rotation` situation → heading-less, north-up static rose (US 22).
 *            Default Kan (☵ / N) trigram, no needle, no heading readout.
 *
 * N orbit: container rotates -heading. N sits at 12 o'clock (top), no counter-rotation.
 *   → At heading=0: N at top (feet toward center = downward) ✓
 *   → At heading=90: container rotates -90° → N moves to 9 o'clock (feet still toward center) ✓
 *
 * ^ is OUTSIDE rotating layer, absolutely positioned at 12 o'clock → always the top of the screen.
 */
export function CompassCardView({ context, compact }: KnowletCardViewProps) {
  const s = useScaledStyles(styles, context.scale ?? 1);
  const rotationData = context.situations['rotation'] as RotationData | undefined;
  const hasRotation = rotationData !== undefined;

  const location = readLocationInput(context.inputData);

  const colors = getThemeColors(context.colorScheme);
  const abstractColors = getAbstractColors(context.colorScheme);
  const lang = context.language as 'en' | 'es' | 'zh';

  const currentDir = rotationData
    ? getDirectionForHeading(rotationData.heading)
    : getDirectionForHeading(0); // N (Kan) default

  const elementColor = abstractColors.elements[currentDir.element].activeColor;

  // Sizes
  // scale-exempt: compass-rose — the rose is drawn at its own fixed footprint, as board geometry
  const ROSE = compact ? 36 : 48;
  const ORBIT_R = ROSE * 0.62; // orbit radius for N and ^
  const TRIGRAM_SIZE = ROSE * 0.88; // fits within ROSE box (borderRadius clips overflow on Android)
  // N indicator size
  const N_FONT = ROSE * 0.32;
  // ^ indicator size
  const CARET_FONT = ROSE * 0.36;

  // N orbit animation — cumulative to avoid 359→0 wrap-around jump
  const nOrbitAnim = useRef(new Animated.Value(0)).current;
  const cumRotRef = useRef(0);
  const prevHeadingRef = useRef<number | null>(null);

  useEffect(() => {
    // Degraded (no rotation): leave rose at rotate:0 → north-up, static.
    if (!rotationData) return;
    const h = rotationData.heading;
    if (prevHeadingRef.current === null) {
      cumRotRef.current = -h;
      nOrbitAnim.setValue(cumRotRef.current);
    } else {
      let delta = h - prevHeadingRef.current;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      cumRotRef.current -= delta;
      Animated.timing(nOrbitAnim, {
        toValue: cumRotRef.current,
        duration: 80,
        useNativeDriver: true,
      }).start();
    }
    prevHeadingRef.current = h;
  }, [rotationData?.heading]);

  const nOrbitDeg = nOrbitAnim.interpolate({
    inputRange: [-3600, 3600],
    outputRange: ['-3600deg', '3600deg'],
    extrapolate: 'extend',
  });

  // "No heading", not "No compass": the sensor may exist but be idle on this
  // surface (it only runs while the compass board is open), or the pin may have
  // been sealed without a heading. Claiming hardware absence misleads (#95).
  const DEGRADED_LABEL: Record<string, string> = {
    en: 'No heading',
    es: 'Sin rumbo',
    zh: '無方位',
  };

  // N/^ use transform:translateY to reach orbit — layout stays within ROSE bounds
  // (negative `top` causes Android layout expansion even in position:absolute)
  const nLayoutTop = ROSE / 2 - N_FONT / 2;
  const nLayoutLeft = ROSE / 2 - N_FONT * 0.4;
  const caretLayoutTop = ROSE / 2 - CARET_FONT / 2;
  const caretLayoutLeft = ROSE / 2 - CARET_FONT * 0.38;

  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
        },
      ]}
    >
      {/* Rose: fixed ROSE×ROSE container */}
      <View style={{ width: ROSE, height: ROSE }}>

        {/* ── N orbit layer (rotating) — only when live ── */}
        {hasRotation && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { transform: [{ rotate: nOrbitDeg }] },
            ]}
          >
            {/* N at orbit via translateY — layout stays in bounds, transform doesn't affect layout */}
            <Text
              style={[
                s.orbitN,
                {
                  top: nLayoutTop,
                  left: nLayoutLeft,
                  fontSize: N_FONT,
                  color: colors.primary,
                  transform: [{ translateY: -ORBIT_R }],
                },
              ]}
            >
              N
            </Text>
          </Animated.View>
        )}

        {/* ── ^ fixed at the top of the screen (outside rotating layer, translateY to orbit) ── */}
        {hasRotation && (
          <Text
            style={[
              s.orbitCaret,
              {
                top: caretLayoutTop,
                left: caretLayoutLeft,
                fontSize: CARET_FONT,
                color: colors.primary,
                transform: [{ translateY: -ORBIT_R }],
              },
            ]}
          >
            ^
          </Text>
        )}

        {/* ── Stable trigram (always centered) ── */}
        <Text
          style={[
            s.trigram,
            {
              fontSize: TRIGRAM_SIZE,
              lineHeight: ROSE,
              color: hasRotation ? elementColor : colors.textTertiary,
            },
          ]}
        >
          {currentDir.trigram}
        </Text>
      </View>

      {/* Info */}
      <View style={s.info}>
        {hasRotation && rotationData ? (
          <>
            <Text testID="compass-card-heading" style={[s.heading, { color: colors.text }]}>
              {Math.round(rotationData.heading)}°
            </Text>
            <Text style={[s.direction, { color: colors.textSecondary }]}>
              {currentDir.direction} · {currentDir.names[lang]}
            </Text>
          </>
        ) : (
          <Text testID="compass-card-degraded" style={[s.disabledLabel, { color: colors.textTertiary }]}>
            {DEGRADED_LABEL[lang] ?? DEGRADED_LABEL.en}
          </Text>
        )}

        {/* ── Location seal row (independent of rotation axis, #68) ── */}
        {location?.locationState && (
          <LocationRow location={location} lang={lang} colors={colors} scale={context.scale ?? 1} />
        )}
      </View>
    </View>
  );
}

/**
 * Location seal indicator — a separate row from the rotation readout (#68).
 * Renders nothing meaningful without a locationState (guarded by caller).
 * The "Enable location" affordance for the `unavailable` state is overlaid by
 * the app's pinned-card wrapper — this MIT view only reports the state.
 */
function LocationRow({
  location,
  lang,
  colors,
  scale,
}: {
  scale: number;
  location: CompassLocationInput;
  lang: 'en' | 'es' | 'zh';
  colors: ReturnType<typeof getThemeColors>;
}) {
  const s = useScaledStyles(styles, scale);
  const labels = LOCATION_LABELS[lang] ?? LOCATION_LABELS.en;
  const state = location.locationState;

  if (state === 'acquiring') {
    const provisional = location.displayPosition;
    return (
      <Text
        testID="compass-card-location-acquiring"
        style={[s.location, { color: colors.textTertiary }]}
      >
        {labels.acquiring}
        {provisional ? ` ~${formatCoords(provisional)}` : ''}
      </Text>
    );
  }

  if (state === 'precise' || state === 'coarse') {
    const word = state === 'precise' ? labels.precise : labels.coarse;
    const coords = location.frozenPosition ? formatCoords(location.frozenPosition) : '';
    return (
      <Text
        testID={`compass-card-location-${state}`}
        style={[s.location, { color: colors.textSecondary }]}
      >
        📍 {coords}{coords ? ' · ' : ''}{word}
      </Text>
    );
  }

  // unavailable
  return (
    <Text
      testID="compass-card-location-unavailable"
      style={[s.location, { color: colors.textTertiary }]}
    >
      {labels.unavailable}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 8,
    gap: 10,
  },
  orbitN: {
    position: 'absolute',
    fontWeight: '700',
    textAlign: 'center',
  },
  orbitCaret: {
    position: 'absolute',
    fontWeight: '900',
    textAlign: 'center',
  },
  trigram: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '300',
  },
  info: {
    flex: 1,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
  },
  direction: {
    fontSize: 13,
    marginTop: 2,
  },
  disabledLabel: {
    fontSize: 13,
  },
  location: {
    fontSize: 11,
    marginTop: 2,
  },
});
