const HAPTICS_KEY = 'polyvia:haptics';

const LIGHT_MS = 10;
const CONFIRM_MS = 15;

export type HapticLevel = 'light' | 'confirm';

/**
 * Checks whether the current browser exposes the Vibration API.
 * Note: iOS Safari does not support navigator.vibrate (no web Taptic API),
 * so this gracefully returns false there.
 * Structured as a single module so a future Capacitor Android adapter can
 * replace the vibrate() call without touching UI components.
 */
export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function getHapticsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(HAPTICS_KEY);
    if (raw === null) return true; // Enabled by default where supported
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(HAPTICS_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

/**
 * Triggers a single subtle haptic pulse directly inside a user gesture handler.
 * Never throws, never uses multi-pulse patterns, and fails silently when
 * disabled or unsupported.
 */
export function triggerHaptic(level: HapticLevel): void {
  if (!isHapticsSupported() || !getHapticsEnabled()) {
    return;
  }
  try {
    navigator.vibrate(level === 'confirm' ? CONFIRM_MS : LIGHT_MS);
  } catch {
    // Fail silently on restricted devices/browsers
  }
}

export function hapticLight(): void {
  triggerHaptic('light');
}

export function hapticConfirm(): void {
  triggerHaptic('confirm');
}
