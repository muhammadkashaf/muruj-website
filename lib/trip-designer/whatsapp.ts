import { tripSite } from "@/config/site";
export function whatsappUrl(message: string) {
  return `https://wa.me/${tripSite.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
