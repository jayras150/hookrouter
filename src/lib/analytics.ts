"use client";

type ConsentState = {
  analytics: boolean;
  marketing: boolean;
};

/** Hook aman untuk integrasi analitik di masa depan. Tidak memuat script pihak ketiga. */
export function loadAnalytics(consent: ConsentState) {
  if (!consent.analytics) return false;
  if (typeof window === "undefined") return false;

  window.dispatchEvent(new CustomEvent("hookrouter:analytics-enabled"));
  return true;
}

/** Hook aman untuk integrasi pemasaran/iklan di masa depan. */
export function loadMarketing(consent: ConsentState) {
  if (!consent.marketing) return false;
  if (typeof window === "undefined") return false;

  window.dispatchEvent(new CustomEvent("hookrouter:marketing-enabled"));
  return true;
}

export function disableOptionalTracking() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("hookrouter:optional-tracking-disabled"));
}