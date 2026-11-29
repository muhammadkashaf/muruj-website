"use client";
import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { contactSchema, type Trip } from "@/lib/trip-designer/schema";
import { TripApiError } from "@/lib/trip-designer/api";
import {
  submitRequest,
  whatsappMessage,
  type Receipt,
} from "@/lib/trip-designer/submit";
import { whatsappUrl } from "@/lib/trip-designer/whatsapp";
import RequestVerification from "./RequestVerification";
import { track } from "@/lib/trip-designer/analytics";
import { Sheet, pkr } from "./Primitives";
import { useMessages } from "./Messages";
export function RequestSheet({
  trip,
  link,
  onClose,
  reservationTotalPkr,
  onRefresh,
}: {
  trip: Trip;
  link: string;
  onClose: () => void;
  reservationTotalPkr?: number;
  onRefresh?: () => void;
}) {
  const { m } = useMessages();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    contactOk: false,
    notes: "",
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [priceChanged, setPriceChanged] = useState(false);
  const reserving = reservationTotalPkr !== undefined;
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const guard = useRef(false);
  const idempotency = useRef("");
  const siteKey = process.env.NEXT_PUBLIC_TRIP_TURNSTILE_SITE_KEY;
  const [captchaToken, setCaptchaToken] = useState("");
  const [challenge, setChallenge] = useState(0);
  const fingerprint = useRef("");
  const fallbackContact = contactSchema.safeParse(form);
  const fallback = fallbackContact.success
    ? whatsappUrl(whatsappMessage(trip, fallbackContact.data, link))
    : "";
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (guard.current || priceChanged) return;
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
        ),
      );
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    guard.current = true;
    setBusy(true);
    setErrors({});
    setFailure("");
    const input = JSON.stringify(parsed.data);
    if (fingerprint.current !== input) {
      fingerprint.current = input;
      idempotency.current = crypto.randomUUID();
    }
    try {
      const result = await submitRequest(
        trip,
        parsed.data,
        idempotency.current,
        captchaToken,
        reservationTotalPkr,
      );
      setReceipt(result);
      track("request_submitted", { mode: "api" });
    } catch (error) {
      track("submit_error", { type: "api" });
      setFailure(error instanceof Error ? error.message : m.errors.submit);
      if (reserving && error instanceof TripApiError && error.status === 409)
        setPriceChanged(true);
      setCaptchaToken("");
      setChallenge((n) => n + 1);
      requestAnimationFrame(() => summary.current?.focus());
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <Sheet
      title={
        receipt
          ? m.successTitle
          : reserving
            ? m.catalog.reserve
            : m.contactTitle
      }
      onClose={onClose}
    >
      {receipt ? (
        <div className="td-success">
          <CheckCircle2 size={46} />
          <p>{receipt.next.message}</p>
          {receipt.requestId && (
            <p>
              {m.requestId}: <strong>{receipt.requestId}</strong>
            </p>
          )}
          <a
            className="td-primary"
            href={receipt.next.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp_click", { source: "confirmation" })}
          >
            {m.whatsappContinue}
          </a>
          <button className="td-secondary" onClick={onClose}>
            {m.returnPlan}
          </button>
        </div>
      ) : (
        <form onSubmit={send} noValidate>
          <p className="td-lead">
            {reserving ? m.catalog.reserveIntro : m.contactIntro}
          </p>
          {reserving && (
            <p className="td-small">
              <strong>{pkr(reservationTotalPkr)}</strong> ·{" "}
              {m.catalog.packageEstimate}
            </p>
          )}
          {(Object.keys(errors).length > 0 || failure) && (
            <div ref={summary} role="alert" tabIndex={-1} className="td-error">
              <strong>{m.errors.summary}</strong>
              {Object.entries(errors).map(([key, value]) => (
                <p key={key}>
                  <a href={`#contact-${key}`}>{value}</a>
                </p>
              ))}
              {failure && <p>{failure}</p>}
            </div>
          )}
          {(["name", "phone", "email"] as const).map((key) => (
            <label className="td-field" key={key} htmlFor={`contact-${key}`}>
              {key === "name"
                ? m.contactName
                : key === "phone"
                  ? m.phone
                  : m.email}
              <input
                id={`contact-${key}`}
                type={
                  key === "email" ? "email" : key === "phone" ? "tel" : "text"
                }
                inputMode={key === "phone" ? "tel" : undefined}
                dir={key === "phone" ? "ltr" : undefined}
                autoComplete={key === "phone" ? "tel" : key}
                placeholder={key === "phone" ? m.phonePlaceholder : undefined}
                maxLength={key === "name" ? 100 : 150}
                value={form[key]}
                aria-invalid={!!errors[key]}
                aria-describedby={errors[key] ? `error-${key}` : undefined}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [key]: e.target.value }))
                }
              />
              {errors[key] && (
                <span className="td-field-error" id={`error-${key}`}>
                  {errors[key]}
                </span>
              )}
            </label>
          ))}
          <label className="td-field">
            {m.notes}
            <textarea
              maxLength={2000}
              value={form.notes}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
            />
          </label>
          <div className="td-honeypot" aria-hidden="true">
            <label>
              {m.honeypot}
              <input
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) =>
                  setForm((f) => ({ ...f, website: e.target.value }))
                }
              />
            </label>
          </div>
          <label className="td-check" htmlFor="contact-contactOk">
            <input
              id="contact-contactOk"
              type="checkbox"
              checked={form.contactOk}
              aria-invalid={!!errors.contactOk}
              aria-describedby={
                errors.contactOk ? "error-contactOk" : undefined
              }
              onChange={(e) =>
                setForm((f) => ({ ...f, contactOk: e.target.checked }))
              }
            />
            <span>{m.consent}</span>
          </label>
          {errors.contactOk && (
            <p className="td-field-error" id="error-contactOk">
              {errors.contactOk}
            </p>
          )}
          <p className="td-small">{m.privacy}</p>
          {siteKey && (
            <RequestVerification
              key={challenge}
              siteKey={siteKey}
              onToken={setCaptchaToken}
            />
          )}
          <button
            className="td-primary td-full"
            type="submit"
            disabled={busy || priceChanged || (!!siteKey && !captchaToken)}
          >
            {busy
              ? m.sending
              : failure
                ? m.retry
                : reserving
                  ? m.catalog.sendReservation
                  : m.send}
          </button>
          {priceChanged && onRefresh && (
            <button
              type="button"
              className="td-secondary td-full"
              onClick={onRefresh}
            >
              {m.catalog.refreshPrice}
            </button>
          )}
          {!reserving && failure && fallback && (
            <a
              className="td-secondary td-full"
              href={fallback}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { source: "fallback" })}
            >
              {m.whatsappContinue}
            </a>
          )}
        </form>
      )}
    </Sheet>
  );
}
