export function getGaMeasurementId() {
  const raw = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
  const id = String(raw).trim();
  if (!id || id.startsWith('%') || !/^G-[A-Z0-9]+$/i.test(id)) return '';
  return id;
}

export function trackPageView(pagePath, pageTitle) {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    const gaId = getGaMeasurementId();
    if (!gaId) return;

    const path = pagePath || `${window.location.pathname}${window.location.hash}`;
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: pageTitle || document.title,
      page_location: window.location.href,
      send_to: gaId,
    });
  } catch {
    // Non-blocking analytics failure
  }
}

export function trackEvent(eventName, params = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    const gaId = getGaMeasurementId();
    if (!gaId || !eventName) return;

    window.gtag('event', eventName, {
      ...params,
      send_to: gaId,
    });
  } catch {
    // Non-blocking analytics failure
  }
}
