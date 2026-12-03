"use client";
import { useEffect, useState } from "react";
import { type Quote, tripApi } from "@/lib/trip-designer/api";
import { displayDate, type Trip } from "@/lib/trip-designer/schema";
import { pkr } from "./Primitives";
import { useMessages } from "./Messages";

type Shared = {
  plan: Quote["plan"];
  pricing: Quote["estimate"];
  dates: Trip["dates"];
  status: string;
  expiresAt: number;
};
export default function SharedTrip() {
  const { m } = useMessages();
  const [token, setToken] = useState("");
  const [proof, setProof] = useState("");
  const [trip, setTrip] = useState<Shared | null>(null);
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [changes, setChanges] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = window.location.hash.slice(1);
    if (/^[A-Za-z0-9_-]{43}$/.test(value)) setToken(value);
    else setError("This link is incomplete or unavailable.");
  }, []);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetch("/api/trips/shares/" + token, {
      headers: { "X-Share-Proof": proof },
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 401 && result.locked) setLocked(true);
        else if (!response.ok) setError(result.message);
        else {
          setLocked(false);
          setTrip(result);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("The trip could not be loaded.");
      });
    return () => controller.abort();
  }, [token, proof]);
  async function unlock(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const value = await tripApi<{ proof: string }>(
        "shares/" + token + "/unlock",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        },
      );
      setPassword("");
      setProof(value.proof);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function respond(response: "accept" | "changes") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const value = await tripApi<{ status: string }>(
        "shares/" + token + "/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Share-Proof": proof,
          },
          body: JSON.stringify({
            response,
            message: response === "changes" ? changes : "",
          }),
        },
      );
      setTrip((trip) => trip && { ...trip, status: value.status });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="td-wrap td-workspace">
      <h1>{trip ? m.packages[trip.plan.template.id] : "Your private trip"}</h1>
      {error && (
        <p role="alert" className="td-error">
          {error}
        </p>
      )}
      {locked && (
        <form onSubmit={unlock} className="td-work-card">
          <label className="td-field">
            Share password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="td-primary" disabled={busy}>
            Unlock trip
          </button>
        </form>
      )}
      {!trip && !locked && !error && (
        <div className="td-skeleton" aria-label="Loading trip" />
      )}
      {trip && (
        <>
          <p>
            {displayDate(trip.dates.start)} to {displayDate(trip.dates.end)} ·{" "}
            {trip.plan.nights} nights
          </p>
          <div className="td-work-card">
            <h2>Approved price</h2>
            <strong>
              {trip.pricing.totalPkr === null
                ? "On request"
                : pkr(trip.pricing.totalPkr)}
            </strong>
            <p>
              {trip.pricing.perPersonPkr === null
                ? "On request"
                : pkr(trip.pricing.perPersonPkr)}{" "}
              per person
            </p>
            <p>
              Link expires{" "}
              {new Date(trip.expiresAt * 1000).toLocaleDateString("en-PK", {
                timeZone: "Asia/Karachi",
              })}
              .
            </p>
          </div>
          <ol className="td-work-list">
            {trip.plan.days.map((day, index) => (
              <li key={index} className="td-work-card">
                <h2>
                  Day {index + 1} · {day.routeTitle || m.dayTitles[day.title]}
                </h2>
                {day.activities?.length ? (
                  <ul className="td-day-activities">
                    {day.activities.map((activity, activityIndex) => (
                      <li key={activityIndex}>{activity}</li>
                    ))}
                  </ul>
                ) : null}
                <p>
                  {day.stops?.length
                    ? day.stops.map((stop) => stop.name).join(" · ")
                    : day.places.map((place) => m.places[place]).join(" · ")}
                </p>
                {day.note && <p>{day.note}</p>}
                {day.stay && (
                  <p>
                    {day.stay.hotel} · {day.stay.room}
                  </p>
                )}
              </li>
            ))}
          </ol>
          {trip.status === "SHARED" ? (
            <div className="td-work-card">
              <button
                className="td-primary"
                type="button"
                disabled={busy}
                onClick={() => respond("accept")}
              >
                Accept itinerary
              </button>
              <label className="td-field">
                Changes you would like
                <textarea
                  value={changes}
                  maxLength={2000}
                  onChange={(event) => setChanges(event.target.value)}
                />
              </label>
              <button
                className="td-secondary"
                type="button"
                disabled={busy || !changes.trim()}
                onClick={() => respond("changes")}
              >
                Request changes
              </button>
            </div>
          ) : (
            <p role="status">
              {trip.status === "ACCEPTED"
                ? "Your acceptance has been recorded."
                : "Your changes have been sent to the Muruj team."}
            </p>
          )}
        </>
      )}
    </main>
  );
}
