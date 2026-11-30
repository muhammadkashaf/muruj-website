import { hotelPhotos } from "@/config/trip-images";
import { Photo } from "./Primitives";

export function HotelPhoto({ id, name }: { id: string; name: string }) {
  const property = hotelPhotos(id)[0];
  return <Photo src={property?.local} alt={name} />;
}
