import type { Contact, Trip } from "./schema";
import { tripApi } from "./api";
import en from "@/messages/trip-designer/en.json";

export function whatsappMessage(trip: Trip, contact: Contact, link: string) {
  return [
    en.whatsappMessage.title,
    contact.name,
    trip.departureCity + " / " + trip.dates.start + " – " + trip.dates.end,
    trip.group.adults + trip.group.children.length + " travelers",
    contact.notes,
    link,
  ]
    .filter(Boolean)
    .join("\n");
}
export type Receipt = {
  requestId: string;
  status: "NEW";
  receivedAt: string;
  kind?: "reservation";
  next: { whatsappUrl: string; message: string };
};
export function submitRequest(
  trip: Trip,
  contact: Contact,
  key: string,
  captchaToken: string,
  reservationTotalPkr?: number,
) {
  return tripApi<Receipt>("trip-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({
      trip,
      contact,
      captchaToken,
      ...(reservationTotalPkr !== undefined
        ? { reservation: { totalPkr: reservationTotalPkr } }
        : {}),
    }),
  });
}
