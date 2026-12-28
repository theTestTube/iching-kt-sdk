import type { SituationData } from '@iching-kt/core';

export interface RotationData extends SituationData {
  type: 'rotation';
  /** Magnetic bearing of the top of the screen, 0–359°, normalized */
  heading: number;
  /** Degrees of uncertainty from magnetometer signal */
  accuracy: number;
  timestamp: Date;
}

/** Injection interface — app provides expo-sensors Magnetometer */
export interface ExpoMagnetometer {
  addListener: (
    callback: (data: { x: number; y: number; z: number }) => void
  ) => { remove: () => void };
  setUpdateInterval: (intervalMs: number) => void;
}

/**
 * How far the screen content is turned from the device's natural orientation, in degrees:
 * Android's `Display.getRotation()` (`Surface.ROTATION_*`). The content turns opposite to
 * the device, so 90 means the device was turned counter-clockwise.
 */
export type DisplayRotation = 0 | 90 | 180 | 270;

export interface RotationProviderConfig {
  expoMagnetometer: ExpoMagnetometer;
  /** Default: 100ms (10Hz) */
  updateIntervalMs?: number;
  /** App provides the current rotation; read on every sample. Default: 0 */
  getDisplayRotation?: () => DisplayRotation;
}
