import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const fetchMock = vi.fn();

describe("POST /api/ingest/property", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("rejects an untrusted URL before fetching it", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({ url: "https://127.0.0.1/admin" }),
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      success: false,
      error: "Use an HTTPS URL from a supported property portal",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    "https://idealista.com.evil.test/inmueble/98234123/",
    "https://user:password@www.idealista.com/inmueble/98234123/",
    "https://www.idealista.com:8443/inmueble/98234123/",
  ])("rejects an unsafe portal-like URL before fetching it", async (url) => {
    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({ url }),
      })
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches a supported HTTPS listing URL without following redirects", async () => {
    fetchMock.mockResolvedValue(
      new Response("<title>Piso en Ruzafa</title>", { status: 200 })
    );

    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({
          url: "https://www.idealista.com/inmueble/98234123/",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://www.idealista.com/inmueble/98234123/",
      expect.objectContaining({ redirect: "error" })
    );
  });

  it("fetches a Spotahome listing URL", async () => {
    fetchMock.mockResolvedValue(new Response("<title>Room in Valencia</title>", { status: 200 }));

    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({ url: "https://www.spotahome.com/valencia/for-rent:rooms/12345" }),
      })
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("keeps pasted listing payloads local", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({
          url: "http://127.0.0.1/admin",
          rawText: "Piso en Ruzafa\n1.200 €/mes",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns controlled anti-bot guidance without persisting a remote listing", async () => {
    fetchMock.mockResolvedValue(new Response("<title>Just a moment...</title>", { status: 403 }));

    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({ url: "https://www.idealista.com/inmueble/98234123/" }),
      })
    );

    await expect(response.json()).resolves.toMatchObject({
      antiBotWarning: { isBlocked: true },
    });
  });

  it("returns controlled network guidance when a supported portal times out", async () => {
    fetchMock.mockRejectedValue(new Error("The operation was aborted"));

    const response = await POST(
      new NextRequest("http://localhost/api/ingest/property", {
        method: "POST",
        body: JSON.stringify({ url: "https://www.idealista.com/inmueble/98234123/" }),
      })
    );

    await expect(response.json()).resolves.toMatchObject({
      antiBotWarning: { isBlocked: true, provider: "network" },
    });
  });
});
