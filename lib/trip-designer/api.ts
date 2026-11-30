import type {
  Day,
  Hotel,
  HotelLevel,
  PackageTemplate,
  PlaceId,
  TemplateId,
  Vehicle,
} from "@/config/catalog";
import type { Trip } from "./schema";
export type DestinationId =
  keyof typeof import("@/messages/trip-designer/en.json").flow.destinations;
export type Destination = {
  id: DestinationId;
  templates: TemplateId[];
  transportMode?: "road";
  hub?: string;
};
export type Options = {
  status: "planning-options" | "no-options";
  cities: string[];
  destinations: Destination[];
  templates: (Omit<PackageTemplate, "days"> & {
    stayLocations?: PlaceId[];
    requires4x4?: boolean;
  })[];
  hotels: Hotel[];
  vehicles: Vehicle[];
};
export type Estimate = {
  totalPkr: number | null;
  perPersonPkr: number | null;
  accommodationPkr: number | null;
  transportPkr: number | null;
  addOnsPkr: number | null;
  priceRuleVersion: string;
};
export type Quote = {
  plan: {
    template: PackageTemplate;
    nights: number;
    days: Day[];
    hotelSelections: Trip["hotelSelections"];
    closest: boolean;
  };
  destination: Destination;
  hotels: Hotel[];
  vehicles: Vehicle[];
  addOns: { id: Trip["addOns"][number]; pricePkr: number | null }[];
  selectedVehicleId: string | null;
  transportScope: "skardu-land-only" | "selected-origin" | "tour-hub-only";
  transportDetails?: {
    hub: string;
    start: string;
    end: string;
    roadDaysEachWay: number;
    minimumRoadLeadDays: number;
    offRoadDays: number;
    offRoadGuidePkr: number;
  };
  packageSubtotalPkr?: number | null;
  nightRates: Record<number, Record<string, Record<string, number | null>>>;
  nightGuideRates?: Quote["nightRates"];
  selectionNotes: number[];
  editablePlaces: PlaceId[];
  estimate: Estimate;
  guideEstimate?: Omit<Estimate, "priceRuleVersion"> | null;
};
export type DirectoryHotel = {
  id: string;
  name: string;
  city: string;
  category: string;
  level: HotelLevel;
  address: string | null;
  canPlanStay: boolean;
  sourceUrl: string | null;
  checkedOn: string | null;
  rooms: {
    id: string;
    name: string;
    maxOccupancy: number | null;
    nightlyPkr: number | null;
    publishedPricePkr: number | null;
  }[];
};
export type HotelStayQuote = {
  hotel: DirectoryHotel;
  nights: number;
  roomQuotes: Record<
    string,
    {
      totalPkr: number | null;
      capacity: "fits" | "exceeds" | "unconfirmed";
      guidePkr?: number | null;
    }
  >;
};
export class TripApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function tripApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/trips/" + path, init);
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    const message =
      typeof result?.message === "string"
        ? result.message
        : "Trip Designer is temporarily unavailable.";
    throw new TripApiError(response.ok ? 502 : response.status, message);
  }
  return result as T;
}
export function getOptions(date: string, city: string, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (date) query.set("date", date);
  if (city) query.set("city", city);
  return tripApi<Options>("form-options?" + query, { signal });
}
export function getQuote(trip: Trip, signal?: AbortSignal) {
  return tripApi<Quote>("quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(trip),
    signal,
  });
}
