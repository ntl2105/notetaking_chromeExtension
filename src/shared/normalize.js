export const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "utm_name",
  "utm_reader",
  "utm_viz_id",
  "fbclid",
  "gclid",
  "dclid",
  "gbraid",
  "wbraid",
  "mc_cid",
  "mc_eid",
  "igshid",
  "ref",
  "ref_src"
]

export function normalizeUrl(rawUrl) {
  const url = new URL(rawUrl)
  url.hash = ""

  for (const param of TRACKING_PARAMS) {
    url.searchParams.delete(param)
  }

  url.searchParams.sort()

  if (url.pathname !== "/" && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.slice(0, -1)
  }

  return url.toString()
}

export function getDomain(rawUrl) {
  return new URL(rawUrl).hostname.replace(/^www\./, "")
}

export function nowIso() {
  return new Date().toISOString()
}

export function formatDateTime(iso) {
  if (!iso) return ""
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(iso))
}
