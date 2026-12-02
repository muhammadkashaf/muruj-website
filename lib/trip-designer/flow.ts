import type { Options } from "./api";
import type { DraftTrip, Trip } from "./schema";

export const suggestedRooms = (guests: number) =>
  Math.max(1, Math.ceil(guests / 4));
export function addNights(start: string, nights: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isInteger(nights))
    return "";
  const value = Date.parse(start) + nights * 86400000;
  return Number.isFinite(value)
    ? new Date(value).toISOString().slice(0, 10)
    : "";
}
export function durationOptions(
  catalog: Options | null,
  destinationId: Trip["destinationId"],
) {
  const destination = catalog?.destinations.find((d) => d.id === destinationId);
  return (
    catalog?.templates.filter((p) => destination?.templates.includes(p.id)) ??
    []
  );
}
export function roomGroupUpdate(
  trip: DraftTrip,
  group: Trip["group"],
): Partial<Trip> {
  const guests = group.adults + group.children.length;
  return {
    group,
    rooms: suggestedRooms(guests),
    hotelSelections: [],
    vehicleId: undefined,
    transportPreference: undefined,
  };
}
export function normalizeSavedTrip<T extends DraftTrip>(
  trip: T,
  catalog: Options | null = null,
): T {
  const nights = Math.round(
    (Date.parse(trip.dates.end) - Date.parse(trip.dates.start)) / 86400000,
  );
  const destination = trip.destinationId
    ? catalog?.destinations.find(({ id }) => id === trip.destinationId)
    : catalog?.destinations.find(({ templates }) =>
        templates.some((id) => id === trip.templateId),
      );
  return {
    ...trip,
    destinationId: trip.destinationId ?? destination?.id,
    durationNights: trip.durationNights ?? (nights > 0 ? nights : undefined),
  };
}
