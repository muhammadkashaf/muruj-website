import hotelPhotoIndex from "./hotel-photos.json";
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
  jaglot: "/images/jaglot-junction.webp",
  hunza: "/images/altit-fort.webp",
  shigar: "/images/shigar-fort.webp",
};

export function destinationPhoto(id?: DestinationId) {
  if (id === "hunza-skardu-besham") return placePhotos.hunza;
  return id ? placePhotos[id] : placePhotos.skardu;
}

// Only assign a photograph when it depicts the named stop.
export const itineraryStopPhotos: Record<string, string | undefined> = {
  ...placePhotos,
  altit: placePhotos.hunza,
  "khaplu-valley": placePhotos.khaplu,
  "shigar-valley": placePhotos.shigar,
  junction: placePhotos.jaglot,
  gilgit: "/images/gilgit-valley.webp",
};

export const tripImages: TripImage[] = [
  {
    id: "sis-jaglot-exterior",
    label: "S.I.S Hotel, Jaglot",
    local: "/images/sis-jaglot.webp",
    kinds: ["hotel"],
    hotelIds: ["sis-jaglot"],
    sourceUrl: "https://www.sishoteljaglot.com/",
    credit: "S.I.S Hotel",
  },
  {
    id: "sis-jaglot-family-room",
    label: "Deluxe Family Suite at S.I.S Hotel",
    local: "/images/sis-jaglot-family.webp",
    kinds: ["hotel"],
    hotelIds: ["sis-jaglot"],
    sourceUrl: "https://www.sishoteljaglot.com/rooms",
    credit: "S.I.S Hotel",
  },
  {
    id: "qayam-hunza-deluxe-room",
    label: "Deluxe room at Qayam Hunza",
    local: "/images/hotels/qayam-hunza-deluxe.webp",
    kinds: ["hotel"],
    hotelIds: ["hotel-cmna04ccy00086w5a1ileo7dj"],
    sourceUrl: "https://qayamhospitality.com/qayam-hunza/",
    credit: "Qayam Hospitality",
  },
  {
    id: "qayam-hunza-property",
    label: "Qayam Hunza, Karimabad",
    local: "/images/qayam-hunza.webp",
    kinds: ["hotel"],
    hotelIds: [
      "hotel-cmna04ccy00086w5a1ileo7dj",
      "hotel-cmwkcon9h002o755a77vqpuq2",
    ],
    sourceUrl: "https://qayamhospitality.com/qayam-hunza/",
    credit: "Qayam Hospitality",
  },
  {
    id: "fortunorth-shigar-property",
    label: "FortuNorth, Shigar Valley",
    local: "/images/hotels/fortunorth-shigar.webp",
    kinds: ["hotel"],
    hotelIds: ["hotel-cmpv6qa5g000kje5avikhpxjr"],
    sourceUrl: "https://fortunorth.com/",
    credit: "FortuNorth",
  },
  {
    id: "qayam-hunza-standard-room",
    label: "Standard room at Qayam Hunza",
    local: "/images/qayam-hunza-standard.webp",
    kinds: ["hotel"],
    hotelIds: [
      "hotel-cmna04ccy00086w5a1ileo7dj",
      "hotel-cmwkcon9h002o755a77vqpuq2",
    ],
    sourceUrl: "https://qayamhospitality.com/qayam-hunza/",
    credit: "Qayam Hospitality",
  },
  {
    id: "jaglot-junction",
    label: "Jaglot Junction",
    local: placePhotos.jaglot,
    kinds: ["destination"],
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Jaglot_Junction.jpg",
    credit: "Rohaan Ali Bhatti",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "Resized and converted to WebP",
  },
  {
    id: "green-one-exterior",
    label: "Green One Hotel, Lower Kachura",
    local: "/images/green-one-exterior.webp",
    kinds: ["hotel"],
    hotelIds: ["green-one"],
    sourceUrl: "https://www.greenonehotel.com/#gallery",
    credit: "Green One Hotel",
  },
  {
    id: "green-one-family",
    label: "Green One Hotel deluxe family room",
    local: "/images/green-one-family-room.webp",
    kinds: ["hotel"],
    hotelIds: ["green-one"],
    sourceUrl: "https://www.greenonehotel.com/",
    credit: "Green One Hotel",
  },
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
    kinds: ["destination"],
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

const indexedPhotos: Readonly<
  Record<
    string,
    { file: string; label: string; sourceUrl?: string; credit?: string }[]
  >
> = hotelPhotoIndex;

export function hotelPhotos(id: string): TripImage[] {
  const credited = tripImages.filter((photo) => photo.hotelIds?.includes(id));
  const catalog = (indexedPhotos[id] ?? []).map(
    ({ file, label, sourceUrl, credit }): TripImage => ({
      id: file,
      local: file,
      label,
      sourceUrl,
      credit,
      kinds: ["hotel"],
    }),
  );
  return [...credited, ...catalog];
}
