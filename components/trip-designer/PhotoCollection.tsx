"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Photo, Sheet } from "./Primitives";
import { tripImages } from "@/config/trip-images";
import { useMessages } from "./Messages";
type SourceImage = (typeof tripImages)[number];
export default function PhotoCollection() {
  const { m } = useMessages();
  const c = m.catalog;
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SourceImage | null>(null);
  const matches = useMemo(
    () =>
      tripImages.filter(
        (i) =>
          (!kind || i.kinds.some((value) => value === kind)) &&
          i.label.toLowerCase().includes(query.toLowerCase().trim()),
      ),
    [kind, query],
  );
  const pages = Math.max(1, Math.ceil(matches.length / 24));
  const label = (item: SourceImage) =>
    /^(img|dsc|screenshot|whatsapp|untitled|image\d)/i.test(item.label)
      ? c.travelPhoto
      : item.label;
  return (
    <main className="td-wrap td-hotel-collection">
      <div className="td-collection-intro">
        <div>
          <span className="td-eyebrow">{c.photos}</span>
          <h1>{c.galleryTitle}</h1>
          <p>{c.galleryIntro}</p>
        </div>
        <Link className="td-secondary" href="/trip-designer/hotels">
          {c.browse}
        </Link>
      </div>
      <div className="td-photo-filters">
        <label className="td-field">
          {c.searchPhotos}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <div className="td-chips">
          {[
            ["", c.allPhotos],
            ["hotel", c.hotelPhotos],
            ["destination", c.destinations],
          ].map(([value, text]) => (
            <button
              type="button"
              key={value}
              aria-pressed={kind === value}
              onClick={() => {
                setKind(value);
                setPage(1);
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
      {!matches.length ? (
        <p className="td-collection-empty">{c.noPhotos}</p>
      ) : (
        <>
          <p className="td-small" role="status">
            {matches.length} {c.allPhotos.toLowerCase()}
          </p>
          <div className="td-photo-library">
            {matches.slice((page - 1) * 24, page * 24).map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelected(item)}
                aria-label={`${c.view}: ${label(item)}`}
              >
                <Photo src={item.local} alt={label(item)} />
                <span>{label(item)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {matches.length > 24 && (
        <nav className="td-pagination" aria-label={c.page}>
          <button
            className="td-secondary"
            disabled={page <= 1}
            onClick={() => setPage((n) => n - 1)}
          >
            {c.previous}
          </button>
          <span>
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
      {selected && (
        <Sheet title={label(selected)} onClose={() => setSelected(null)}>
          <div className="td-gallery-lightbox">
            <Photo
              src={selected.local}
              alt={label(selected)}
              sizes="(max-width: 700px) 95vw, 700px"
            />
            {selected.sourceUrl && (
              <p className="td-small">
                <a href={selected.sourceUrl} target="_blank" rel="noreferrer">
                  {selected.credit ?? c.source}
                </a>
                {selected.licenseUrl && (
                  <>
                    {" · "}
                    <a href={selected.licenseUrl}>{selected.license}</a>
                    {" · "}
                    {selected.changes}
                  </>
                )}
              </p>
            )}
          </div>
        </Sheet>
      )}
    </main>
  );
}
