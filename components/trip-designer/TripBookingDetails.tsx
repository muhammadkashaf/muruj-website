"use client";

import { Check, ChevronDown, Lightbulb, X } from "lucide-react";
import { useMessages } from "./Messages";

export function PackageInclusions() {
  const { m } = useMessages();
  return (
    <section
      className="td-package-scope"
      aria-label={m.bookingDetails.scopeLabel}
    >
      <p className="td-small">{m.inclusionsNote}</p>
      <div className="td-scope-grid">
        <div className="td-scope-card td-scope-included">
          <h2>{m.included}</h2>
          <ul>
            {m.includedItems.map((item) => (
              <li key={item}>
                <Check size={17} aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="td-scope-card td-scope-excluded">
          <h2>{m.excluded}</h2>
          <ul>
            {m.excludedItems.map((item) => (
              <li key={item}>
                <X size={17} aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function TripBookingDetails({ canEditStay }: { canEditStay: boolean }) {
  const { m } = useMessages();
  const details = m.bookingDetails;
  return (
    <div className="td-booking-details">
      <details className="td-booking-terms">
        <summary>
          {details.termsTitle}
          <ChevronDown size={18} aria-hidden />
        </summary>
        <div
          className="td-booking-terms-body"
          role="region"
          aria-label={details.termsTitle}
          tabIndex={0}
        >
          <p>{details.intro}</p>
          {details.sections.map(({ title, items }) => (
            <section key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
      {canEditStay && (
        <aside className="td-booking-tip">
          <Lightbulb size={19} aria-hidden />
          <p>
            <strong>{details.tipLabel}</strong> {details.tip}
          </p>
        </aside>
      )}
    </div>
  );
}
