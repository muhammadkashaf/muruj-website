"use client";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Info,
  LoaderCircle,
  MapPin,
  Users,
} from "lucide-react";
import Link from "next/link";
import { destinationPhoto, hotelPhotos } from "@/config/trip-images";
import { getOptions, getQuote, type Options } from "@/lib/trip-designer/api";
import {
  addNights,
  durationOptions,
  normalizeSavedTrip,
  roomGroupUpdate,
  suggestedRooms,
} from "@/lib/trip-designer/flow";
import {
  displayDate,
  draftSchema,
  emptyDraft,
  nightsBetween,
  tripSchema,
  validateStep,
  type Trip,
  type DraftTrip,
} from "@/lib/trip-designer/schema";
import {
  DRAFT_KEY,
  hasDraftProgress,
  LEGACY_DRAFT_KEY,
  resumeDraftStep,
  decodeTrip,
  planPath,
} from "@/lib/trip-designer/state";
import { track } from "@/lib/trip-designer/analytics";
import { useMessages } from "./Messages";
import { Counter, Photo } from "./Primitives";
import { TripSummary } from "./TripSummary";
const Calendar = dynamic(() => import("./DatePicker"), {
  loading: () => <div className="td-skeleton" aria-busy="true" />,
});
type CheckState = "idle" | "checking" | "ready" | "empty" | "offline";
export default function Wizard() {
  const { m } = useMessages();
  const f = m.flow;
  const router = useRouter();
  const params = useSearchParams();
  const [trip, setTrip] = useState<DraftTrip>(emptyDraft);
  const [step, setStep] = useState(0);
  const [catalog, setCatalog] = useState<Options | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<DraftTrip | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [dateCheck, setDateCheck] = useState<CheckState>("idle");
  const [checkRetry, setCheckRetry] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const building = useRef(false);
  const resumeStep = useRef(0);
  const dateField = useRef<HTMLFieldSetElement>(null);
  const dateTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!calendar) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target;
      if (
        !(target instanceof Element) ||
        !dateField.current?.contains(target) ||
        !target.closest(".td-calendar, .td-date-trigger")
      )
        setCalendar(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCalendar(false);
        dateTrigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [calendar]);
  useEffect(() => {
    if (ready) return;
    const controller = new AbortController();
    getOptions("", "", controller.signal)
      .then(setCatalog)
      .catch(() => {
        if (!controller.signal.aborted) setCatalogError(true);
      });
    return () => controller.abort();
  }, [ready, checkRetry]);
  useEffect(() => {
    if (!catalog || ready) return;
    const shared = decodeTrip(params.get("trip"));
    const requested = params.get("package");
    if (shared) setTrip(normalizeSavedTrip(shared, catalog));
    else if (catalog.templates.some((p) => p.id === requested)) {
      const initial = normalizeSavedTrip(
        {
          ...emptyDraft,
          templateId: requested as Trip["templateId"],
        },
        catalog,
      );
      const hotel = catalog.hotels.find((h) => h.id === params.get("hotel"));
      const start = params.get("startDate") ?? "";
      const validStart =
        /^\d{4}-\d{2}-\d{2}$/.test(start) &&
        Number.isFinite(Date.parse(start)) &&
        new Date(start).toISOString().slice(0, 10) === start;
      const duration = durationOptions(catalog, initial.destinationId).find(
        (p) => p.id === requested,
      )?.nights;
      const selectedRoom =
        hotel?.roomTypes.find((r) => r.id === params.get("room")) ??
        hotel?.roomTypes[0];
      setTrip({
        ...initial,
        durationNights: duration,
        ...(validStart && duration
          ? {
              dates: {
                ...initial.dates,
                start,
                end: addNights(start, duration),
              },
            }
          : {}),
        ...(hotel && selectedRoom && duration
          ? {
              hotelLevel: hotel.level,
              hotelSelections: Array.from({ length: duration }, (_, i) => ({
                day: i + 1,
                hotelId: hotel.id,
                roomTypeId: selectedRoom.id,
              })),
            }
          : {}),
      });
    }
    if (params.has("trip") && !shared) setError(m.errors.invalid);
    const serverErrors = params.get("errors");
    if (serverErrors) {
      try {
        const issues = JSON.parse(serverErrors);
        setError(
          Array.isArray(issues)
            ? issues
                .map((e: { message: string }) => String(e.message))
                .join(" ")
            : m.errors.invalid,
        );
      } catch {}
    }
    const requestedStep = Number(params.get("step"));
    if (
      Number.isInteger(requestedStep) &&
      requestedStep >= 0 &&
      requestedStep < 7
    )
      setStep(resumeDraftStep(shared ?? emptyDraft, requestedStep));
    if (!shared && !requested) {
      try {
        const value =
          localStorage.getItem(DRAFT_KEY) ??
          localStorage.getItem(LEGACY_DRAFT_KEY);
        if (value) {
          const draft = JSON.parse(value);
          const parsed = draftSchema.safeParse(draft.trip);
          if (
            (draft.version === 1 || draft.version === 2) &&
            parsed.success &&
            hasDraftProgress(parsed.data)
          ) {
            const restored = normalizeSavedTrip(parsed.data, catalog);
            setSaved(restored);
            const previous = Number.isInteger(draft.step) ? draft.step : 0;
            resumeStep.current = resumeDraftStep(
              restored,
              draft.version === 1 ? ([0, 5, 2, 4, 6][previous] ?? 0) : previous,
            );
          }
        }
      } catch {
        setSaveError(true);
      }
    }
    setReady(true);
    track("trip_designer_start");
    // Initialize once from the URL; subsequent edits remain local until plan creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, ready]);
  useEffect(() => {
    if (!ready || saved) return;
    try {
      if (!hasDraftProgress(trip)) {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.removeItem(LEGACY_DRAFT_KEY);
        return;
      }
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, trip, step }),
      );
      localStorage.removeItem(LEGACY_DRAFT_KEY);
    } catch {
      setSaveError(true);
    }
  }, [trip, step, ready, saved]);
  useEffect(() => {
    if (ready) {
      heading.current?.focus();
      const nav = document.querySelector<HTMLElement>(".td-seven-steps");
      const current = nav?.querySelector<HTMLElement>('[aria-current="step"]');
      if (nav && current) {
        const parent = nav.getBoundingClientRect();
        const child = current.getBoundingClientRect();
        nav.scrollBy({
          left: child.left - parent.left - (parent.width - child.width) / 2,
        });
      }
      track("step_view", { step: step + 1 });
    }
  }, [step, ready]);
  useEffect(() => {
    if (ready && error) errorRef.current?.focus();
  }, [ready, error]);
  const startDate = trip.dates.start;
  const departureCity = trip.departureCity;
  const [checkedFor, setCheckedFor] = useState("");
  const checkKey = startDate + "|" + departureCity;
  useEffect(() => {
    if (
      !ready ||
      !startDate ||
      validateStep(
        { ...emptyDraft, dates: { ...emptyDraft.dates, start: startDate } },
        0,
      ).length
    ) {
      setDateCheck("idle");
      return;
    }
    const controller = new AbortController();
    setDateCheck("checking");
    getOptions(startDate, departureCity, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setCatalog(data);
        setCheckedFor(checkKey);
        setDateCheck(data.status === "planning-options" ? "ready" : "empty");
      })
      .catch(() => {
        if (!controller.signal.aborted) setDateCheck("offline");
      });
    return () => controller.abort();
  }, [ready, startDate, departureCity, checkKey, checkRetry]);
  function update(patch: Partial<DraftTrip>) {
    setTrip((t) => ({ ...t, ...patch }));
    setError("");
    setNotice("");
  }
  const errors = validateStep(trip, step);
  if (
    step === 2 &&
    !catalog?.destinations.some((d) => d.id === trip.destinationId) &&
    errors.length === 0
  )
    errors.push(f.errors.destination);
  const cities = catalog?.cities ?? [];
  const planningDestinations = catalog?.destinations ?? [];
  const selectedDestination = planningDestinations.find(
    ({ id }) => id === trip.destinationId,
  );
  const selectedTemplate = catalog?.templates.find(
    ({ id }) => id === trip.templateId,
  );
  const stayLocations = selectedTemplate?.stayLocations;
  const requires4x4 =
    selectedTemplate?.requires4x4 ?? trip.destinationId === "deosai";
  const vehicleChoices = (catalog?.vehicles ?? []).filter(
    (v) =>
      v.capacity >= trip.group.adults + trip.group.children.length &&
      (!requires4x4 || v.offRoad),
  );
  const durations = durationOptions(catalog, trip.destinationId);
  const guests = trip.group.adults + trip.group.children.length;
  const minimumRooms = suggestedRooms(guests);
  const nights = nightsBetween(trip.dates.start, trip.dates.end);
  const dateLabel = trip.dates.end
    ? `${displayDate(trip.dates.start)} - ${displayDate(trip.dates.end)}`
    : trip.dates.start
      ? displayDate(trip.dates.start)
      : m.notSet;
  const reviewItems = [
    {
      icon: CalendarDays,
      title: f.steps[0],
      body: `${displayDate(trip.dates.start)}${trip.dates.flexible ? ` / ${m.flexible}` : ""}`,
      step: 0,
    },
    {
      icon: MapPin,
      title: f.steps[1],
      body: trip.departureCity || m.notSet,
      step: 1,
    },
    {
      icon: Compass,
      title: f.steps[2],
      body: trip.destinationId
        ? f.destinations[trip.destinationId].title
        : m.notSet,
      step: 2,
    },
    {
      icon: CalendarDays,
      title: f.steps[3],
      body: `${nights > 0 ? `${nights + 1} ${f.dayUnit} / ${nights} ${f.nightUnit}` : m.notSet} / ${dateLabel}`,
      step: 3,
    },
    {
      icon: BedDouble,
      title: f.steps[4],
      body: trip.hotelLevel ? m.levels[trip.hotelLevel].title : m.notSet,
      step: 4,
    },
    {
      icon: Users,
      title: f.steps[5],
      body: `${trip.group.adults} ${m.adults} / ${trip.group.children.length} ${m.children} / ${trip.rooms} ${m.rooms} / ${vehicleChoices.find((v) => v.id === trip.vehicleId)?.label ?? m.notSet} / ${trip.transportMode ? m.transportModes[trip.transportMode] : m.notSet}`,
      step: 5,
    },
  ];
  function visit(target: number) {
    setCalendar(false);
    const missing = Array.from({ length: target }, (_, i) => i).find(
      (i) => validateStep(trip, i).length,
    );
    if (missing !== undefined) {
      setStep(missing);
      setError(validateStep(trip, missing).join(" "));
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    setStep(target);
    setError("");
    setNotice("");
  }
  async function next() {
    if (building.current) return;
    if (errors.length) {
      setError(errors.join(" "));
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    if (step <= 2 && (dateCheck !== "ready" || checkedFor !== checkKey)) return;
    track("step_complete", { step: step + 1 });
    if (step < 6) {
      setStep(step + 1);
      setError("");
      return;
    }
    const invalidStep = [0, 1, 2, 3, 4, 5].find(
      (i) => validateStep(trip, i).length,
    );
    const parsed = tripSchema.safeParse(trip);
    if (invalidStep !== undefined || !parsed.success) {
      setStep(invalidStep ?? 3);
      setError(
        invalidStep !== undefined
          ? validateStep(trip, invalidStep).join(" ")
          : m.errors.invalid,
      );
      return;
    }
    building.current = true;
    setGenerating(true);
    try {
      const result = await getQuote(parsed.data);
      track("plan_built", {
        template: result.plan.template.id,
        nights: result.plan.nights,
        closest: result.plan.closest,
      });
      router.push(planPath(parsed.data));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : m.errors.invalid);
      building.current = false;
      setGenerating(false);
    }
  }
  if (!ready && catalogError)
    return (
      <main className="td-wrap td-invalid">
        <p role="alert">{f.checkOffline}</p>
        <button
          className="td-secondary"
          onClick={() => {
            setCatalogError(false);
            setCheckRetry((n) => n + 1);
          }}
        >
          {m.catalog.retry}
        </button>
      </main>
    );
  if (!ready)
    return (
      <main className="td-wrap td-loading">
        <div className="td-skeleton" />
      </main>
    );
  return (
    <main className="td-wrap td-wizard td-wizard-seven">
      <div className="td-intro">
        <span className="td-eyebrow">
          <Compass size={16} />
          {m.eyebrow}
        </span>
        <h1>{m.title}</h1>
        <p>{m.intro}</p>
      </div>
      {saved && (
        <div className="td-resume" role="region" aria-label={m.resumeTitle}>
          <div>
            <strong>{m.resumeTitle}</strong>
            <p>{m.resumeBody}</p>
          </div>
          <button
            className="td-primary"
            onClick={() => {
              setTrip(saved);
              setStep(resumeStep.current);
              setSaved(null);
              setCalendar(false);
              setError("");
              setNotice("");
              track("resume_used");
            }}
          >
            {m.resume}
          </button>
          <button
            className="td-text-button"
            onClick={() => {
              try {
                localStorage.removeItem(DRAFT_KEY);
                localStorage.removeItem(LEGACY_DRAFT_KEY);
                setSaveError(false);
              } catch {
                setSaveError(true);
              }
              setSaved(null);
              setTrip(emptyDraft);
              setStep(0);
              setCalendar(false);
              setError("");
              setNotice("");
              setDateCheck("idle");
              setCheckedFor("");
            }}
          >
            {m.startFresh}
          </button>
        </div>
      )}
      {saveError && (
        <p role="status" className="td-banner">
          {m.saveUnavailable}
        </p>
      )}
      <nav
        className="td-steps td-seven-steps"
        aria-label={m.name}
        hidden={!!saved}
      >
        {f.steps.map((label, i) => (
          <button
            key={label}
            type="button"
            data-complete={i < step}
            disabled={
              generating ||
              (i > step &&
                Array.from({ length: i }, (_, index) => index).some(
                  (index) => validateStep(trip, index).length > 0,
                ))
            }
            aria-current={step === i ? "step" : undefined}
            onClick={() => visit(i)}
          >
            <span>{i < step ? <Check size={18} /> : i + 1}</span>
            <small>{label}</small>
          </button>
        ))}
      </nav>
      <div className="td-wizard-grid" hidden={!!saved}>
        <div className="td-wizard-main">
          <div className="td-progress" aria-hidden="true">
            <span style={{ width: `${((step + 1) / 7) * 100}%` }} />
          </div>
          <div className="td-form-card">
            <div className="td-step-caption" aria-live="polite">
              {m.step} {step + 1} {m.of} 7 <span>{f.steps[step]}</span>
            </div>
            <div className="td-step-content" key={step}>
              <h2 ref={heading} tabIndex={-1}>
                {f.titles[step]}
              </h2>
              <p className="td-lead">{f.intros[step]}</p>
              {error && (
                <div
                  className="td-error"
                  role="alert"
                  id="trip-error-summary"
                  ref={errorRef}
                  tabIndex={-1}
                >
                  <strong>{m.errors.summary}</strong>
                  <p>{error}</p>
                </div>
              )}
              {notice && (
                <p className="td-inline-note" role="status">
                  {notice}
                </p>
              )}
              {step === 0 && (
                <>
                  <fieldset
                    ref={dateField}
                    aria-describedby={
                      error ? "trip-error-summary" : "date-description"
                    }
                  >
                    <legend>{f.startDate}</legend>
                    <button
                      type="button"
                      className="td-date-trigger"
                      ref={dateTrigger}
                      aria-expanded={calendar}
                      aria-invalid={!!error}
                      onClick={() => setCalendar(!calendar)}
                    >
                      <CalendarDays size={21} />
                      <span>
                        {trip.dates.start
                          ? displayDate(trip.dates.start)
                          : m.chooseDates}
                        <small>{m.dateFormat}</small>
                      </span>
                      <ChevronMark />
                    </button>
                    <p className="td-small" id="date-description">
                      {f.dateHint}
                    </p>
                    {calendar && (
                      <Calendar
                        single
                        start={trip.dates.start}
                        end=""
                        onChange={(start) => {
                          update({
                            dates: {
                              ...trip.dates,
                              start,
                              end: trip.durationNights
                                ? addNights(start, trip.durationNights)
                                : "",
                            },
                            hotelSelections: [],
                          });
                          setCalendar(false);
                          dateTrigger.current?.focus();
                        }}
                      />
                    )}
                  </fieldset>
                  {dateCheck !== "idle" && (
                    <div
                      className={`td-date-status td-date-status-${dateCheck}`}
                      role="status"
                      aria-live="polite"
                    >
                      {dateCheck === "checking" ? (
                        <LoaderCircle className="td-spin" size={22} />
                      ) : dateCheck === "ready" ? (
                        <CheckCircle2 size={22} />
                      ) : (
                        <Info size={22} />
                      )}
                      <div>
                        <strong>
                          {dateCheck === "checking"
                            ? f.checking
                            : dateCheck === "ready"
                              ? f.checkReady
                              : dateCheck === "empty"
                                ? f.checkEmpty
                                : f.checkOffline}
                        </strong>
                        <p>
                          {dateCheck === "empty"
                            ? f.checkEmptyHint
                            : dateCheck === "offline"
                              ? f.checkOfflineHint
                              : f.checkNote}
                        </p>

                        {dateCheck === "offline" && (
                          <button
                            type="button"
                            className="td-text-button"
                            onClick={() => setCheckRetry((n) => n + 1)}
                          >
                            {f.retryCheck}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  <label className="td-check">
                    <input
                      type="checkbox"
                      checked={trip.dates.flexible}
                      onChange={(e) =>
                        update({
                          dates: { ...trip.dates, flexible: e.target.checked },
                        })
                      }
                    />
                    <span>
                      <strong>{m.flexible}</strong>
                      <small>{m.flexibleHint}</small>
                    </span>
                  </label>
                </>
              )}
              {step === 1 && (
                <fieldset
                  aria-describedby={
                    error ? "trip-error-summary" : "origin-hint"
                  }
                >
                  <legend>{m.city}</legend>
                  <div className="td-origin-grid">
                    {[...cities, m.cities[3]].map((city) => {
                      const other = city === m.cities[3];
                      const selected = other
                        ? !!trip.departureCity &&
                          !cities.includes(trip.departureCity)
                        : trip.departureCity === city;
                      return (
                        <button
                          type="button"
                          key={city}
                          aria-pressed={selected}
                          onClick={() =>
                            update({
                              departureCity: city,
                              vehicleId: undefined,
                            })
                          }
                        >
                          <MapPin size={20} />
                          <span>{city}</span>
                          <span className="td-radio">
                            {selected && <Check size={14} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!!trip.departureCity &&
                    !cities.includes(trip.departureCity) && (
                      <label className="td-field">
                        {m.otherCity}
                        <input
                          value={
                            trip.departureCity === m.cities[3]
                              ? ""
                              : trip.departureCity
                          }
                          maxLength={80}
                          onChange={(e) =>
                            update({
                              departureCity: e.target.value || m.cities[3],
                              vehicleId: undefined,
                            })
                          }
                        />
                      </label>
                    )}
                  <p className="td-inline-note" id="origin-hint">
                    <Info size={18} />
                    {f.originHint}
                  </p>
                </fieldset>
              )}
              {step === 2 && (
                <>
                  <fieldset
                    aria-describedby={
                      error ? "trip-error-summary" : "destination-hint"
                    }
                  >
                    <legend>{f.destination}</legend>
                    <p className="td-small" id="destination-hint">
                      {f.destinationHint}
                    </p>
                    <div className="td-destination-list">
                      {planningDestinations.map((destination) => (
                        <button
                          type="button"
                          key={destination.id}
                          className="td-destination"
                          aria-pressed={trip.destinationId === destination.id}
                          onClick={() => {
                            if (trip.destinationId === destination.id) return;
                            update({
                              destinationId: destination.id,
                              transportMode: "",
                              vehicleId: undefined,
                              durationNights: undefined,
                              templateId: "custom",
                              dates: { ...trip.dates, end: "" },
                              hotelSelections: [],
                            });
                            setNotice(f.durationReset);
                          }}
                        >
                          <Photo
                            src={destinationPhoto(destination.id)}
                            alt={f.destinations[destination.id].title}
                          />
                          <div>
                            <h3>{f.destinations[destination.id].title}</h3>
                            <p>{f.destinations[destination.id].description}</p>
                            <small>
                              {durationOptions(catalog, destination.id)
                                .map((p) => `${p.nights + 1} ${f.dayUnit}`)
                                .join(" / ")}
                            </small>
                          </div>
                          <span className="td-radio">
                            {trip.destinationId === destination.id && (
                              <Check size={14} />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>{m.interests}</legend>
                    <div className="td-chips">
                      {(
                        Object.keys(
                          m.interestLabels,
                        ) as Trip["interests"][number][]
                      ).map((interest) => (
                        <button
                          type="button"
                          key={interest}
                          aria-pressed={trip.interests.includes(interest)}
                          onClick={() =>
                            update({
                              interests: trip.interests.includes(interest)
                                ? trip.interests.filter((i) => i !== interest)
                                : [...trip.interests, interest],
                            })
                          }
                        >
                          {m.interestLabels[interest]}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
              {step === 3 && (
                <>
                  <label className="td-field" htmlFor="trip-duration">
                    {f.duration}
                    <div className="td-select-wrap">
                      <select
                        id="trip-duration"
                        value={
                          durations.some(
                            (p) => p.nights === trip.durationNights,
                          )
                            ? trip.durationNights
                            : ""
                        }
                        aria-describedby="duration-hint"
                        aria-invalid={!!error}
                        onChange={(e) => {
                          const selected = durations.find(
                            (p) => p.nights === Number(e.target.value),
                          );
                          if (selected)
                            update({
                              durationNights: selected.nights,
                              templateId: selected.id,
                              dates: {
                                ...trip.dates,
                                end: addNights(
                                  trip.dates.start,
                                  selected.nights,
                                ),
                              },
                              hotelSelections: [],
                            });
                        }}
                      >
                        <option value="" disabled>
                          {f.chooseDuration}
                        </option>
                        {durations.map((p) => (
                          <option key={p.id} value={p.nights}>
                            {p.nights + 1} {f.dayUnit} / {p.nights}{" "}
                            {f.nightUnit}
                          </option>
                        ))}
                      </select>
                      <ChevronMark />
                    </div>
                  </label>
                  <p className="td-small" id="duration-hint">
                    {f.durationHint}
                  </p>
                  {trip.dates.end && nights > 0 && (
                    <div className="td-duration-confirm">
                      <CalendarDays size={24} />
                      <div>
                        <span>{f.returnDate}</span>
                        <strong>{displayDate(trip.dates.end)}</strong>
                        <small>
                          {nights + 1} {f.dayUnit} / {nights} {f.nightUnit}
                        </small>
                      </div>
                    </div>
                  )}
                  <div className="td-duration-options">
                    {durations.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        aria-pressed={
                          trip.templateId === p.id &&
                          trip.durationNights === p.nights
                        }
                        onClick={() =>
                          update({
                            templateId: p.id,
                            durationNights: p.nights,
                            dates: {
                              ...trip.dates,
                              end: addNights(trip.dates.start, p.nights),
                            },
                            hotelSelections: [],
                          })
                        }
                      >
                        <strong>
                          {p.nights + 1} {f.dayUnit}
                        </strong>
                        <span>{m.packages[p.id]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {step === 4 && (
                <fieldset>
                  <legend>{m.hotelLevel}</legend>
                  <div className="td-comfort-grid">
                    {(Object.keys(m.levels) as Trip["hotelLevel"][]).map(
                      (level) => {
                        const property = catalog?.hotels
                          .filter(
                            (hotel) =>
                              hotel.level === level &&
                              (!stayLocations ||
                                stayLocations.includes(hotel.location)),
                          )
                          .map((hotel) => hotelPhotos(hotel.id)[0])
                          .find(Boolean);
                        return (
                          <button
                            key={level}
                            type="button"
                            className="td-comfort"
                            aria-pressed={trip.hotelLevel === level}
                            onClick={() =>
                              update({ hotelLevel: level, hotelSelections: [] })
                            }
                          >
                            <Photo
                              src={property?.local}
                              alt={property?.label ?? m.levels[level].title}
                              caption={property?.label}
                            />
                            <div>
                              <h3>
                                {m.levels[level].title}
                                <span className="td-radio">
                                  {trip.hotelLevel === level && (
                                    <Check size={14} />
                                  )}
                                </span>
                              </h3>
                              <p>{m.levels[level].description}</p>
                            </div>
                          </button>
                        );
                      },
                    )}
                  </div>
                  <Link className="td-text-button" href="/trip-designer/hotels">
                    {m.catalog.browse}
                  </Link>
                  <p className="td-inline-note">
                    <Info size={18} />
                    {m.hotelPending}
                  </p>
                </fieldset>
              )}
              {step === 5 && (
                <>
                  <div className="td-guest-layout">
                    <div>
                      <Counter
                        label={m.adults}
                        hint={m.adultHint}
                        min={0}
                        value={trip.group.adults}
                        onChange={(adults) =>
                          update(
                            roomGroupUpdate(trip, { ...trip.group, adults }),
                          )
                        }
                      />
                      <Counter
                        label={m.children}
                        hint={m.childHint}
                        max={20}
                        value={trip.group.children.length}
                        onChange={(n) =>
                          update(
                            roomGroupUpdate(trip, {
                              ...trip.group,
                              children: Array.from(
                                { length: n },
                                (_, i) => trip.group.children[i] ?? { age: -1 },
                              ),
                            }),
                          )
                        }
                      />
                    </div>
                    <div className="td-room-panel">
                      <BedDouble size={24} />
                      <Counter
                        label={m.rooms}
                        min={minimumRooms}
                        value={trip.rooms}
                        onChange={(rooms) =>
                          update({ rooms, hotelSelections: [] })
                        }
                      />
                      <p>{f.roomsHint}</p>
                      <small>
                        {f.roomMinimum}: {minimumRooms}
                      </small>
                    </div>
                  </div>
                  <div className="td-child-ages">
                    {trip.group.children.map((child, i) => (
                      <label className="td-field" key={i}>
                        {m.age} {i + 1}
                        <div className="td-select-wrap">
                          <select
                            value={child.age}
                            aria-invalid={child.age < 0}
                            aria-describedby={
                              child.age < 0 ? "age-error" : undefined
                            }
                            onChange={(e) =>
                              update({
                                group: {
                                  ...trip.group,
                                  children: trip.group.children.map(
                                    (c, index) =>
                                      index === i
                                        ? { age: Number(e.target.value) }
                                        : c,
                                  ),
                                },
                              })
                            }
                          >
                            <option value={-1}>{m.selectAge}</option>
                            {Array.from({ length: 18 }, (_, age) => (
                              <option key={age} value={age}>
                                {age}
                              </option>
                            ))}
                          </select>
                          <ChevronMark />
                        </div>
                      </label>
                    ))}
                  </div>
                  {trip.group.children.some((c) => c.age < 0) && (
                    <p className="td-field-error" id="age-error">
                      {m.errors.children}
                    </p>
                  )}
                  <fieldset>
                    <legend>{m.groupType}</legend>
                    <div className="td-chips">
                      {(Object.keys(m.groupTypes) as Trip["groupType"][]).map(
                        (type) => (
                          <button
                            type="button"
                            key={type}
                            aria-pressed={trip.groupType === type}
                            onClick={() => update({ groupType: type })}
                          >
                            {m.groupTypes[type]}
                          </button>
                        ),
                      )}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>{m.transport}</legend>
                    {selectedDestination?.transportMode && (
                      <p className="td-small">{f.roadTripHint}</p>
                    )}
                    <>
                      <div className="td-chips">
                        {(
                          Object.keys(
                            m.transportModes,
                          ) as Trip["transportMode"][]
                        )
                          .filter(
                            (mode) =>
                              !selectedDestination?.transportMode ||
                              mode === selectedDestination.transportMode,
                          )
                          .map((mode) => (
                            <button
                              type="button"
                              key={mode}
                              aria-pressed={trip.transportMode === mode}
                              onClick={() => update({ transportMode: mode })}
                            >
                              {m.transportModes[mode]}
                            </button>
                          ))}
                      </div>
                      <p className="td-small">{m.transportHint}</p>
                    </>
                  </fieldset>
                  <label className="td-field">
                    {m.vehicle}
                    <select
                      value={trip.vehicleId ?? ""}
                      onChange={(e) =>
                        update({ vehicleId: e.target.value || undefined })
                      }
                    >
                      <option value="" disabled>
                        {f.chooseVehicle}
                      </option>
                      {vehicleChoices.map((v) => (
                        <option value={v.id} key={v.id}>
                          {v.label} ({v.capacity} seats)
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="td-small">{m.catalog.vehiclePending}</p>
                </>
              )}
              {step === 6 && (
                <>
                  <div className="td-review td-review-seven">
                    {reviewItems.map((item) => (
                      <div key={item.title}>
                        <item.icon size={21} />
                        <div>
                          <h3>{item.title}</h3>
                          <p>{item.body}</p>
                        </div>
                        <button
                          className="td-text-button"
                          type="button"
                          onClick={() => {
                            setStep(item.step);
                            setError("");
                          }}
                          aria-label={`${m.edit} ${item.title}`}
                        >
                          {m.edit}
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="td-inline-note">
                    <Info size={20} />
                    {f.reviewScope}
                  </p>
                </>
              )}
            </div>
            <div className="td-wizard-actions">
              <button
                type="button"
                className="td-secondary"
                disabled={step === 0 || generating}
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
              >
                {m.back}
              </button>
              <div>
                <p
                  className="td-validation"
                  id="continue-hint"
                  aria-live="polite"
                >
                  {generating
                    ? m.building
                    : step === 0 && dateCheck === "checking"
                      ? f.checking
                      : errors[0] || (step === 6 ? f.reviewReady : m.noAccount)}
                </p>
                <button
                  type="button"
                  className="td-primary"
                  aria-describedby="continue-hint"
                  disabled={
                    generating ||
                    (step <= 2 &&
                      (dateCheck !== "ready" || checkedFor !== checkKey))
                  }
                  onClick={next}
                >
                  {generating ? m.building : step === 6 ? f.build : m.continue}
                </button>
              </div>
            </div>
          </div>
        </div>
        <TripSummary trip={trip} photo={destinationPhoto(trip.destinationId)} />
      </div>
    </main>
  );
}
function ChevronMark() {
  return (
    <svg
      className="td-chevron"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="m5 7 5 5 5-5" />
    </svg>
  );
}
