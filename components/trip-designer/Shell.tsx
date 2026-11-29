"use client";
import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Mountain, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Messages, useMessages } from "./Messages";
import { track } from "@/lib/trip-designer/analytics";
import { whatsappUrl } from "@/lib/trip-designer/whatsapp";
export function Shell({ children }: { children: ReactNode }) {
  return (
    <Messages>
      <ShellContent>{children}</ShellContent>
    </Messages>
  );
}
function ShellContent({ children }: { children: ReactNode }) {
  const { m, locale, toggle } = useMessages();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return (
    <div className="td-root">
      <header className="td-header">
        <div className="td-wrap td-header-inner">
          <Link href="/" aria-label={m.home}>
            <Image
              src="/images/muruj-logo.png"
              alt={m.brand}
              width={113}
              height={40}
              priority
            />
          </Link>
          <span className="td-header-label">
            <Mountain size={17} />
            {m.name}
          </span>
          <div className="td-header-actions">
            <Link href="/trip-designer/hotels" className="td-header-link">
              {m.catalog.hotels}
            </Link>
            {process.env.NEXT_PUBLIC_TRIP_DESIGNER_UR === "true" && (
              <button
                className="td-header-link"
                onClick={toggle}
                aria-label={m.language}
              >
                {locale === "en" ? "اردو" : "EN"}
              </button>
            )}
            <Link href="/" className="td-header-link td-home-link">
              {m.home}
            </Link>
            <a
              className="td-header-link td-header-help"
              aria-label={m.help}
              href={whatsappUrl(m.help)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { source: "mobile-help" })}
            >
              {m.flow.mobileHelp}
              <MessageCircle size={16} />
            </a>
          </div>
        </div>
      </header>
      {offline && (
        <div className="td-banner" role="status">
          {m.offline}
        </div>
      )}
      {locale === "ur" && <div className="td-banner">{m.urDraft}</div>}
      {children}
      <footer className="td-footer td-wrap">
        <span>
          <ShieldCheck size={17} />
          {m.planNote}
        </span>
        <a
          href={whatsappUrl(m.help)}
          onClick={() => track("whatsapp_click", { source: "help" })}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={17} />
          {m.help}
        </a>
      </footer>
    </div>
  );
}
