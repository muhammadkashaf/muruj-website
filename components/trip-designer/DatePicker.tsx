"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { displayDate, localToday } from "@/lib/trip-designer/schema";
import { useMessages } from "./Messages";
export default function DatePicker({
  start,
  end,
  onChange,
  single = false,
}: {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  single?: boolean;
}) {
  const { m } = useMessages();
  const [month, setMonth] = useState(
    () => new Date((start || localToday()) + "T12:00:00"),
  );
  const [selectingEnd, setSelectingEnd] = useState(false);
  const year = month.getFullYear(),
    mon = month.getMonth();
  const offset = (new Date(year, mon, 1).getDay() + 6) % 7;
  const length = new Date(year, mon + 1, 0).getDate();
  const today = localToday();
  function choose(value: string) {
    if (single) {
      onChange(value, "");
      return;
    }
    if (!selectingEnd || value <= start) {
      onChange(value, "");
      setSelectingEnd(true);
    } else {
      onChange(start, value);
      setSelectingEnd(false);
    }
  }
  return (
    <div className="td-calendar">
      <div className="td-date-values">
        <button
          type="button"
          onClick={() => setSelectingEnd(false)}
          aria-pressed={!selectingEnd}
        >
          <span>{single ? m.flow.startDate : m.start}</span>
          <strong>{start ? displayDate(start) : m.dateFormat}</strong>
        </button>
        {!single && (
          <button
            type="button"
            onClick={() => setSelectingEnd(true)}
            aria-pressed={selectingEnd}
          >
            <span>{m.end}</span>
            <strong>{end ? displayDate(end) : m.dateFormat}</strong>
          </button>
        )}
      </div>
      <p className="td-small" aria-live="polite">
        {single
          ? m.flow.dateHint
          : `${selectingEnd ? m.end : m.start} · ${m.datesHint}`}
      </p>
      <div className="td-month">
        <button
          type="button"
          className="td-icon-button"
          aria-label={m.prevMonth}
          onClick={() => setMonth(new Date(year, mon - 1, 1))}
        >
          <ChevronLeft size={18} />
        </button>
        <strong aria-live="polite">
          {m.months[mon]} {year}
        </strong>
        <button
          type="button"
          className="td-icon-button"
          aria-label={m.nextMonth}
          onClick={() => setMonth(new Date(year, mon + 1, 1))}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="td-calendar-grid">
        {m.weekdays.map((d, i) => (
          <span key={i} className="td-weekday" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const value = `${year}-${String(mon + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
          const disabled =
            value < today ||
            (selectingEnd &&
              !!start &&
              value >
                new Date(Date.parse(start) + 30 * 86400000)
                  .toISOString()
                  .slice(0, 10));
          return (
            <button
              type="button"
              key={value}
              disabled={disabled}
              aria-label={`${i + 1} ${m.months[mon]} ${year}`}
              aria-pressed={value === start || value === end}
              className={`td-date ${value === start || value === end ? "td-date-selected" : ""} ${value > start && value < end ? "td-date-between" : ""}`}
              onClick={() => choose(value)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
