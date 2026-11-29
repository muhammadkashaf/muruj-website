import type { Metadata } from "next";
import { Shell } from "@/components/trip-designer/Shell";
import "./trip-designer.css";
export const metadata: Metadata = {
  title: "Trip Designer | Muruj Travels",
  description:
    "Build a draft Skardu itinerary and request a personally confirmed quotation from Muruj Travels.",
  robots: { index: false, follow: true },
};
export default function TripLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Shell>{children}</Shell>;
}
