import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HotelDetailPage from "@/components/trip-designer/HotelDetailPage";

export const metadata: Metadata = {
  title: "Hotel details | Muruj Travels",
  description:
    "Explore a property and price your stay by date, room type and guest count.",
};

export default async function HotelPage({
  params,
  searchParams,
}: {
  params: Promise<{ hotelId: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { hotelId } = await params;
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(hotelId)) notFound();
  const { date } = await searchParams;
  return (
    <HotelDetailPage
      hotelId={hotelId}
      initialDate={typeof date === "string" ? date : undefined}
    />
  );
}
