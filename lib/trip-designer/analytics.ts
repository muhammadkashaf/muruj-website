type Event =
  | "trip_designer_start"
  | "step_view"
  | "step_complete"
  | "plan_built"
  | "hotel_changed"
  | "addon_toggled"
  | "plan_shared"
  | "request_submitted"
  | "submit_error"
  | "whatsapp_click"
  | "resume_used";
export function track(
  event: Event,
  params: Record<string, string | number | boolean> = {},
) {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  };
  try {
    w.gtag?.("event", event, params);
    w.fbq?.("trackCustom", event, params);
  } catch {
    /* Analytics must not interrupt planning. Never send contact details. */
  }
}
