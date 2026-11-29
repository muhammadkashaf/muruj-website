import type { Metadata } from "next";
import SharedTrip from "@/components/trip-designer/SharedTrip";
export const metadata: Metadata = {
  title: "Private trip | Muruj",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function SharedPage() {
  return <SharedTrip />;
}
