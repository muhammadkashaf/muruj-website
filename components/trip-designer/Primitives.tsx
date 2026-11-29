"use client";
import Image from "next/image";
import { Minus, Plus, X, BedDouble, MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useMessages } from "./Messages";
export function Counter({
  label,
  hint,
  value,
  min = 0,
  max = 30,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="td-counter-row">
      <div>
        <strong>{label}</strong>
        {hint && <p className="td-small">{hint}</p>}
      </div>
      <div className="td-counter">
        <button
          type="button"
          aria-label={`${label} −`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Minus size={16} />
        </button>
        <output aria-label={label} aria-live="polite">
          {value}
        </output>
        <button
          type="button"
          aria-label={`${label} +`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
export function Photo({
  src,
  alt,
  className = "",
  priority = false,
  place = false,
  caption,
  sizes = "(max-width: 700px) 90vw, 420px",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
  place?: boolean;
  caption?: string;
  sizes?: string;
}) {
  const { m } = useMessages();
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div className={`td-photo ${className}`}>
      {src && failed !== src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="td-image"
          priority={priority}
          onError={() => setFailed(src)}
        />
      ) : (
        <div
          className="td-placeholder"
          role="img"
          aria-label={`${alt}: ${place ? m.placePhotoPending : m.photoPending}`}
        >
          {place ? <MapPin size={25} /> : <BedDouble size={25} />}
          <span>{place ? m.placePhotoPending : m.photoPending}</span>
        </div>
      )}
      {caption && src && failed !== src && (
        <span className="td-photo-caption">{caption}</span>
      )}
    </div>
  );
}
export function Sheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { m } = useMessages();
  useEffect(() => {
    const el = ref.current;
    const previous = document.activeElement as HTMLElement;
    el?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="td-sheet"
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.target === e.currentTarget &&
          (e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom)
        )
          onClose();
      }}
    >
      <div className="td-sheet-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          className="td-icon-button"
          onClick={onClose}
          aria-label={m.close}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export const pkr = (n: number) =>
  `PKR ${new Intl.NumberFormat("en-PK").format(n)}`;
