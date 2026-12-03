import type en from "@/messages/trip-designer/en.json";

export type HotelLevel = "budget" | "standard" | "premium" | "executive";
export type DayKey = keyof typeof en.dayTitles;
export type PlaceId = keyof typeof en.places;
export type TemplateId = keyof typeof en.packages;
export type Day = {
  title: DayKey;
  driveHours: number;
  places: PlaceId[];
  overnight: PlaceId | null;
  highlights: DayKey[];
  routeTitle?: string;
  activities?: string[];
  stops?: { id: string; name: string }[];
  alternatives?: DayKey[];
  seasonalReplacement?: boolean;
  note?: string;
  stay?: { hotel: string; room: string };
};
export type PackageTemplate = {
  id: TemplateId;
  nights: number;
  days: Day[];
};
export type RoomType = {
  id: string;
  name: string;
  maxOccupancy: number | null;
  publishedPricePkr?: number | null;
};
export type Hotel = {
  id: string;
  location: PlaceId;
  level: HotelLevel;
  name: string;
  roomTypes: RoomType[];
  sourceUrl: string | null;
  checkedOn: string | null;
};
export type Vehicle = {
  id: string;
  label: string;
  capacity: number;
  offRoad: boolean;
  publishedRatePkr: number | null;
  sourceUrl: string;
  publishedRateScope: string;
};
