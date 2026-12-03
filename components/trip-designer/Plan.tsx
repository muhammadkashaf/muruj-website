"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { destinationPhoto, itineraryStopPhotos } from "@/config/trip-images";
import type { RoomType } from "@/config/catalog";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  MapPin,
  Printer,
  Send,
  BedDouble,
  RefreshCw,
} from "lucide-react";
import { getQuote, type Quote } from "@/lib/trip-designer/api";
import { displayDate, type Trip } from "@/lib/trip-designer/schema";
import { decodeTrip, encodeTrip, planPath } from "@/lib/trip-designer/state";
import { track } from "@/lib/trip-designer/analytics";
import { whatsappUrl } from "@/lib/trip-designer/whatsapp";
import { useMessages } from "./Messages";
import { Photo, Sheet, pkr } from "./Primitives";
import { HotelPhoto } from "./HotelPhoto";
import { SelectField } from "./SelectField";
import { RequestSheet } from "./RequestSheet";
import { PackageInclusions, TripBookingDetails } from "./TripBookingDetails";
import { addNights, suggestedRooms } from "@/lib/trip-designer/flow";
import { Counter } from "./Primitives";
export default function Plan() {
  const params = useSearchParams();
  const { m } = useMessages();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [ready, setReady] = useState(false);
  const [openDays, setOpenDays] = useState<number[]>([1]);
  const [selection, setSelection] = useState<{
    day: number;
    type: "hotel" | "room";
  } | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setTrip(decodeTrip(params.get("trip")));
    setReady(true);
    setOrigin(window.location.origin);
  }, [params]);
  const [response, setResponse] = useState<{ trip: Trip; quote: Quote } | null>(
    null,
  );
  const [quoteError, setQuoteError] = useState<{
    trip: Trip;
    message: string;
  } | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!trip) return;
    const controller = new AbortController();
    getQuote(trip, controller.signal)
      .then((quote) => {
        if (!controller.signal.aborted) setResponse({ trip, quote });
      })
      .catch((failure) => {
        if (!controller.signal.aborted)
          setQuoteError({ trip, message: failure.message });
      });
    return () => controller.abort();
  }, [trip, retry]);
  const result = response?.trip === trip ? response?.quote : undefined;
  function update(next: Trip) {
    setTrip(next);
    const url = new URL(window.location.href);
    url.searchParams.set("trip", JSON.stringify(next));
    window.history.replaceState(null, "", url);
  }
  if (!ready || (trip && !result && quoteError?.trip !== trip))
    return (
      <main className="td-wrap td-loading">
        <div className="td-skeleton" />
      </main>
    );
  if (!trip || !result)
    return (
      <main className="td-wrap td-invalid">
        <h1>{m.name}</h1>
        <p role="alert" className="td-error">
          {quoteError?.message ?? m.errors.invalid}
        </p>
        {trip && (
          <button
            className="td-secondary"
            onClick={() => {
              setQuoteError(null);
              setRetry((n) => n + 1);
            }}
          >
            {m.catalog.retry}
          </button>
        )}
        <Link className="td-primary" href="/trip-designer">
          {m.startFresh}
        </Link>
      </main>
    );
  const link = origin + planPath(trip);
  const {
    plan,
    estimate,
    destination,
    hotels,
    addOns,
    vehicles,
    nightRates,
    nightGuideRates,
    selectionNotes,
  } = result;
  const selectedVehicle = vehicles.find(
    (v) => v.id === result.selectedVehicleId,
  );
  const shareUrl = whatsappUrl(`${m.whatsappMessage.shared}\n${link}`);
  const selectedDay = selection
    ? plan.hotelSelections.find((s) => s.day === selection.day)
    : null;
  const selectedHotel = hotels.find((h) => h.id === selectedDay?.hotelId);
  const guestCount = trip.group.adults + trip.group.children.length;
  const fits = ({ maxOccupancy }: RoomType) =>
    maxOccupancy === null || maxOccupancy * trip.rooms >= guestCount;
  const roomPrice = (day: number, hotelId: string, roomId: string) => {
    const approved = nightRates[day]?.[hotelId]?.[roomId];
    if (approved != null) return `${pkr(approved)} · ${m.catalog.perNight}`;
    const guide = nightGuideRates?.[day]?.[hotelId]?.[roomId];
    return guide == null
      ? m.catalog.dateUnknown
      : `${m.catalog.supplierGuide} ${pkr(guide)} · ${m.catalog.perNight}`;
  };
  const selectionLocation = selection
    ? plan.days[selection.day - 1]?.overnight
    : undefined;
  const guideEstimate = result.guideEstimate;
  const displayedEstimate = guideEstimate ?? estimate;
  const travel = result.transportDetails;
  const packageSubtotal = result.packageSubtotalPkr;
  const accommodationOnly =
    displayedEstimate.totalPkr === null &&
    packageSubtotal == null &&
    displayedEstimate.accommodationPkr !== null;
  const priceLabel =
    packageSubtotal != null
      ? m.catalog.packageSubtotal
      : accommodationOnly
        ? m.catalog.subtotal
        : guideEstimate
          ? m.catalog.planningPrice
          : m.catalog.packageEstimate;
  const transportLabel =
    result.transportScope === "selected-origin" && travel?.roadDaysEachWay
      ? m.catalog.roadTransport
      : m.vehicle;
  const reservable = estimate.totalPkr !== null;
  const bookingLabel = reservable
    ? m.catalog.reserve
    : m.catalog.checkAvailability;
  const allOpen = openDays.length === plan.days.length;
  function toggleAddon(id: Trip["addOns"][number], selected: boolean) {
    if (!trip) return;
    update({
      ...trip,
      addOns: selected
        ? [...trip.addOns.filter((value) => value !== id), id]
        : trip.addOns.filter((value) => value !== id),
    });
    track("addon_toggled", { id, selected });
  }
  const changeSelection = (hotelId: string, roomTypeId: string) => {
    if (!selection) return;
    update({
      ...trip,
      hotelSelections: [
        ...plan.hotelSelections.filter((s) => s.day !== selection.day),
        { day: selection.day, hotelId, roomTypeId },
      ],
    });
    track("hotel_changed", { day: selection.day, hotelId });
    setSelection(null);
  };
  const priceText =
    packageSubtotal != null
      ? pkr(packageSubtotal)
      : accommodationOnly
        ? pkr(displayedEstimate.accommodationPkr!)
        : displayedEstimate.totalPkr === null
          ? m.catalog.estimateUnavailable
          : pkr(displayedEstimate.totalPkr);
  return (
    <main className="td-wrap td-plan">
      <div className="td-plan-cover">
        <Photo
          src={destinationPhoto(destination.id)}
          alt={m.flow.destinations[destination.id].title}
          sizes="(max-width: 800px) 100vw, 1200px"
          priority
        />
        <div className="td-plan-cover-content">
          <div className="td-plan-heading">
            <div>
              <span className="td-eyebrow">
                <Check size={15} />
                {m.draft}
              </span>
              <h1>
                {plan.days.length} {m.inSkardu}
              </h1>
              <p>{m.planIntro}</p>
            </div>
            <Link
              className="td-secondary"
              href={`/trip-designer?trip=${encodeTrip(trip)}`}
            >
              {m.editTrip}
            </Link>
          </div>
          <div className="td-plan-chips">
            <span>
              <MapPin size={15} />
              {trip.departureCity} · {m.flow.destinations[destination.id].title}
            </span>
            <span>
              <CalendarDays size={15} />
              {displayDate(trip.dates.start)} – {displayDate(trip.dates.end)}
              {trip.dates.flexible && ` · ${m.flexible}`}
            </span>
            <span>
              {plan.nights} {m.nights}
            </span>
            <span>{m.levels[trip.hotelLevel].title}</span>
            <span>
              {m.groupTypes[trip.groupType]} ·{" "}
              {trip.group.adults + trip.group.children.length}
            </span>
          </div>
        </div>
      </div>
      <div className="td-plan-party">
        <span>{m.flow.destinations[destination.id].title}</span>
        <span>
          {trip.group.adults} {m.adults.toLowerCase()} ·{" "}
          {trip.group.children.length}{" "}
          {trip.group.children.length === 1
            ? m.flow.childOne
            : m.children.toLowerCase()}
        </span>
        <span>
          {trip.rooms} {trip.rooms === 1 ? m.roomOne : m.rooms.toLowerCase()}
        </span>
        <Link
          className="td-text-button"
          href={`/trip-designer?trip=${encodeTrip(trip)}&step=5`}
        >
          {m.flow.editPreferences}
        </Link>
      </div>
      {/* */}
      {selectionNotes.length > 0 && (
        <p className="td-small" role="status">
          {m.catalog.selectionUpdated}
        </p>
      )}
      {plan.closest && (
        <div className="td-closest">
          <p>{m.closest}</p>
          <a
            href={whatsappUrl(`${m.tailor}\n${link}`)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp_click", { source: "tailor" })}
          >
            {m.tailor}
          </a>
        </div>
      )}
      <div className="td-plan-grid">
        <div>
          <div className="td-timeline-header">
            <h2>{m.itinerary}</h2>
            <button
              className="td-text-button"
              onClick={() =>
                setOpenDays(allOpen ? [] : plan.days.map((_, i) => i + 1))
              }
            >
              {allOpen ? m.collapseAll : m.expandAll}
            </button>
          </div>
          <nav className="td-day-nav" aria-label={m.itinerary}>
            {plan.days.map((_, i) => (
              <a
                href={`#day-${i + 1}`}
                key={i}
                onClick={() =>
                  setOpenDays((open) =>
                    open.includes(i + 1) ? open : [...open, i + 1],
                  )
                }
              >
                {m.day} {i + 1}
              </a>
            ))}
          </nav>
          <div className="td-timeline">
            {plan.days.map((day, i) => {
              const number = i + 1,
                open = openDays.includes(number);
              const sel = plan.hotelSelections.find((s) => s.day === number);
              const hotel = hotels.find((h) => h.id === sel?.hotelId);
              const room = hotel?.roomTypes.find(
                (r) => r.id === sel?.roomTypeId,
              );
              const hotelOptions = hotels.filter(
                (h) => h.location === day.overnight && h.roomTypes.length,
              );
              return (
                <article
                  key={i}
                  className={`td-day-card ${open ? "td-day-open" : ""}`}
                  id={`day-${number}`}
                >
                  <h3>
                    <button
                      className="td-day-toggle"
                      aria-expanded={open}
                      aria-controls={`day-content-${number}`}
                      onClick={() =>
                        setOpenDays((values) =>
                          values.includes(number)
                            ? values.filter((n) => n !== number)
                            : [...values, number],
                        )
                      }
                    >
                      <span className="td-day-number">
                        {String(number).padStart(2, "0")}
                      </span>
                      <span>
                        <small>
                          {m.day} {number}
                          {" · "}
                          {displayDate(addNights(trip.dates.start, i))}
                        </small>
                        {day.routeTitle || m.dayTitles[day.title]}
                      </span>
                      <ChevronDown size={18} />
                    </button>
                  </h3>
                  <div
                    id={`day-content-${number}`}
                    className="td-day-collapse"
                    inert={!open}
                  >
                    <div>
                      <div className="td-day-content">
                        <div className="td-day-meta">
                          <span>
                            <Clock3 size={15} />
                            {m.drive}: {day.driveHours}{" "}
                            {day.driveHours === 1 ? m.flow.hourOne : m.hours}
                          </span>
                          {i < plan.nights && day.overnight && (
                            <span>
                              <BedDouble size={15} />
                              {m.overnight}: {m.places[day.overnight]}
                            </span>
                          )}
                        </div>
                        <ul className="td-day-activities">
                          {(day.activities?.length
                            ? day.activities
                            : day.highlights.map((h) => m.highlights[h])
                          ).map((activity, index) => (
                            <li key={index}>{activity}</li>
                          ))}
                        </ul>
                        {day.note && (
                          <p className="td-day-description">{day.note}</p>
                        )}
                        {day.seasonalReplacement && (
                          <p className="td-small">
                            {m.catalog.winterAlternative}
                          </p>
                        )}
                        <div className="td-place-grid">
                          {(day.stops?.length
                            ? day.stops
                            : day.places.map((id) => ({
                                id,
                                name: m.places[id],
                              }))
                          ).map((stop) => (
                            <div className="td-place" key={stop.id}>
                              {itineraryStopPhotos[stop.id] ? (
                                <Photo
                                  src={itineraryStopPhotos[stop.id]}
                                  place
                                  alt={stop.name}
                                  sizes="64px"
                                />
                              ) : (
                                <span
                                  className="td-stop-icon"
                                  aria-hidden="true"
                                >
                                  <MapPin size={22} />
                                </span>
                              )}
                              <span>{stop.name}</span>
                            </div>
                          ))}
                        </div>
                        {day.alternatives?.map((a) => (
                          <div className="td-alternative" key={a}>
                            <span>{m.or}</span>
                            <p>
                              {m.dayTitles[a]} · {m.alternative}
                            </p>
                          </div>
                        ))}
                        {!hotel && i < plan.nights && (
                          <div className="td-hotel-preference">
                            <span
                              className="td-hotel-preference-icon"
                              aria-hidden="true"
                            >
                              <BedDouble size={20} />
                            </span>
                            <p>{m.hotelPending}</p>
                            {hotelOptions.length > 0 && (
                              <button
                                className="td-hotel-action"
                                onClick={() =>
                                  setSelection({ day: number, type: "hotel" })
                                }
                              >
                                {m.chooseHotel}
                              </button>
                            )}
                          </div>
                        )}
                        {hotel && room && (
                          <>
                            <p className="td-overnight-heading">
                              <BedDouble size={16} />
                              {m.overnight}
                              <span>{m.places[hotel.location]}</span>
                            </p>
                            <div className="td-hotel">
                              <HotelPhoto id={hotel.id} name={hotel.name} />
                              <div className="td-hotel-info">
                                <h4>
                                  <Link
                                    href={`/trip-designer/hotels/${encodeURIComponent(hotel.id)}`}
                                  >
                                    {hotel.name}
                                  </Link>
                                </h4>
                                <small>{m.levels[hotel.level].title}</small>
                                <p className="td-room-badge">
                                  <BedDouble size={13} />
                                  {room.name} · {trip.rooms}{" "}
                                  {trip.rooms === 1
                                    ? m.roomOne
                                    : m.rooms.toLowerCase()}
                                </p>
                              </div>
                              <div className="td-hotel-actions">
                                {hotelOptions.length > 1 && (
                                  <button
                                    className="td-hotel-action"
                                    onClick={() =>
                                      setSelection({
                                        day: number,
                                        type: "hotel",
                                      })
                                    }
                                  >
                                    <RefreshCw size={14} />
                                    {m.changeHotel}
                                  </button>
                                )}
                                {hotel.roomTypes.length > 1 && (
                                  <button
                                    className="td-hotel-action"
                                    onClick={() =>
                                      setSelection({
                                        day: number,
                                        type: "room",
                                      })
                                    }
                                  >
                                    <BedDouble size={14} />
                                    {m.changeRoom}
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <PackageInclusions />
          <section className="td-addons">
            <h2>{m.addOns}</h2>
            {addOns
              .filter((addon) => addon.id === "extra-night")
              .map((addon) => (
                <label key={addon.id} className="td-addon">
                  <input
                    type="checkbox"
                    checked={trip.addOns.includes(addon.id)}
                    onChange={(e) => {
                      toggleAddon(addon.id, e.target.checked);
                    }}
                  />
                  <span>
                    {m.addonLabels[addon.id]}
                    <small>
                      {addon.pricePkr == null
                        ? m.onRequest
                        : `+ ${pkr(addon.pricePkr)}`}
                    </small>
                  </span>
                </label>
              ))}
          </section>
          {vehicles.length > 0 && (
            <SelectField
              label={m.vehicle}
              value={trip.vehicleId ?? ""}
              onChange={(value) =>
                update({ ...trip, vehicleId: value || undefined })
              }
              placeholder={m.flow.chooseVehicle}
              icon={<CarFront size={21} />}
              options={[
                {
                  value: "",
                  label:
                    selectedVehicle && !trip.vehicleId
                      ? `${m.catalog.autoVehicle}: ${selectedVehicle.label}`
                      : m.catalog.autoVehicle,
                },
                ...vehicles
                  .filter(
                    (v) =>
                      v.capacity >=
                      trip.group.adults + trip.group.children.length,
                  )
                  .map((vehicle) => ({
                    value: vehicle.id,
                    label: vehicle.label,
                    description: `${vehicle.capacity} ${m.flow.seats}`,
                  })),
              ]}
            />
          )}
          {estimate.transportPkr === null &&
            selectedVehicle?.publishedRatePkr != null && (
              <p className="td-small">
                {m.catalog.vehicleGuide} {pkr(selectedVehicle.publishedRatePkr)}{" "}
                / day. {selectedVehicle.publishedRateScope}{" "}
                <a
                  href={selectedVehicle.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {m.catalog.source}
                </a>
              </p>
            )}
          <div className="td-plan-tools">
            <a
              className="td-secondary"
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                track("plan_shared", { method: "whatsapp" });
                track("whatsapp_click", { source: "share" });
              }}
            >
              {m.share}
              <Send size={15} />
            </a>
            <button
              className="td-secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopyStatus(m.copied);
                  track("plan_shared", { method: "link" });
                } catch {
                  setCopyStatus(m.copyFailed);
                }
              }}
            >
              <Copy size={15} />
              {m.copy}
            </button>
            <button className="td-secondary" onClick={() => window.print()}>
              <Printer size={15} />
              {m.print}
            </button>
            <button
              className="td-text-button"
              disabled
              aria-describedby="pdf-note"
            >
              {m.pdf}
            </button>
            <span role="status" className="td-small">
              {copyStatus}
            </span>
            <span id="pdf-note" className="td-sr-only">
              {m.pdf}
            </span>
            {/* TODO(owner): implement PDF generation. Browser print supports Save as PDF today. */}
          </div>
        </div>
        <aside className="td-price-column">
          <section
            className="td-transfer-options"
            aria-labelledby="transfer-options-title"
          >
            <div className="td-transfer-heading">
              <CarFront size={19} />
              <h2 id="transfer-options-title">{m.catalog.transferOptions}</h2>
              <span>{m.catalog.optional}</span>
            </div>
            {addOns
              .filter(
                (addon) => addon.id === "pickup" || addon.id === "dropoff",
              )
              .map((addon) => (
                <label className="td-transfer-row" key={addon.id}>
                  <input
                    type="checkbox"
                    checked={trip.addOns.includes(addon.id)}
                    onChange={(event) =>
                      toggleAddon(addon.id, event.target.checked)
                    }
                  />
                  <span>{m.addonLabels[addon.id]}</span>
                  <strong>
                    {addon.pricePkr == null
                      ? m.onRequest
                      : `+ ${pkr(addon.pricePkr)}`}
                  </strong>
                </label>
              ))}
          </section>
          <div className="td-price-card">
            <span className="td-eyebrow">{priceLabel}</span>
            <h2>{m.estimateIntro}</h2>
            <dl className="td-breakdown">
              <div>
                <dt>{m.flow.destination}</dt>
                <dd>
                  {trip.departureCity} →{" "}
                  {m.flow.destinations[destination.id].title}
                </dd>
              </div>
              <div>
                <dt>{m.dateRange}</dt>
                <dd>
                  {displayDate(trip.dates.start)} –{" "}
                  {displayDate(trip.dates.end)}
                </dd>
              </div>
              <div>
                <dt>{m.hotelStay.travelers}</dt>
                <dd>
                  {trip.group.adults}{" "}
                  {trip.group.adults === 1
                    ? m.adultOne
                    : m.adults.toLowerCase()}
                  {trip.group.children.length > 0 && (
                    <>
                      {" "}
                      · {trip.group.children.length}{" "}
                      {trip.group.children.length === 1
                        ? m.flow.childOne
                        : m.children.toLowerCase()}
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>{m.rooms}</dt>
                <dd>
                  {trip.rooms} · {m.levels[trip.hotelLevel].title}
                </dd>
              </div>
              {selectedVehicle && (
                <div>
                  <dt>{transportLabel}</dt>
                  <dd>{selectedVehicle.label}</dd>
                </div>
              )}
              {travel && travel.roadDaysEachWay > 0 && (
                <div>
                  <dt>{m.catalog.roadDates}</dt>
                  <dd>
                    {displayDate(travel.start)} – {displayDate(travel.end)}
                  </dd>
                </div>
              )}
            </dl>
            <div className="td-price" key={priceText}>
              {priceText}
            </div>
            <p className="td-small">
              {packageSubtotal != null
                ? m.catalog.packageSubtotalScope
                : accommodationOnly
                  ? m.catalog.subtotalScope
                  : displayedEstimate.totalPkr === null
                    ? m.catalog.estimateUnavailableHint
                    : `${pkr(displayedEstimate.perPersonPkr!)} ${m.perPerson}`}
            </p>
            {guideEstimate && (
              <p className="td-small">{m.catalog.planningPriceNote}</p>
            )}
            {result.transportScope === "skardu-land-only" && (
              <p className="td-small">{m.catalog.landEstimate}</p>
            )}
            {result.transportScope === "tour-hub-only" && travel && (
              <p className="td-small">
                {m.catalog.hubEstimate.replaceAll("{hub}", travel.hub)}
              </p>
            )}
            {travel && travel.minimumRoadLeadDays > 0 && (
              <p className="td-small">
                {m.catalog.roadLeadTime.replace(
                  "{days}",
                  String(travel.minimumRoadLeadDays),
                )}
              </p>
            )}
            {travel && travel.roadDaysEachWay > 0 && (
              <p className="td-small">
                {m.catalog.roadScope.replace("{hub}", travel.hub)}
              </p>
            )}
            {travel && travel.offRoadGuidePkr > 0 && (
              <p className="td-small">
                {m.catalog.offRoadIncluded} {pkr(travel.offRoadGuidePkr)}
              </p>
            )}
            <dl className="td-breakdown">
              {[
                [m.accommodation, displayedEstimate.accommodationPkr],
                [transportLabel, displayedEstimate.transportPkr],
                [m.extras, displayedEstimate.addOnsPkr],
              ].map(([name, amount]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{amount === null ? m.onRequest : pkr(Number(amount))}</dd>
                </div>
              ))}
            </dl>
            {reservable && <p className="td-small">{m.catalog.reserveIntro}</p>}
            <button
              className="td-primary td-full"
              onClick={() => setRequesting(true)}
            >
              {bookingLabel}
            </button>
          </div>
          <TripBookingDetails canEditStay={plan.hotelSelections.length > 0} />
        </aside>
      </div>
      <div className="td-mobile-price">
        <div>
          <small>{priceLabel}</small>
          <strong>{priceText}</strong>
        </div>
        <button className="td-primary" onClick={() => setRequesting(true)}>
          {bookingLabel}
        </button>
      </div>
      {selection && (selection.type === "hotel" || selectedHotel) && (
        <Sheet
          title={selection.type === "hotel" ? m.chooseHotel : m.chooseRoom}
          onClose={() => setSelection(null)}
        >
          {selection.type === "room" && (
            <Counter
              label={m.flow.roomCount}
              min={suggestedRooms(
                trip.group.adults + trip.group.children.length,
              )}
              value={trip.rooms}
              onChange={(rooms) =>
                update({
                  ...trip,
                  rooms,
                  hotelSelections: plan.hotelSelections,
                })
              }
            />
          )}
          <div className="td-option-list">
            {selection.type === "hotel"
              ? hotels
                  .filter((h) => h.location === selectionLocation)
                  .flatMap((h) => {
                    const suitable = h.roomTypes.filter(fits);
                    const approved = nightRates[selection.day]?.[h.id];
                    const guide = nightGuideRates?.[selection.day]?.[h.id];
                    const room =
                      suitable.find((r) => approved?.[r.id] != null) ??
                      suitable.find((r) => guide?.[r.id] != null) ??
                      suitable[0];
                    if (!room) return [];
                    return (
                      <button
                        className="td-option"
                        key={h.id}
                        aria-pressed={selectedHotel?.id === h.id}
                        onClick={() => changeSelection(h.id, room.id)}
                      >
                        <HotelPhoto id={h.id} name={h.name} />
                        <div>
                          <h3>{h.name}</h3>
                          <p>{m.levels[h.level].description}</p>
                          <small>
                            {roomPrice(selection.day, h.id, room.id)}
                          </small>
                        </div>
                      </button>
                    );
                  })
              : selectedHotel?.roomTypes.map((r) => {
                  const enough = fits(r);
                  return (
                    <button
                      className="td-option"
                      key={r.id}
                      disabled={!enough}
                      aria-pressed={selectedDay?.roomTypeId === r.id}
                      onClick={() => changeSelection(selectedHotel.id, r.id)}
                    >
                      <HotelPhoto
                        id={selectedHotel.id}
                        name={selectedHotel.name}
                      />
                      <div>
                        <h3>{r.name}</h3>
                        <p>
                          {r.maxOccupancy === null
                            ? m.catalog.occupancyPending
                            : `${m.maxOccupancy}: ${r.maxOccupancy}`}
                        </p>
                        <small>
                          {roomPrice(selection.day, selectedHotel.id, r.id)}
                        </small>
                        {!enough && (
                          <p className="td-field-error">{m.errors.capacity}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
          </div>
        </Sheet>
      )}
      {requesting && (
        <RequestSheet
          trip={{
            ...trip,
            hotelSelections: plan.hotelSelections,
            vehicleId: result.selectedVehicleId ?? trip.vehicleId,
          }}
          link={link}
          reservationTotalPkr={estimate.totalPkr ?? undefined}
          onRefresh={() => {
            setRequesting(false);
            setResponse(null);
            setQuoteError(null);
            setRetry((n) => n + 1);
          }}
          onClose={() => setRequesting(false)}
        />
      )}
    </main>
  );
}
