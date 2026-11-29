"use client";
import Link from "next/link";
import { hotelAreaPhoto, hotelPhotos, placePhotos } from "@/config/trip-images";
import { HotelPhoto } from "./HotelPhoto";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ChevronDown, MapPin, Search } from "lucide-react";
import { tripApi, type DirectoryHotel } from "@/lib/trip-designer/api";
import { displayDate, localToday } from "@/lib/trip-designer/schema";
import { whatsappUrl } from "@/lib/trip-designer/whatsapp";
import { Photo, Sheet, pkr } from "./Primitives";
import { useMessages } from "./Messages";
const Calendar = dynamic(() => import("./DatePicker"), {
  loading: () => <div className="td-skeleton" />,
});
function categoryName(category: string, labels: Record<string, string>) {
  return labels[category] ?? category;
}
export function HotelDetails({
  hotel,
  date,
  onClose,
}: {
  hotel: DirectoryHotel;
  date: string;
  onClose: () => void;
}) {
  const { m } = useMessages();
  const c = m.catalog;
  const [photo, setPhoto] = useState(0);
  const photos = hotelPhotos(hotel.id);
  const property = photos[photo];
  const credit = property ?? hotelAreaPhoto(hotel.city);
  const rooms = hotel.rooms;
  const [roomId, setRoomId] = useState(
    () =>
      rooms.find((room) => room.nightlyPkr !== null)?.id ?? rooms[0]?.id ?? "",
  );
  const selected = rooms.find((room) => room.id === roomId)?.nightlyPkr ?? null;
  const message = `${c.requestText} ${hotel.name}\n${hotel.city}\n${c.stayDate}: ${displayDate(date)}\n${c.referenceRate}: ${selected === null ? c.rateOnRequest : pkr(selected)}\n${m.finalPrice}`;
  return (
    <Sheet title={hotel.name} onClose={onClose}>
      <div className="td-hotel-detail">
        <Photo
          src={credit.local}
          alt={property ? hotel.name : credit.label}
          caption={property ? undefined : c.destinationPhoto}
          sizes="(max-width: 700px) 95vw, 600px"
        />
        {photos.length > 1 && (
          <div className="td-photo-thumbnails">
            {photos.map(({ local: src }, i) => (
              <button
                type="button"
                key={src}
                aria-label={`${hotel.name} ${c.photo} ${i + 1}`}
                aria-pressed={photo === i}
                onClick={() => setPhoto(i)}
              >
                <Photo src={src} alt="" sizes="90px" />
              </button>
            ))}
          </div>
        )}
        {credit?.sourceUrl && (
          <p className="td-small">
            <a href={credit.sourceUrl}>{credit.credit}</a>
            {" · "}
            <a href={credit.licenseUrl}>{credit.license}</a>
            {" · "}
            {credit.changes}
          </p>
        )}
        {!photos.length && <p className="td-small">{c.imageMissing}</p>}
        <div className="td-hotel-detail-meta">
          <span>
            <MapPin size={16} />
            {hotel.city}
          </span>
          <span className="td-category-badge">
            {categoryName(hotel.category, c.categories)}
          </span>
        </div>
        {hotel.address && <p className="td-small">{hotel.address}</p>}
        <h3>{c.rooms}</h3>
        <p className="td-small">
          {c.referenceRate} · {displayDate(date)} · {c.perNight}
        </p>
        <div className="td-reference-rooms">
          {rooms.map((room) => {
            const value = room.nightlyPkr;
            return (
              <button
                type="button"
                key={room.id}
                aria-pressed={roomId === room.id}
                onClick={() => setRoomId(room.id)}
              >
                <span>
                  {room.name}
                  {room.maxOccupancy !== null && (
                    <small>
                      {m.maxOccupancy}: {room.maxOccupancy}
                    </small>
                  )}
                  {room.publishedPricePkr !== null && (
                    <small>
                      {c.supplierGuide} {pkr(room.publishedPricePkr)} / night
                    </small>
                  )}
                </span>
                <strong>{value === null ? c.rateOnRequest : pkr(value)}</strong>
                {roomId === room.id && <Check size={17} />}
              </button>
            );
          })}
        </div>
        <p className="td-small">{c.occupancyPending}</p>
        <p className="td-source-note">
          {hotel.checkedOn && (
            <>
              {c.sourceChecked} {displayDate(hotel.checkedOn)}.{" "}
            </>
          )}
          {m.finalPrice}{" "}
          {hotel.sourceUrl && (
            <a href={hotel.sourceUrl} target="_blank" rel="noopener noreferrer">
              {c.source}
            </a>
          )}
        </p>
        {hotel.canPlanStay && roomId ? (
          <Link
            className="td-primary td-full"
            href={`/trip-designer?package=weekend-escape&hotel=${encodeURIComponent(hotel.id)}&room=${encodeURIComponent(roomId)}&startDate=${date}`}
          >
            {c.planStay}
          </Link>
        ) : (
          <a
            href={whatsappUrl(message)}
            target="_blank"
            rel="noopener noreferrer"
            className="td-primary td-full"
          >
            {c.askStay}
          </a>
        )}
      </div>
    </Sheet>
  );
}
export default function HotelCollection() {
  const { m } = useMessages();
  const c = m.catalog;
  const [data, setData] = useState<{ hotels: DirectoryHotel[] } | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("name");
  const [date, setDate] = useState(localToday);
  const [calendar, setCalendar] = useState(false);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<DirectoryHotel | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    setData(null);
    tripApi<{ hotels: DirectoryHotel[] }>(
      "hotels?" + new URLSearchParams({ date }),
      { signal: controller.signal },
    )
      .then((value) => {
        if (!controller.signal.aborted) setData(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => {
      controller.abort();
    };
  }, [date, retry]);
  const cities = useMemo(
    () => [...new Set(data?.hotels.map((h) => h.city) ?? [])].sort(),
    [data],
  );
  const matches = useMemo(
    () =>
      (data?.hotels ?? [])
        .filter(
          (h) =>
            (!city || h.city === city) &&
            (!category || h.category === category) &&
            `${h.name} ${h.city}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        .map((h) => ({
          hotel: h,
          rate: h.rooms.reduce<number | null>(
            (min, room) =>
              room.nightlyPkr === null
                ? min
                : Math.min(min ?? Infinity, room.nightlyPkr),
            null,
          ),
        }))
        .sort((a, b) =>
          sort === "low"
            ? (a.rate ?? Infinity) - (b.rate ?? Infinity)
            : sort === "high"
              ? (b.rate ?? -1) - (a.rate ?? -1)
              : a.hotel.name.localeCompare(b.hotel.name),
        ),
    [data, date, city, category, query, sort],
  );
  function change(action: () => void) {
    action();
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil(matches.length / 12));
  return (
    <main className="td-wrap td-hotel-collection">
      <header className="td-hotel-directory-cover">
        <Photo
          src={placePhotos.shangrila}
          alt=""
          place
          priority
          sizes="(max-width: 700px) 100vw, 1300px"
        />
        <div className="td-hotel-directory-heading">
          <div>
            <span className="td-eyebrow">{c.eyebrow}</span>
            <h1>{c.title}</h1>
            <p>{c.intro}</p>
          </div>
          <Link className="td-secondary" href="/trip-designer/gallery">
            {c.browsePhotos}
          </Link>
        </div>
      </header>
      <div className="td-collection-toolbar">
        <label className="td-field td-hotel-search">
          <span>{c.search}</span>
          <div>
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => change(() => setQuery(e.target.value))}
              type="search"
            />
          </div>
        </label>
        <label className="td-field">
          {c.city}
          <div className="td-select-wrap">
            <select
              value={city}
              onChange={(e) => change(() => setCity(e.target.value))}
            >
              <option value="">{c.allCities}</option>
              {cities.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <ChevronDown size={18} />
          </div>
        </label>
        <label className="td-field">
          {c.category}
          <div className="td-select-wrap">
            <select
              value={category}
              onChange={(e) => change(() => setCategory(e.target.value))}
            >
              <option value="">{c.allCategories}</option>
              {Object.entries(c.categories).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={18} />
          </div>
        </label>
        <div className="td-field">
          <span>{c.date}</span>
          <button
            className="td-secondary"
            type="button"
            onClick={() => setCalendar(true)}
          >
            <CalendarDays size={18} />
            {date ? displayDate(date) : m.dateFormat}
          </button>
        </div>
      </div>
      <div className="td-collection-results">
        <p role="status">
          {matches.length} {c.results}
          {city ? ` · ${city}` : ""}
        </p>
        <label className="td-field">
          {c.sort}
          <div className="td-select-wrap">
            <select
              value={sort}
              onChange={(e) => change(() => setSort(e.target.value))}
            >
              <option value="name">{c.sortName}</option>
              <option value="low">{c.sortLow}</option>
              <option value="high">{c.sortHigh}</option>
            </select>
            <ChevronDown size={18} />
          </div>
        </label>
      </div>
      {error ? (
        <div className="td-error" role="alert">
          <p>{c.failed}</p>
          <button
            className="td-secondary"
            onClick={() => setRetry((n) => n + 1)}
          >
            {c.retry}
          </button>
        </div>
      ) : !data ? (
        <div className="td-hotel-grid" aria-busy="true" aria-label={c.loading}>
          {[0, 1, 2].map((i) => (
            <div className="td-skeleton" key={i} />
          ))}
        </div>
      ) : !matches.length ? (
        <div className="td-collection-empty">
          <h2>{c.noResults}</h2>
          <button
            className="td-secondary"
            onClick={() =>
              change(() => {
                setCity("");
                setCategory("");
                setQuery("");
              })
            }
          >
            {c.clear}
          </button>
        </div>
      ) : (
        <div className="td-hotel-grid">
          {matches.slice((page - 1) * 12, page * 12).map(({ hotel, rate }) => (
            <article className="td-hotel-catalog-card" key={hotel.id}>
              <button
                className="td-catalog-photo"
                type="button"
                aria-label={`${c.view}: ${hotel.name}`}
                onClick={() => setDetail(hotel)}
              >
                <HotelPhoto id={hotel.id} name={hotel.name} city={hotel.city} />
                <span className="td-category-badge">
                  {categoryName(hotel.category, c.categories)}
                </span>
              </button>
              <div className="td-hotel-card-body">
                <p className="td-card-city">
                  <MapPin size={15} />
                  {hotel.city}
                </p>
                <h2>{hotel.name}</h2>
                <div className="td-card-rate">
                  <small>{c.referenceRate}</small>
                  <strong>{rate === null ? c.rateOnRequest : pkr(rate)}</strong>
                  <span>{rate === null ? c.dateUnknown : c.perNight}</span>
                </div>
                <button
                  className="td-primary td-full"
                  type="button"
                  onClick={() => setDetail(hotel)}
                >
                  {c.view}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {data && matches.length > 12 && (
        <nav className="td-pagination" aria-label={c.page}>
          <button
            className="td-secondary"
            disabled={page <= 1}
            onClick={() => setPage((n) => n - 1)}
          >
            {c.previous}
          </button>
          <span aria-live="polite">
            {c.page} {page} {m.of} {pages}
          </span>
          <button
            className="td-secondary"
            disabled={page >= pages}
            onClick={() => setPage((n) => n + 1)}
          >
            {c.next}
          </button>
        </nav>
      )}
      {detail && (
        <HotelDetails
          key={detail.id}
          hotel={detail}
          date={date}
          onClose={() => setDetail(null)}
        />
      )}
      {calendar && (
        <Sheet title={c.date} onClose={() => setCalendar(false)}>
          <Calendar
            single
            start={date}
            end=""
            onChange={(start) => {
              change(() => setDate(start));
              setCalendar(false);
            }}
          />
        </Sheet>
      )}
    </main>
  );
}
