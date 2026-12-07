import type { WeightUnit } from '../types/atlas';

export const KG_TO_LBS = 2.20462262185;

/**
 * Converts canonical kg into display weight rounded to practical gym increments.
 */
export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  if (unit === 'kg') {
    return Math.round(kg * 4) / 4; // 0.25 kg precision
  }
  const rawLbs = kg * KG_TO_LBS;
  return Math.round(rawLbs * 2) / 2; // 0.5 lbs precision
}

/**
 * Converts user-entered display weight back into canonical kg for database storage.
 */
export function fromDisplayWeight(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (unit === 'kg') {
    return Math.round(value * 100) / 100;
  }
  return Math.round((value / KG_TO_LBS) * 100) / 100;
}

export function formatWeightValue(kg: number, unit: WeightUnit): string {
  const converted = toDisplayWeight(kg, unit);
  return Number.isInteger(converted) ? String(converted) : converted.toFixed(1).replace(/\.0$/, '');
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${formatWeightValue(kg, unit)} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
