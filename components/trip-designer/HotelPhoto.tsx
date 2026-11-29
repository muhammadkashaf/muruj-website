import { hotelAreaPhoto, hotelPhotos } from "@/config/trip-images";
import { Photo } from "./Primitives";
import { useMessages } from "./Messages";

export function HotelPhoto({
  id,
  name,
  city,
}: {
  id: string;
  name: string;
  city?: string;
}) {
  const { m } = useMessages();
  const property = hotelPhotos(id)[0];
  const image = property ?? hotelAreaPhoto(city);
  return (
    <Photo
      src={image.local}
      alt={property ? name : image.label}
      caption={property ? undefined : m.catalog.destinationPhoto}
    />
  );
}
