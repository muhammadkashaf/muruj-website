import { NextRequest } from "next/server";

const operations = new Map([
  ["form-options", "GET"],
  ["hotels", "GET"],
  ["quote", "POST"],
  ["trip-requests", "POST"],
]);
const error = (message: string, status: number) =>
  Response.json(
    { message },
    { status, headers: { "cache-control": "no-store" } },
  );

async function forward(
  request: NextRequest,
  { params }: { params: Promise<{ parts: string[] }> },
) {
  const { parts } = await params;
  const [operation] = parts;
  const workflow =
    (operation === "admin" || operation === "shares") &&
    parts.length > 1 &&
    parts.length <= 6 &&
    parts.every((part) => /^[A-Za-z0-9_-]{1,100}$/.test(part));
  if (
    !workflow &&
    (parts.length !== 1 || operations.get(operation) !== request.method)
  )
    return error("Not found.", 404);
  const apiBase = process.env.TRIP_API_BASE_URL?.trim();
  if (!apiBase) return error("Trip Designer is temporarily unavailable.", 503);
  try {
    const url = new URL(apiBase);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return error("Trip Designer is temporarily unavailable.", 503);
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/${parts.join("/")}`;
    for (const key of [
      "date",
      "city",
      "status",
      "limit",
      "cursor",
      "hotelId",
      "endDate",
      "rooms",
      "guests",
    ]) {
      const value = request.nextUrl.searchParams.get(key);
      if (value !== null) url.searchParams.set(key, value);
    }
    const headers = new Headers({
      accept: "application/json, application/problem+json",
    });
    const id = request.headers.get("idempotency-key");
    if (id) headers.set("idempotency-key", id);
    for (const key of ["if-match", "authorization", "x-share-proof"]) {
      const value = request.headers.get(key);
      if (workflow && value) headers.set(key, value);
    }
    let body: string | undefined;
    if (["POST", "PUT", "PATCH"].includes(request.method)) {
      headers.set("content-type", "application/json");
      const reader = request.body?.getReader();
      const decoder = new TextDecoder();
      body = "";
      let bytes = 0;
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > 32768) {
            await reader.cancel();
            return error("Request is too large.", 413);
          }
          body += decoder.decode(value, { stream: true });
        }
        body += decoder.decode();
      }
    }
    const upstream = await fetch(url, {
      method: request.method,
      headers,
      body,
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(25000)]),
      cache: "no-store",
    });
    const type = upstream.headers.get("content-type") ?? "";
    if (
      !/^application\/(json|problem\+json)\b/i.test(type) ||
      (upstream.status >= 500 &&
        !(
          upstream.status === 503 && /^application\/problem\+json\b/i.test(type)
        ))
    )
      return error("Trip Designer is temporarily unavailable.", 503);
    const responseHeaders = new Headers({
      "content-type": type,
      "cache-control": "no-store",
    });
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) responseHeaders.set("retry-after", retryAfter);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return error("Trip Designer is temporarily unavailable.", 503);
  }
}
export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
