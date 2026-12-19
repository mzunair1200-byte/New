/**
 * Picks a rendering quality tier for the device.
 *
 * "high": desktop-class GPUs. Post-processing (bloom, vignette), denser
 *         mirror-ball tiles, higher pixel ratio.
 * "low":  phones and weak machines. No post-processing, fewer tiles, pixel
 *         ratio capped. PerformanceMonitor can still drop "high" to "low" live.
 */
import { isLowPower } from '../lib/webgl';

export type Quality = 'high' | 'low';

export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'low';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const small = window.innerWidth < 820;
  return isLowPower() || (coarse && small) ? 'low' : 'high';
}

/** URL of a file in /public that works for both normal and preview builds. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
