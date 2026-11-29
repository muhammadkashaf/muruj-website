import { describe, expect, it } from "vitest";
import {
  contactSchema,
  emptyTrip,
  tripSchema,
  validateStep,
  type Trip,
} from "./schema";
import { decodeTrip, encodeTrip } from "./state";
const trip: Trip = {
  ...emptyTrip,
  departureCity: "Skardu",
  destinationId: "skardu",
  templateId: "weekend-escape",
  dates: { start: "2099-06-01", end: "2099-06-03", flexible: false },
};
describe("single source of truth", () => {
  it("accepts complete travel preferences and rejects invalid dates, counts and child ages", () => {
    expect(tripSchema.safeParse(trip).success).toBe(true);
    expect(tripSchema.safeParse(emptyTrip).success).toBe(false);
    expect(
      tripSchema.safeParse({
        ...trip,
        dates: { ...trip.dates, end: trip.dates.start },
      }).success,
    ).toBe(false);
    expect(
      tripSchema.safeParse({
        ...trip,
        dates: { ...trip.dates, start: "2099-02-31" },
      }).success,
    ).toBe(false);
    expect(
      tripSchema.safeParse({
        ...trip,
        group: { adults: 0, children: [{ age: 18 }] },
      }).success,
    ).toBe(false);
    expect(
      tripSchema.safeParse({ ...trip, addOns: ["pickup", "pickup"] }).success,
    ).toBe(false);
    expect(
      validateStep(
        {
          ...trip,
          dates: { start: "2000-01-01", end: "2000-01-03", flexible: false },
        },
        0,
      ),
    ).toHaveLength(1);
  });
  it("requires explicit contact consent and a valid phone", () => {
    expect(
      contactSchema.safeParse({
        name: "Ayesha",
        phone: "0300 1234567",
        contactOk: false,
        website: "",
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        name: "Ayesha",
        phone: "0300 1234567",
        contactOk: true,
        website: "",
      }).success,
    ).toBe(true);
  });
  it("round trips a share URL and strips unknown contact data", () => {
    const decoded = decodeTrip(
      new URLSearchParams(`trip=${encodeTrip(trip)}`).get("trip"),
    );
    expect(decoded).toEqual(trip);
    expect(
      decodeTrip(JSON.stringify({ ...trip, contact: { name: "Private" } })),
    ).not.toHaveProperty("contact");
    expect(decodeTrip("not-json")).toBeNull();
  });
});
