// Where the request came from. Anything unknown falls back to "contact".
export const FORM_SOURCES = ["contact", "google-listing"] as const;
export type FormSource = (typeof FORM_SOURCES)[number];

// Google Maps / Business Profile links only: full maps URLs on any Google
// country domain, Google search knowledge-panel links, and the official
// short-link hosts. Everything else is rejected, so the field can't be used
// to drop arbitrary links into our inbox.
const MAPS_SHORT_HOSTS = new Set(["maps.app.goo.gl", "g.page", "share.google"]);

// People often paste "maps.app.goo.gl/abc" without the scheme.
export function normalizeMapsUrl(value: string): string {
  const v = value.trim();
  return v && !/^https?:\/\//i.test(v) ? `https://${v}` : v;
}

export function isGoogleMapsUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  if (MAPS_SHORT_HOSTS.has(host)) return true;
  if (host === "goo.gl") return path.startsWith("/maps");
  if (host === "g.co") return path.startsWith("/kgs");
  if (/^maps\.google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return true;
  if (/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) {
    return path.startsWith("/maps") || path.startsWith("/search");
  }
  return false;
}
