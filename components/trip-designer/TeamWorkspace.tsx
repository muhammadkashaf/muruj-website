"use client";
import { useEffect, useRef, useState } from "react";
import { getQuote, tripApi, type Quote } from "@/lib/trip-designer/api";
import {
  completeSignIn,
  signIn,
  type TeamAuth,
} from "@/lib/trip-designer/team-auth";
import { type Trip } from "@/lib/trip-designer/schema";
import { useMessages } from "./Messages";
import { pkr } from "./Primitives";

const statuses = [
  "NEW",
  "IN_REVIEW",
  "DRAFTED",
  "APPROVED",
  "SHARED",
  "CHANGES_REQUESTED",
  "ACCEPTED",
  "EXPIRED",
  "CONVERTED",
  "CLOSED",
];
type Enquiry = {
  pk: string;
  kind?: "reservation";
  acceptedTotalPkr?: number;
  status: string;
  version: number;
  trip: Trip;
  createdAt: string;
  assignedTo?: string;
  latestItineraryVersion?: number;
  contact: { name: string; phone: string; email?: string; notes?: string };
};
type ManualDay = Pick<
  Quote["plan"]["days"][number],
  "places" | "driveHours" | "note"
>;
type Draft = {
  manualDays?: ManualDay[];
  revision: number;
  version: number;
  status: string;
  trip: Trip;
  pricing: Quote["estimate"];
};
type Detail = {
  request: Enquiry;
  itineraries: Draft[];
  allowedStatuses: string[];
  activity: {
    sk: string;
    createdAt: string;
    note?: string;
    event: { metadata: { type: string }; data: { status?: string } };
  }[];
  shares: { shareId: string; expiresAt: number; revokedAt?: string }[];
};
type CatalogEntry = {
  sk: string;
  version?: number;
  value: {
    id: string;
    name?: string;
    label?: string;
    rooms?: { id: string; maxOccupancy: number | null; rates: unknown[] }[];
    rates?: unknown[];
    originRates?: { city: string; rates: unknown[] }[];
  };
};
export default function TeamWorkspace({
  local,
  ...config
}: TeamAuth & { local: boolean }) {
  const { authBase, clientId, callbackUrl } = config;
  const { m } = useMessages();
  const [token, setToken] = useState("");
  const [key, setKey] = useState("");
  const [status, setStatus] = useState("NEW");
  const [queue, setQueue] = useState<Enquiry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [editor, setEditor] = useState<Trip | null>(null);
  const [days, setDays] = useState<ManualDay[]>([]);
  const [preview, setPreview] = useState<Quote | null>(null);
  const [share, setShare] = useState("");
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState(7);
  const [catalogType, setCatalogType] = useState("hotel");
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [rates, setRates] = useState("");
  const [tab, setTab] = useState<"queue" | "catalog">("queue");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current || !authBase) return;
    initialized.current = true;
    completeSignIn({ authBase, clientId, callbackUrl })
      .then(setToken)
      .catch((error) => setError(error.message));
  }, [authBase, clientId, callbackUrl]);
  function api<T>(
    path: string,
    method = "GET",
    body?: unknown,
    version?: number,
  ) {
    return tripApi<T>("admin/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(version !== undefined ? { "If-Match": String(version) } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  async function loadQueue(next?: string) {
    const data = await api<{ items: Enquiry[]; cursor: string | null }>(
      "trip-requests?" +
        new URLSearchParams({ status, ...(next ? { cursor: next } : {}) }),
    );
    setQueue((previous) => (next ? [...previous, ...data.items] : data.items));
    setCursor(data.cursor);
  }
  async function loadCatalog() {
    const data = await api<{ items: CatalogEntry[] }>("catalog/" + catalogType);
    setCatalog(data.items);
  }
  useEffect(() => {
    if (!token) return;
    let active = true;
    const path =
      tab === "queue"
        ? "trip-requests?" + new URLSearchParams({ status })
        : "catalog/" + catalogType;
    setError("");
    tripApi<{ items: Enquiry[] | CatalogEntry[]; cursor: string | null }>(
      "admin/" + path,
      { headers: { Authorization: "Bearer " + token } },
    )
      .then((data) => {
        if (!active) return;
        if (tab === "queue") {
          setQueue(data.items as Enquiry[]);
          setCursor(data.cursor);
        } else setCatalog(data.items as CatalogEntry[]);
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [token, status, tab, catalogType]);
  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const base = detail ? "trip-requests/" + detail.request.pk : "";
  const draft = detail?.itineraries.find(
    (item) => item.revision === detail.request.latestItineraryVersion,
  );
  async function open(id: string, preserveShare = false) {
    const record = await api<Detail>("trip-requests/" + id);
    setDetail(record);
    setNote("");
    setAssignee(record.request.assignedTo ?? "");
    setEditor(null);
    setPreview(null);
    if (!preserveShare) setShare("");
  }
  async function refresh() {
    if (detail) await open(detail.request.pk, true);
    await loadQueue();
  }
  if (!token)
    return (
      <main className="td-wrap td-workspace">
        <h1>Muruj team workspace</h1>
        {error && (
          <p role="alert" className="td-error">
            {error}
          </p>
        )}
        {local ? (
          <form
            className="td-work-card"
            onSubmit={(event) => {
              event.preventDefault();
              setToken(key);
              setKey("");
            }}
          >
            <label className="td-field">
              Local team token
              <input
                type="password"
                required
                value={key}
                onChange={(event) => setKey(event.target.value)}
              />
            </label>
            <button className="td-primary">Open local workspace</button>
          </form>
        ) : (
          <button
            className="td-primary"
            disabled={!authBase || busy}
            onClick={() => run(() => signIn(config))}
          >
            Sign in with Muruj
          </button>
        )}
        {!local && !authBase && <p>Team sign-in is unavailable.</p>}
      </main>
    );
  return (
    <main className="td-wrap td-workspace">
      <h1>Muruj team workspace</h1>
      <div className="td-work-actions">
        <button
          className="td-secondary"
          aria-pressed={tab === "queue"}
          onClick={() => setTab("queue")}
        >
          Trip requests
        </button>
        <button
          className="td-secondary"
          aria-pressed={tab === "catalog"}
          onClick={() => setTab("catalog")}
        >
          Catalog rates
        </button>
        <button
          className="td-text-button"
          onClick={() => {
            setToken("");
            setDetail(null);
            setQueue([]);
            setCatalog([]);
            setShare("");
          }}
        >
          Sign out
        </button>
      </div>
      {error && (
        <p role="alert" className="td-error">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {tab === "queue" ? (
        <div className="td-work-grid">
          <section className="td-work-card">
            <label className="td-field">
              Request status
              <select
                value={status}
                onChange={(event) => {
                  setQueue([]);
                  setCursor(null);
                  setStatus(event.target.value);
                }}
              >
                {statuses.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            {!queue.length && <p>No requests in this status.</p>}
            <ul className="td-work-list">
              {queue.map((item) => (
                <li key={item.pk}>
                  <button
                    className="td-secondary td-full"
                    disabled={busy}
                    onClick={() => run(() => open(item.pk))}
                  >
                    {item.contact.name} · {item.trip.dates.start}
                  </button>
                </li>
              ))}
            </ul>
            {cursor && (
              <button
                className="td-secondary"
                disabled={busy}
                onClick={() => run(() => loadQueue(cursor))}
              >
                Load more
              </button>
            )}
          </section>
          {detail && (
            <div className="td-work-list">
              <section className="td-work-card">
                <h2>
                  {detail.request.contact.name} · {detail.request.status}
                </h2>
                {detail.request.kind === "reservation" && (
                  <p>
                    <strong>{m.catalog.reservationRequest}</strong>
                    {detail.request.acceptedTotalPkr !== undefined &&
                      ` · ${pkr(detail.request.acceptedTotalPkr)}`}
                  </p>
                )}
                <p>
                  {detail.request.contact.phone} {detail.request.contact.email}
                </p>
                <p>
                  {detail.request.trip.departureCity} ·{" "}
                  {detail.request.trip.dates.start} to{" "}
                  {detail.request.trip.dates.end}
                </p>
                <p>{detail.request.contact.notes}</p>
                <label className="td-field">
                  Assignee
                  <input
                    value={assignee}
                    maxLength={100}
                    onChange={(event) => setAssignee(event.target.value)}
                  />
                </label>
                <label className="td-field">
                  Internal note
                  <textarea
                    value={note}
                    maxLength={2000}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </label>
                <div className="td-work-actions">
                  <button
                    className="td-secondary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api(
                          base,
                          "PATCH",
                          { assignedTo: assignee, note },
                          detail.request.version,
                        );
                        await refresh();
                      })
                    }
                  >
                    Save note and assignee
                  </button>
                  {detail.allowedStatuses.map((value) => (
                    <button
                      className="td-secondary"
                      key={value}
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          await api(
                            base,
                            "PATCH",
                            { status: value, note },
                            detail.request.version,
                          );
                          await refresh();
                        })
                      }
                    >
                      {value.replaceAll("_", " ")}
                    </button>
                  ))}
                </div>
              </section>
              <section className="td-work-card">
                <h2>Itinerary</h2>
                {[
                  "IN_REVIEW",
                  "DRAFTED",
                  "APPROVED",
                  "CHANGES_REQUESTED",
                ].includes(detail.request.status) && (
                  <button
                    className="td-secondary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api(base + "/drafts", "POST", {
                          mode: "package",
                          trip: draft?.trip ?? detail.request.trip,
                        });
                        await refresh();
                      })
                    }
                  >
                    Create draft version
                  </button>
                )}
                {detail.itineraries.length > 0 && (
                  <ul>
                    {detail.itineraries.map((item) => (
                      <li key={item.revision}>
                        Version {item.revision} · {item.status} ·{" "}
                        {item.pricing.totalPkr === null
                          ? "On request"
                          : pkr(item.pricing.totalPkr)}
                      </li>
                    ))}
                  </ul>
                )}
                {draft?.status === "draft" && (
                  <div className="td-work-actions">
                    <button
                      className="td-secondary"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const result = await getQuote(draft.trip);
                          setPreview(result);
                          setEditor(draft.trip);
                          setDays(
                            draft.manualDays ??
                              result.plan.days.map(
                                ({ places, driveHours }) => ({
                                  places,
                                  driveHours,
                                }),
                              ),
                          );
                        })
                      }
                    >
                      Edit itinerary and pricing
                    </button>
                    <button
                      className="td-primary"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          await api(
                            base +
                              "/itineraries/" +
                              draft.revision +
                              "/approve",
                            "POST",
                            {},
                            draft.version,
                          );
                          await refresh();
                        })
                      }
                    >
                      Approve current price
                    </button>
                  </div>
                )}
                {draft && editor && preview && (
                  <form
                    className="td-work-list"
                    onSubmit={(event) => {
                      event.preventDefault();
                      run(async () => {
                        await api(
                          base + "/itineraries/" + draft.revision,
                          "PUT",
                          { trip: editor, manualDays: days },
                          draft.version,
                        );
                        await refresh();
                      });
                    }}
                  >
                    <label className="td-field">
                      Room count
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={editor.rooms}
                        onChange={(event) =>
                          setEditor({
                            ...editor,
                            rooms: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="td-field">
                      Vehicle
                      <select
                        value={editor.vehicleId ?? ""}
                        onChange={(event) =>
                          setEditor({
                            ...editor,
                            vehicleId: event.target.value || undefined,
                          })
                        }
                      >
                        <option value="">Select vehicle</option>
                        {preview.vehicles.map((vehicle) => (
                          <option value={vehicle.id} key={vehicle.id}>
                            {vehicle.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {preview.plan.days.slice(0, -1).map((day, index) => {
                      const slot =
                        editor.hotelSelections.find(
                          (slot) => slot.day === index + 1,
                        ) ??
                        preview.plan.hotelSelections.find(
                          (slot) => slot.day === index + 1,
                        );
                      return (
                        <label className="td-field" key={index}>
                          Night {index + 1}
                          <select
                            value={
                              slot ? slot.hotelId + ":" + slot.roomTypeId : ""
                            }
                            onChange={(event) => {
                              const [hotelId, roomTypeId] =
                                event.target.value.split(":");
                              const rest = editor.hotelSelections.filter(
                                (slot) => slot.day !== index + 1,
                              );
                              setEditor({
                                ...editor,
                                hotelSelections: hotelId
                                  ? [
                                      ...rest,
                                      { day: index + 1, hotelId, roomTypeId },
                                    ]
                                  : rest,
                              });
                            }}
                          >
                            <option value="">Use category default</option>
                            {preview.hotels
                              .filter(
                                (hotel) => hotel.location === day.overnight,
                              )
                              .flatMap((hotel) =>
                                hotel.roomTypes.map((room) => (
                                  <option
                                    key={hotel.id + ":" + room.id}
                                    value={hotel.id + ":" + room.id}
                                  >
                                    {hotel.name} · {room.name}
                                  </option>
                                )),
                              )}
                          </select>
                        </label>
                      );
                    })}
                    <details>
                      <summary>Edit day-by-day stops</summary>
                      {days.map((day, index) => (
                        <fieldset className="td-work-card" key={index}>
                          <legend>Day {index + 1}</legend>
                          <label className="td-field">
                            Stops
                            <select
                              multiple
                              value={day.places}
                              required
                              onChange={(event) => {
                                const places = Array.from(
                                  event.target.selectedOptions,
                                  (item) =>
                                    item.value as ManualDay["places"][number],
                                );
                                setDays((all) =>
                                  all.map((value, i) =>
                                    i === index ? { ...value, places } : value,
                                  ),
                                );
                              }}
                            >
                              {preview.editablePlaces.map((place) => (
                                <option key={place} value={place}>
                                  {m.places[place]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="td-field">
                            Estimated drive hours
                            <input
                              type="number"
                              min={0}
                              max={12}
                              step={0.5}
                              value={day.driveHours}
                              onChange={(event) => {
                                const driveHours = Number(event.target.value);
                                setDays((all) =>
                                  all.map((value, i) =>
                                    i === index
                                      ? { ...value, driveHours }
                                      : value,
                                  ),
                                );
                              }}
                            />
                          </label>
                          <label className="td-field">
                            Note for the traveller
                            <textarea
                              value={day.note ?? ""}
                              maxLength={500}
                              onChange={(event) => {
                                const note = event.target.value;
                                setDays((all) =>
                                  all.map((value, i) =>
                                    i === index ? { ...value, note } : value,
                                  ),
                                );
                              }}
                            />
                          </label>
                        </fieldset>
                      ))}
                    </details>
                    <button className="td-primary" disabled={busy}>
                      Save and reprice itinerary
                    </button>
                  </form>
                )}
              </section>
              <section className="td-work-card">
                <h2>Private trip link</h2>
                {["APPROVED", "EXPIRED"].includes(detail.request.status) && (
                  <form
                    className="td-work-list"
                    onSubmit={(event) => {
                      event.preventDefault();
                      run(async () => {
                        const result = await api<{ url: string }>(
                          base + "/shares",
                          "POST",
                          {
                            expiresInDays: expiry,
                            ...(password ? { password } : {}),
                          },
                        );
                        setShare(
                          new URL(result.url, window.location.origin).href,
                        );
                        setPassword("");
                        await refresh();
                      });
                    }}
                  >
                    <label className="td-field">
                      Expires in days
                      <input
                        type="number"
                        min={1}
                        max={30}
                        required
                        value={expiry}
                        onChange={(event) =>
                          setExpiry(Number(event.target.value))
                        }
                      />
                    </label>
                    <label className="td-field">
                      Optional password
                      <input
                        type="password"
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                    </label>
                    <button className="td-primary" disabled={busy}>
                      Create private link
                    </button>
                  </form>
                )}
                {share && (
                  <label className="td-field">
                    Copy this link now
                    <input
                      readOnly
                      value={share}
                      onFocus={(event) => event.target.select()}
                    />
                  </label>
                )}
                {detail.shares.map((link) => (
                  <div className="td-work-actions" key={link.shareId}>
                    <span>
                      {new Date(link.expiresAt * 1000).toLocaleDateString()} ·{" "}
                      {link.revokedAt ? "Revoked" : "Expires"}
                    </span>
                    {!link.revokedAt && (
                      <button
                        className="td-text-button"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await api(
                              base + "/shares/" + link.shareId,
                              "DELETE",
                            );
                            setShare("");
                            await refresh();
                          })
                        }
                      >
                        Revoke link
                      </button>
                    )}
                  </div>
                ))}
              </section>
              <section className="td-work-card">
                <h2>Activity</h2>
                <ul>
                  {detail.activity.map((entry) => (
                    <li key={entry.sk}>
                      {new Date(entry.createdAt).toLocaleString()} ·{" "}
                      {entry.event.metadata.type.replaceAll(".", " ")}{" "}
                      {entry.event.data.status}{" "}
                      {entry.note && <p>{entry.note}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      ) : (
        <section className="td-work-card">
          <h2>Approve supplier rates</h2>
          <p>
            Enter Muruj's adopted PKR rates with inclusive travel dates. Empty
            rates keep the item on request.
          </p>
          <label className="td-field">
            Catalog type
            <select
              value={catalogType}
              onChange={(event) => {
                setCatalog([]);
                setSelected(null);
                setCatalogType(event.target.value);
              }}
            >
              <option value="hotel">Hotels</option>
              <option value="vehicle">Vehicles</option>
              <option value="addon">Add-ons</option>
            </select>
          </label>
          <label className="td-field">
            Catalog item
            <select
              value={selected?.sk ?? ""}
              onChange={(event) => {
                const entry =
                  catalog.find((item) => item.sk === event.target.value) ??
                  null;
                setSelected(entry);
                setRates(
                  entry
                    ? JSON.stringify(
                        catalogType === "hotel"
                          ? {
                              rooms: entry.value.rooms?.map(
                                ({ id, maxOccupancy, rates }) => ({
                                  id,
                                  maxOccupancy,
                                  rates,
                                }),
                              ),
                            }
                          : {
                              rates: entry.value.rates,
                              ...(catalogType === "vehicle"
                                ? { originRates: entry.value.originRates ?? [] }
                                : {}),
                            },
                        null,
                        2,
                      )
                    : "",
                );
              }}
            >
              <option value="">Choose an item</option>
              {catalog.map((item) => (
                <option key={item.sk} value={item.sk}>
                  {item.value.name ?? item.value.label ?? item.value.id}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                run(async () => {
                  const result = await api<CatalogEntry>(
                    "catalog/" + catalogType + "/" + selected.value.id,
                    "PUT",
                    JSON.parse(rates),
                    selected.version ?? 0,
                  );
                  setSelected(result);
                  await loadCatalog();
                  setNotice("Approved rates saved.");
                });
              }}
            >
              <label className="td-field">
                Date ranges and room capacity
                <textarea
                  spellCheck={false}
                  rows={14}
                  value={rates}
                  onChange={(event) => setRates(event.target.value)}
                />
              </label>
              <button className="td-primary" disabled={busy}>
                Save approved rates
              </button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
