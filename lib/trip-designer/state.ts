import { tripSchema, type Trip } from "./schema";
export const DRAFT_KEY = "muruj-trip-designer:v2";
export const LEGACY_DRAFT_KEY = "muruj-trip-designer:v1";
// URL contains travel preferences only. Never put contact details, consent or tokens here.
export function encodeTrip(trip: Trip) {
  return encodeURIComponent(JSON.stringify(trip));
}
export function decodeTrip(value: string | null): Trip | null {
  if (!value || value.length > 16000) return null;
  try {
    const result = tripSchema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
export function planPath(trip: Trip) {
  return `/trip-designer/plan?trip=${encodeTrip(trip)}`;
}
