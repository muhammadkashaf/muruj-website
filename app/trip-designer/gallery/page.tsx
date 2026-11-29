import type { Metadata } from "next";
import PhotoCollection from "@/components/trip-designer/PhotoCollection";
export const metadata: Metadata = {
  title: "Photo Library | Muruj Travels",
  description:
    "Browse the imported reference collection of hotel and destination photographs.",
};
export default function GalleryPage() {
  return <PhotoCollection />;
}
