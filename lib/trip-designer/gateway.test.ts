import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/trips/[...parts]/route";

const upstream = vi.fn<typeof fetch>();
const gateway = "https://gateway.example";
const context = (operation: string) => ({
  params: Promise.resolve({ parts: [operation] }),
});

beforeEach(() => {
  upstream.mockReset();
  upstream.mockImplementation(async () => Response.json({ ok: true }));
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("TRIP_API_BASE_URL", gateway);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Trip Designer gateway", () => {
  it("returns unavailable without a configured gateway", async () => {
    vi.stubEnv("TRIP_API_BASE_URL", "");
    const request = new NextRequest("http://localhost/api/trips/form-options");
    const response = await GET(request, context("form-options"));
    expect(response.status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each(["form-options", "hotels"])(
    "forwards %s and its query at the API root",
    async (operation) => {
      const request = new NextRequest(
        `http://localhost/api/trips/${operation}?date=2026-12-09&city=Karachi&private=value`,
      );
      await GET(request, context(operation));
      const [target] = upstream.mock.calls[0];
      expect(String(target)).toBe(
        `${gateway}/${operation}?date=2026-12-09&city=Karachi`,
      );
    },
  );

  it.each(["quote", "trip-requests"])(
    "preserves the POST body and request key for %s",
    async (operation) => {
      const body = JSON.stringify({ departureCity: "Karachi" });
      const key = "8b50ae50-6a00-4ab4-bf6b-93386a20baaf";
      const request = new NextRequest(
        `http://localhost/api/trips/${operation}`,
        {
          method: "POST",
          headers: { "idempotency-key": key },
          body,
        },
      );
      await POST(request, context(operation));
      const [target, options] = upstream.mock.calls[0];
      expect(String(target)).toBe(`${gateway}/${operation}`);
      expect(options).toMatchObject({ method: "POST", body });
      expect(new Headers(options?.headers).get("idempotency-key")).toBe(key);
      expect(upstream).toHaveBeenCalledTimes(1);
    },
  );

  it("keeps a configured stage path and returns a structured upstream error", async () => {
    vi.stubEnv("TRIP_API_BASE_URL", "https://gateway.example/dev/");
    const reply = { message: "Online enquiries are temporarily unavailable." };
    upstream.mockResolvedValueOnce(
      Response.json(reply, {
        status: 503,
        headers: { "content-type": "application/problem+json" },
      }),
    );
    const request = new NextRequest(
      "http://localhost/api/trips/trip-requests",
      {
        method: "POST",
        body: "{}",
      },
    );
    const response = await POST(request, context("trip-requests"));
    expect(String(upstream.mock.calls[0][0])).toBe(
      "https://gateway.example/dev/trip-requests",
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual(reply);
  });
});
