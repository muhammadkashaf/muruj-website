import {
  object,
  string,
  int,
  array,
  boolean,
  enum as choice,
  union,
  literal,
  optional,
  email,
  pipe,
  transform,
  refine,
  superRefine,
  extend,
  regex,
  trim,
  minLength,
  maxLength,
  minimum,
  maximum,
  NEVER,
  type infer as Infer,
} from "zod/mini";
import en from "@/messages/trip-designer/en.json";
import { suggestedRooms } from "./flow";

// Zod Mini keeps the same single source of truth while tree-shaking unused validators.
const integer = (min: number, max: number) =>
  int().check(minimum(min), maximum(max));
const boundedString = (max: number) => string().check(maxLength(max));
const isoDate = string().check(
  regex(/^\d{4}-\d{2}-\d{2}$/),
  refine(
    (v) =>
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
  ),
);
const tripFields = object({
  destinationId: optional(
    choice(["skardu", "khaplu", "deosai", "hunza-skardu-besham"]),
  ),
  durationNights: optional(integer(1, 30)),
  transportPreference: optional(choice(["small", "family", "group"])),
  departureCity: string().check(
    trim(),
    minLength(1, en.errors.city),
    maxLength(80),
  ),
  dates: object({ start: isoDate, end: isoDate, flexible: boolean() }),
  group: object({
    adults: integer(1, 30),
    children: array(object({ age: integer(0, 17) })).check(maxLength(20)),
  }),
  rooms: integer(1, 30),
  groupType: choice(["family", "friends", "couple", "corporate", "solo"]),
  templateId: choice([
    "weekend-escape",
    "standard-skardu",
    "skardu-deosai",
    "hunza-skardu-besham",
    "custom",
  ]),
  hotelLevel: choice(["budget", "standard", "premium", "executive"]),
  transportMode: choice(["flight", "road", "either"]),
  interests: array(
    choice(["nature", "adventure", "photography", "culture", "relaxation"]),
  ).check(maxLength(5)),
  hotelSelections: array(
    object({
      day: integer(1, 30),
      hotelId: boundedString(80),
      roomTypeId: boundedString(80),
    }),
  ).check(maxLength(30)),
  vehicleId: optional(boundedString(80)),
  addOns: array(choice(["pickup", "dropoff", "extra-night"])).check(
    maxLength(3),
  ),
});
export const draftSchema = extend(tripFields, {
  hotelLevel: union([literal(""), tripFields.shape.hotelLevel]),
  groupType: union([literal(""), tripFields.shape.groupType]),
  transportMode: union([literal(""), tripFields.shape.transportMode]),
  rooms: integer(0, 30),
  departureCity: boundedString(80),
  dates: object({
    start: union([literal(""), isoDate]),
    end: union([literal(""), isoDate]),
    flexible: boolean(),
  }),
  group: object({
    adults: integer(0, 30),
    children: array(object({ age: integer(-1, 17) })).check(maxLength(20)),
  }),
});
export type DraftTrip = Infer<typeof draftSchema>;
export const tripSchema = tripFields.check(
  superRefine<Infer<typeof tripFields>>((v, ctx) => {
    const n = nightsBetween(v.dates.start, v.dates.end);
    if (n < 1 || n > 30)
      ctx.addIssue({
        code: "custom",
        path: ["dates", "end"],
        message: en.errors.dates,
      });
    if (v.durationNights !== undefined && v.durationNights !== n)
      ctx.addIssue({
        code: "custom",
        path: ["durationNights"],
        message: en.flow.errors.duration,
      });
    if (
      new Set(v.addOns).size !== v.addOns.length ||
      new Set(v.hotelSelections.map((s) => s.day)).size !==
        v.hotelSelections.length
    )
      ctx.addIssue({ code: "custom", message: en.errors.invalid });
  }),
);
export type Trip = Infer<typeof tripSchema>;
export const phoneToE164 = (input: string): string | null => {
  let value = input.replace(/[\s()-]/g, "");
  if (/^03\d{9}$/.test(value)) value = "+92" + value.slice(1);
  if (/^923\d{9}$/.test(value)) value = "+" + value;
  return /^\+923\d{9}$/.test(value) ? value : null;
};
export const contactSchema = object({
  name: string().check(trim(), minLength(2, en.errors.name), maxLength(100)),
  phone: pipe(
    string(),
    transform((v: string, ctx) => {
      const phone = phoneToE164(v);
      if (!phone) {
        ctx.issues.push({ code: "custom", input: v, message: en.errors.phone });
        return NEVER;
      }
      return phone;
    }),
  ),
  email: optional(union([literal(""), email(en.errors.email)])),
  contactOk: boolean().check(refine((v) => v, en.errors.consent)),
  notes: optional(boundedString(2000)),
  website: literal(""),
});
export type Contact = Infer<typeof contactSchema>;
export function nightsBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
}
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function displayDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value.split("-").reverse().join("/")
    : en.notSet;
}
export const emptyTrip: Trip = {
  departureCity: "",
  dates: { start: "", end: "", flexible: false },
  group: { adults: 1, children: [] },
  rooms: 1,
  groupType: "solo",
  templateId: "custom",
  hotelLevel: "standard",
  transportMode: "either",
  interests: ["nature"],
  hotelSelections: [],
  addOns: [],
};
export const emptyDraft: DraftTrip = {
  ...emptyTrip,
  group: { adults: 0, children: [] },
  rooms: 0,
  groupType: "",
  hotelLevel: "",
  transportMode: "",
  interests: [],
};

export function validateStep(trip: DraftTrip, step: number): string[] {
  if (step === 0)
    return !trip.dates.start
      ? [en.flow.errors.start]
      : trip.dates.start < localToday()
        ? [en.errors.past]
        : [];
  if (step === 1) return trip.departureCity.trim() ? [] : [en.errors.city];
  if (step === 2) return trip.destinationId ? [] : [en.flow.errors.destination];
  if (step === 3)
    return trip.durationNights &&
      trip.templateId !== "custom" &&
      trip.durationNights === nightsBetween(trip.dates.start, trip.dates.end)
      ? []
      : [en.flow.errors.duration];
  if (step === 4) return trip.hotelLevel ? [] : [en.flow.errors.hotel];
  if (step === 5)
    return [
      trip.group.adults < 1 ? en.flow.errors.adults : "",
      !trip.groupType ? en.flow.errors.group : "",
      !trip.transportMode ? en.flow.errors.transport : "",
      !trip.vehicleId ? en.flow.errors.vehicle : "",
      trip.group.children.some((c) => c.age < 0 || c.age > 17)
        ? en.errors.children
        : "",
      trip.rooms <
      suggestedRooms(trip.group.adults + trip.group.children.length)
        ? en.errors.capacity
        : "",
    ].filter(Boolean);
  return [];
}
