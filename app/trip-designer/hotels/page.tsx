import type { Metadata } from "next";
import HotelCollection from "@/components/trip-designer/HotelCollection";
export const metadata: Metadata = {
  title: "Hotel Collection | Muruj Travels",
  description:
    "Explore hotel photographs and published seasonal reference room rates. Final availability and quotations are confirmed by the Muruj team.",
};
export default function HotelsPage() {
  return <HotelCollection />;
}
