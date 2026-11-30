"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BedDouble, CalendarDays, MapPin, Users } from "lucide-react";
import { hotelPhotos } from "@/config/trip-images";
import { tripApi, type HotelStayQuote } from "@/lib/trip-designer/api";
import { addNights } from "@/lib/trip-designer/flow";
import {
  displayDate,
  localToday,
  nightsBetween,
} from "@/lib/trip-designer/schema";
import { whatsappUrl } from "@/lib/trip-designer/whatsapp";
import { Counter, Photo, pkr } from "./Primitives";
import { useMessages } from "./Messages";

function initialCheckIn(value?: string) {
  const today = localToday();
  return value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    addNights(value, 0) === value &&
    value >= today
    ? value
    : today;
}

export default function HotelDetailPage({
  hotelId,
  initialDate,
}: {
  hotelId: string;
  initialDate?: string;
}) {
  const { m } = useMessages();
  const c = m.catalog;
  const stay = m.hotelStay;
  const [date, setDate] = useState(() => initialCheckIn(initialDate));
  const [endDate, setEndDate] = useState(() =>
    addNights(initialCheckIn(initialDate), 1),
  );
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomId, setRoomId] = useState("");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [response, setResponse] = useState<{
    key: string;
    value: HotelStayQuote;
  } | null>(null);
  const [failure, setFailure] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [attempt, retry] = useState(0);
  const guests = adults + children;
  const key = new URLSearchParams({
    hotelId,
    date,
    endDate,
    rooms: String(rooms),
    guests: String(guests),
  }).toString();
  const nights = nightsBetween(date, endDate);
  const validStay = Boolean(
    date && endDate && date >= localToday() && nights >= 1 && nights <= 30,
  );

  useEffect(() => {
    if (!validStay) return;
    const controller = new AbortController();
    tripApi<HotelStayQuote>("hotels?" + key, { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) setResponse({ key, value });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setFailure({ key, message: error.message ?? c.failed });
      });
    return () => controller.abort();
  }, [key, attempt, validStay, c.failed]);

  const hotel = response?.value.hotel;
  const current = response?.key === key ? response.value : null;
  const error = failure?.key === key ? failure.message : undefined;
  const loading = validStay && !current && !error;
  const back = (
    <Link className="td-text-button" href="/trip-designer/hotels">
      {stay.back}
    </Link>
  );
  if (!hotel)
    return (
      <main className="td-wrap td-stay-page">
        {back}
        {error ? (
          <div className="td-stay-card">
            <h1>{stay.title}</h1>
            <p role="alert">{error}</p>
            <button
              type="button"
              className="td-secondary"
              onClick={() => {
                setFailure(null);
                retry((n) => n + 1);
              }}
            >
              {c.retry}
            </button>
          </div>
        ) : (
          <div className="td-skeleton" role="status" aria-label={c.loading} />
        )}
      </main>
    );

  const match = (id: string) => current?.roomQuotes[id];
  const selectedRoom =
    hotel.rooms.find((room) => room.id === roomId) ??
    hotel.rooms.find(
      (room) =>
        match(room.id)?.totalPkr != null || match(room.id)?.guidePkr != null,
    ) ??
    hotel.rooms.find((room) => match(room.id)?.capacity !== "exceeds") ??
    hotel.rooms[0];
  const selectedQuote = selectedRoom ? match(selectedRoom.id) : undefined;
  const total = selectedQuote?.totalPkr ?? null;
  const guidance = selectedQuote?.guidePkr ?? null;
  const capacityExceeded = selectedQuote?.capacity === "exceeds";
  const photos = hotelPhotos(hotel.id);
  const property = photos[photoIndex];
  const category =
    (c.categories as Record<string, string>)[hotel.category] ?? hotel.category;
  const stayText = [
    c.requestText + " " + hotel.name + " (" + hotel.city + ")",
    stay.checkIn + ": " + displayDate(date),
    stay.checkOut + ": " + displayDate(endDate),
    rooms +
      " " +
      m.rooms +
      ", " +
      adults +
      " " +
      m.adults +
      ", " +
      children +
      " " +
      m.children,
    selectedRoom ? c.rooms + ": " + selectedRoom.name : "",
    total == null ? "" : stay.total + ": " + pkr(total),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <main className="td-wrap td-stay-page">
      {back}
      <header className="td-stay-heading">
        <p className="td-stay-location">
          <MapPin size={18} aria-hidden />
          {hotel.city}
        </p>
        <h1>{hotel.name}</h1>
        <span className="td-category-badge">{category}</span>
      </header>
      <div className="td-stay-grid">
        <div className="td-stay-content">
          <figure className="td-stay-figure">
            <Photo
              src={property?.local}
              alt={property?.label ?? hotel.name}
              priority
              sizes="(max-width: 850px) 100vw, (max-width: 1300px) 60vw, 800px"
            />
            {photos.length > 1 && (
              <div className="td-photo-thumbnails" aria-label={c.photos}>
                {photos.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={c.photo + " " + (index + 1)}
                    aria-pressed={index === photoIndex}
                    onClick={() => setPhotoIndex(index)}
                  >
                    <Photo src={item.local} alt="" sizes="90px" />
                  </button>
                ))}
              </div>
            )}
            <figcaption className="td-small">
              {property?.label ?? m.photoPending}
              {property?.sourceUrl && (
                <>
                  {" "}
                  ·{" "}
                  <a href={property.sourceUrl} target="_blank" rel="noreferrer">
                    {property.credit}
                  </a>
                  {property.licenseUrl && (
                    <>
                      {" "}
                      · <a href={property.licenseUrl}>
                        {property.license}
                      </a> · {property.changes}
                    </>
                  )}
                </>
              )}
            </figcaption>
          </figure>
          <section className="td-stay-card">
            <h2>{stay.property}</h2>
            <dl className="td-stay-facts">
              <div>
                <dt>
                  <MapPin size={17} aria-hidden />
                  {c.city}
                </dt>
                <dd>{hotel.city}</dd>
              </div>
              <div>
                <dt>
                  <BedDouble size={17} aria-hidden />
                  {c.category}
                </dt>
                <dd>{category}</dd>
              </div>
              {hotel.address && (
                <div>
                  <dt>{stay.address}</dt>
                  <dd>{hotel.address}</dd>
                </div>
              )}
            </dl>
            {hotel.sourceUrl && (
              <a
                className="td-text-button"
                href={hotel.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {c.source}
              </a>
            )}
          </section>
          <section className="td-stay-card">
            <h2>{stay.roomTypes}</h2>
            {hotel.rooms.length ? (
              <ul className="td-stay-room-list">
                {hotel.rooms.map((room) => (
                  <li key={room.id}>
                    <span>
                      <strong>{room.name}</strong>
                      {room.maxOccupancy != null && (
                        <small>
                          {m.maxOccupancy}: {room.maxOccupancy}
                        </small>
                      )}
                    </span>
                    <span className="td-small">
                      {room.nightlyPkr != null
                        ? pkr(room.nightlyPkr) + " / " + c.perNight
                        : room.publishedPricePkr != null
                          ? c.supplierGuide + " " + pkr(room.publishedPricePkr)
                          : c.rateOnRequest}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="td-small">{stay.roomPending}</p>
            )}
          </section>
        </div>

        <section
          className="td-stay-card td-stay-booking"
          aria-labelledby="stay-booking-title"
        >
          <h2 id="stay-booking-title">{stay.title}</h2>
          <div className="td-stay-dates">
            <label className="td-field">
              {stay.checkIn}
              <input
                type="date"
                value={date}
                min={localToday()}
                onChange={(event) => {
                  const next = event.target.value;
                  if (!next) return;
                  setDate(next);
                  if (
                    nightsBetween(next, endDate) < 1 ||
                    nightsBetween(next, endDate) > 30
                  )
                    setEndDate(addNights(next, 1));
                }}
              />
            </label>
            <label className="td-field">
              {stay.checkOut}
              <input
                type="date"
                value={endDate}
                min={addNights(date, 1)}
                max={addNights(date, 30)}
                onChange={(event) => {
                  if (event.target.value) setEndDate(event.target.value);
                }}
              />
            </label>
          </div>
          <p className="td-stay-duration td-small">
            <CalendarDays size={17} aria-hidden />
            {validStay
              ? nights + " " + (nights === 1 ? stay.night : m.nights)
              : stay.dateError}
          </p>
          <div className="td-stay-counters" aria-label={stay.guests}>
            <Counter
              label={m.rooms}
              min={1}
              value={rooms}
              onChange={setRooms}
            />
            <Counter
              label={m.adults}
              min={1}
              value={adults}
              onChange={setAdults}
            />
            <Counter
              label={m.children}
              max={20}
              value={children}
              onChange={setChildren}
            />
          </div>
          {hotel.rooms.length > 0 && (
            <fieldset className="td-stay-room-picker">
              <legend>{stay.roomType}</legend>
              {hotel.rooms.map((room) => (
                <label key={room.id}>
                  <input
                    type="radio"
                    name="room-type"
                    checked={room.id === selectedRoom?.id}
                    onChange={() => setRoomId(room.id)}
                  />
                  <span>
                    {room.name}
                    {match(room.id)?.capacity === "exceeds" && (
                      <small>{stay.capacity}</small>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="td-stay-total" aria-live="polite">
            <span>
              {guidance !== null && total === null
                ? stay.guideTotal
                : stay.total}
            </span>
            <strong>
              {loading
                ? stay.checking
                : total === null && guidance === null
                  ? c.rateOnRequest
                  : pkr(total ?? guidance!)}
            </strong>
          </div>
          {guidance !== null && total === null && (
            <p className="td-small">{stay.guideNote}</p>
          )}
          {error && (
            <p className="td-field-error" role="alert">
              {error}{" "}
              <button
                type="button"
                className="td-text-button"
                onClick={() => {
                  setFailure(null);
                  retry((n) => n + 1);
                }}
              >
                {c.retry}
              </button>
            </p>
          )}
          {capacityExceeded && (
            <p className="td-field-error" role="status">
              {stay.capacityHint}
            </p>
          )}
          <p className="td-small">
            <Users size={16} aria-hidden /> {guests} {stay.travelers} ·{" "}
            {stay.availability}
          </p>
          {validStay && current && !capacityExceeded ? (
            <a
              className="td-primary td-full"
              href={whatsappUrl(stayText)}
              target="_blank"
              rel="noreferrer"
            >
              {stay.contact}
            </a>
          ) : (
            <button type="button" className="td-primary td-full" disabled>
              {stay.contact}
            </button>
          )}
          {hotel.canPlanStay &&
            selectedRoom &&
            validStay &&
            current &&
            !capacityExceeded && (
              <Link
                className="td-secondary td-full"
                href={
                  "/trip-designer?" +
                  new URLSearchParams({
                    package: "weekend-escape",
                    hotel: hotel.id,
                    room: selectedRoom.id,
                    startDate: date,
                  })
                }
              >
                {c.planStay}
              </Link>
            )}
        </section>
      </div>
    </main>
  );
}
