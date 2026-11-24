import type { Language } from "@/lib/i18n/translations";

export interface CalendarFeedUrlOptions {
  baseUrl?: string;
  language?: Language;
  token?: string;
}

export interface CalendarFeedUrls {
  httpsUrl: string;
  webcalUrl: string;
  googleCalendarUrl: string;
  appleCalendarUrl: string;
}

export function buildCalendarFeedUrls(
  options: CalendarFeedUrlOptions = {}
): CalendarFeedUrls {
  const { baseUrl = "https://we-go-valencia.vercel.app", language = "pl", token } = options;

  // Sanitize base URL
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const searchParams = new URLSearchParams();

  if (language === "en") {
    searchParams.set("lang", language);
  }

  if (token && token.trim().length > 0) {
    searchParams.set("token", token.trim());
  }

  const queryStr = searchParams.toString();
  const endpoint = `/api/export/calendar${queryStr ? `?${queryStr}` : ""}`;
  const httpsUrl = `${cleanBase}${endpoint}`;

  // Convert https:// or http:// into webcal://
  const webcalUrl = httpsUrl.replace(/^https?:\/\//i, "webcal://");

  // Google Calendar one-click add URL
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
    webcalUrl
  )}`;

  // Apple Calendar uses webcal:// directly
  const appleCalendarUrl = webcalUrl;

  return {
    httpsUrl,
    webcalUrl,
    googleCalendarUrl,
    appleCalendarUrl,
  };
}

export function verifyCalendarToken(
  token?: string | null,
  configuredToken?: string | null
): boolean {
  if (!configuredToken || configuredToken.trim().length === 0) {
    return false;
  }
  return token === configuredToken;
}
