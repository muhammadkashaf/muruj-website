import { tripSchema, validateStep, type DraftTrip, type Trip } from "./schema";
export function resumeDraftStep(trip: DraftTrip, step: number) {
  const target = Math.min(6, Math.max(0, step));
  for (let index = 0; index < target; index++) {
    if (validateStep(trip, index).length) return index;
  }
  return target;
}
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
