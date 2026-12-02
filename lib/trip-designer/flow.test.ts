import { describe, expect, it } from "vitest";
import {
  addNights,
  normalizeSavedTrip,
  roomGroupUpdate,
  suggestedRooms,
} from "./flow";
import { emptyTrip, validateStep, type Trip } from "./schema";
import { decodeTrip, encodeTrip } from "./state";
const trip: Trip = {
  ...emptyTrip,
  departureCity: "Islamabad",
  destinationId: "skardu",
  durationNights: 2,
  templateId: "weekend-escape",
  vehicleId: "corolla",
  dates: { start: "2099-06-01", end: "2099-06-03", flexible: false },
  group: { adults: 4, children: [] },
};
describe("Trip Designer draft", () => {
  it("calculates return dates across leap years and year boundaries", () => {
    expect(addNights("2028-02-28", 2)).toBe("2028-03-01");
    expect(addNights("2026-12-30", 5)).toBe("2027-01-04");
    expect(addNights("", 2)).toBe("");
  });
  it("keeps old shared links readable and derives their destination/duration", () => {
    const old = {
      ...emptyTrip,
      departureCity: "Karachi",
      templateId: "skardu-deosai" as const,
      dates: { start: "2099-06-01", end: "2099-06-08", flexible: false },
    };
    const decoded = decodeTrip(
      new URLSearchParams(`trip=${encodeTrip(old)}`).get("trip"),
    )!;
    expect(normalizeSavedTrip(decoded)).toMatchObject({ durationNights: 7 });
  });
  it.each([
    [1, 1],
    [4, 1],
    [5, 2],
    [8, 2],
    [9, 3],
  ])("suggests rooms for %i guests", (guests, rooms) =>
    expect(suggestedRooms(guests)).toBe(rooms),
  );
  it("counts children, clears stale hotel choices and invalidates undersized transport", () => {
    const next = roomGroupUpdate(trip, { adults: 4, children: [{ age: 8 }] });
    expect(next.rooms).toBe(2);
    expect(next.hotelSelections).toEqual([]);
    expect(next.vehicleId).toBeUndefined();
    expect(validateStep({ ...trip, ...next }, 5)).toContain(
      "Select a vehicle for your trip.",
    );
  });
});
