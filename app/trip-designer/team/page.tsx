import type { Metadata } from "next";
import TeamWorkspace from "@/components/trip-designer/TeamWorkspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Trip Designer team | Muruj",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TeamPage() {
  return (
    <TeamWorkspace
      authBase={process.env.TRIP_TEAM_AUTH_BASE ?? ""}
      clientId={process.env.TRIP_TEAM_CLIENT_ID ?? ""}
      callbackUrl={process.env.TRIP_TEAM_CALLBACK_URL ?? ""}
      local={
        process.env.NODE_ENV === "development" &&
        !process.env.TRIP_TEAM_AUTH_BASE
      }
    />
  );
}
