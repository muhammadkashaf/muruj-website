"use client";
import { CalendarDays, MapPin, Users, BedDouble } from "lucide-react";
import {
  displayDate,
  nightsBetween,
  type DraftTrip,
} from "@/lib/trip-designer/schema";
import { useMessages } from "./Messages";
import { Photo } from "./Primitives";
export function TripSummary({
  trip,
  photo,
}: {
  trip: DraftTrip;
  photo?: string | null;
}) {
  const { m } = useMessages();
  const nights = nightsBetween(trip.dates.start, trip.dates.end);
  const destination = trip.destinationId;
  return (
    <aside className="td-summary">
      <Photo
        src={photo}
        alt={destination ? m.flow.destinations[destination].title : m.notSet}
        priority
      />
      <div className="td-summary-body">
        <span className="td-eyebrow">{m.soFar}</span>
        <h2>
          {trip.destinationId
            ? m.flow.destinations[trip.destinationId].title
            : m.soFar}
        </h2>
        <p>{m.summaryIntro}</p>
        <dl>
          <div>
            <dt>
              <MapPin size={17} />
              {m.city}
            </dt>
            <dd>{trip.departureCity || m.notSet}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays size={17} />
              {m.dateRange}
            </dt>
            <dd>
              {trip.dates.start
                ? trip.dates.end
                  ? `${displayDate(trip.dates.start)} – ${displayDate(trip.dates.end)}`
                  : displayDate(trip.dates.start)
                : m.notSet}
              {nights > 0 && (
                <small>
                  {nights} {m.nights}
                </small>
              )}
            </dd>
          </div>
          <div>
            <dt>
              <MapPin size={17} />
              {m.flow.destination}
            </dt>
            <dd>
              {trip.destinationId
                ? m.flow.destinations[trip.destinationId].title
                : m.notSet}
            </dd>
          </div>
          <div>
            <dt>
              <Users size={17} />
              {m.groupType}
            </dt>
            <dd>
              {trip.group.adults || m.notSet}{" "}
              {trip.group.adults === 1 ? m.adultOne : m.adults.toLowerCase()}
              {trip.group.children.length > 0 &&
                `, ${trip.group.children.length} ${trip.group.children.length === 1 ? m.flow.childOne : m.children.toLowerCase()}`}
            </dd>
          </div>
          <div>
            <dt>
              <BedDouble size={17} />
              {m.hotelLevel}
            </dt>
            <dd>
              {trip.hotelLevel ? m.levels[trip.hotelLevel].title : m.notSet} ·{" "}
              {trip.rooms || m.notSet}{" "}
              {trip.rooms === 1 ? m.roomOne : m.rooms.toLowerCase()}
            </dd>
          </div>
        </dl>
        <div className="td-summary-note">{m.planNote}</div>
      </div>
    </aside>
  );
}
