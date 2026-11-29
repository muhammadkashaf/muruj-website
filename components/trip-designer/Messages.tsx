"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import en from "@/messages/trip-designer/en.json";
import ur from "@/messages/trip-designer/ur.json";
const Context = createContext({ m: en, locale: "en", toggle: () => {} });
export const useMessages = () => useContext(Context);
export function Messages({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState("en");
  return (
    <Context.Provider
      value={{
        m: locale === "ur" ? ur : en,
        locale,
        toggle: () => setLocale((l) => (l === "en" ? "ur" : "en")),
      }}
    >
      <div dir={locale === "ur" ? "rtl" : "ltr"} lang={locale}>
        {children}
      </div>
    </Context.Provider>
  );
}
