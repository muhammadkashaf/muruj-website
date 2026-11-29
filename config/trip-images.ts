import type { PlaceId } from "./catalog";
import type { DestinationId } from "@/lib/trip-designer/api";

type TripImage = {
  id: string;
  label: string;
  local: string;
  kinds: ("hotel" | "destination")[];
  hotelIds?: readonly string[];
  sourceUrl?: string;
  credit?: string;
  license?: string;
  licenseUrl?: string;
  changes?: string;
};

export const placePhotos: Record<PlaceId, string> = {
  skardu: "/images/skardu-hero.png",
  shangrila: "/images/shangrila.png",
  kachura: "/images/kachura.png",
  deosai: "/images/deosai.png",
  khaplu: "/images/khaplu-palace.webp",
  sheosar: "/images/sheosar-lake.webp",
};

export function destinationPhoto(id?: DestinationId) {
  return id ? placePhotos[id] : placePhotos.skardu;
}

export const tripImages: TripImage[] = [
  {
    id: "shangrila-resort",
    hotelIds: ["shangrila"],
    label: "Shangrila Resort Skardu",
    local: "/images/shangrila-resort.webp",
    kinds: ["hotel"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Shangrila_Resort,_Skardu,_Gilgit_Baltistan.JPG",
    credit: "Muhammad Ashar",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "shigar-fort",
    hotelIds: ["serena-shigar", "hotel-cmnac49bp000gut5ad9nhhl5v"],
    label: "Shigar Fort courtyard",
    local: "/images/shigar-fort.webp",
    kinds: ["hotel"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Shigar_Fort_interior.jpg",
    credit: "Faizanahmad",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "khaplu-palace",
    label: "Khaplu Palace",
    local: "/images/khaplu-palace.webp",
    kinds: ["hotel", "destination"],
    hotelIds: ["hotel-cmnac4qm5000hut5apvm9r5jq"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Khaplu_Fort%2C_Skardu.jpg",
    credit: "Ghalibhasnain",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "sheosar-lake",
    label: "Sheosar Lake",
    local: "/images/sheosar-lake.webp",
    kinds: ["destination"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Sheosar_Lake-Deosai_Plains.jpg",
    credit: "Sarah Bashir",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "altit-fort",
    label: "Altit Fort, Hunza",
    local: "/images/altit-fort.webp",
    kinds: ["hotel", "destination"],
    hotelIds: ["hotel-cmna3p0ez0001h95aujvv3vxb"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Altit_Fort%2C_Hunza_Valley%2C_Gilgit_Baltistan.jpg",
    credit: "Furqanlw",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "gilgit-valley",
    label: "Gilgit Valley from Serena Hotel",
    local: "/images/gilgit-valley.webp",
    kinds: ["destination"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Gilgit_view_from_Serena_hotel.jpg",
    credit: "Maighvee",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "pearl-continental-karachi",
    label: "Pearl Continental Karachi",
    hotelIds: ["hotel-cmqf345rl00004k5azwe7k33c"],
    local: "/images/pearl-continental-karachi.webp",
    kinds: ["hotel"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Pearl_Continental_Hotel%2C_Karachi.jpg",
    credit: "Zainub Razvi",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "pearl-continental-bhurban",
    label: "Pearl Continental Bhurban",
    hotelIds: ["hotel-cmmh11whr0006m0uo93vfz1ky"],
    local: "/images/pearl-continental-bhurban.webp",
    kinds: ["hotel"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Pearl_Continental_Bhurban.jpg",
    credit: "Dr Shaggy",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "serena-hunza",
    label: "Serena Hunza exterior",
    hotelIds: ["hotel-cmm2fl1qn000dv0oiwf7560r7"],
    local: "/images/serena-hunza.webp",
    kinds: ["hotel"],
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Serena%2C_Hunza_Valley.jpg",
    credit: "Bilal Javed Awan",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    changes: "Resized and converted to WebP",
  },
  ...(["skardu", "shangrila", "kachura", "deosai"] as const).map(
    (id): TripImage => ({
      id,
      label: id[0].toUpperCase() + id.slice(1),
      local: placePhotos[id],
      kinds: ["destination"],
    }),
  ),
];

export const hotelPhotos = (id: string) =>
  tripImages.filter((photo) => photo.hotelIds?.includes(id));

export function hotelAreaPhoto(city?: string) {
  const place = city?.toLowerCase() ?? "";
  const image = place.includes("hunza")
    ? "altit-fort"
    : place.includes("gilgit")
      ? "gilgit-valley"
      : place.includes("khaplu")
        ? "khaplu-palace"
        : place.includes("deosai")
          ? "sheosar-lake"
          : place.includes("shigar")
            ? "shigar-fort"
            : "skardu";
  return tripImages.find((item) => item.id === image)!;
}
