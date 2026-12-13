const STORAGE_KEY = 'nvc_cookie_consent';
const PUBLIC_PATHS = new Set([
  '/', '/services', '/services/branded-merchandise', '/branded-merchandise',
  '/services/business-management-systems', '/services/bms', '/bms', '/courses',
  '/case-studies', '/team', '/blog', '/estimate', '/request-estimate', '/booking',
  '/book', '/privacy', '/privacy-policy', '/terms', '/terms-of-service',
  '/refund-policy', '/refunds', '/cookie-policy', '/licenses', '/attributions',
]);
const SAFE_ANCHORS = new Set([
  '', '#home', '#about', '#services', '#courses', '#pricing', '#portfolio', '#contact',
  '#faq', '#main-content', '#cookie-preferences', '#data-deletion-request',
]);
const CONVERSIONS = new Set(['contact_submitted', 'booking_submitted']);

let activeTracking;
let google;
let pixel;
let lastGooglePage;
let lastMetaPage;
let reloading = false;

function getConsent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))?.categories || {};
  } catch {
    return {};
  }
}

function safePage() {
  const { pathname, search, hash, origin } = window.location;
  // Vendor SDKs can read the live document URL. Only load on known static
  // routes with no query string or unrecognized fragment.
  if (!PUBLIC_PATHS.has(pathname) || search || !SAFE_ANCHORS.has(hash)) return null;
  return { page_path: pathname, page_location: origin + pathname, page_referrer: '', page_title: pathname };
}

function validId(value, pattern) {
  const id = typeof value === 'string' ? value.trim() : '';
  return pattern.test(id) ? id : '';
}

export function updateTrackingConfig(config) {
  const env = import.meta.env;
  activeTracking = {
    ga: validId(config?.googleAnalyticsId ?? env.VITE_GA_MEASUREMENT_ID, /^G-[A-Z0-9]+$/),
    gtm: validId(config?.googleTagManagerId ?? env.VITE_GTM_ID, /^GTM-[A-Z0-9]+$/),
    meta: validId(config?.metaPixelId ?? env.VITE_META_PIXEL_ID, /^\d{5,20}$/),
  };
  const token = config?.googleSearchConsoleVerification;
  if (safePage() && token) {
    const meta = document.querySelector('meta[name="google-site-verification"]') || document.createElement('meta');
    meta.name = 'google-site-verification';
    meta.content = token;
    document.head.appendChild(meta);
  }
  trackPageView();
}

function loadScript(url) {
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = url;
  document.head.appendChild(script);
}

function loadGoogle(id, page) {
  const layer = window.dataLayer = window.dataLayer || [];
  window.gtag = function () { layer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  if (id === activeTracking.gtm) {
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=' + id);
  } else {
    window.gtag('js', new Date());
    window.gtag('config', id, {
      ...page,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + id);
  }
  google = id;
}

function loadMeta(id) {
  const fbq = function () {
    if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
    else fbq.queue.push(arguments);
  };
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.disablePushState = true;
  window.fbq = window._fbq = fbq;
  fbq('set', 'autoConfig', false, id);
  fbq('init', id);
  loadScript('https://connect.facebook.net/en_US/fbevents.js');
  pixel = id;
}

function sync() {
  if (reloading || !activeTracking) return null;
  const page = safePage();
  const consent = getConsent();
  // GTM owns Google delivery when configured. Never run direct GA4 alongside it.
  const googleId = page && consent.analytics === true && (activeTracking.gtm || activeTracking.ga);
  const pixelId = page && consent.marketing === true && activeTracking.meta;

  if ((google && google !== googleId) || (pixel && pixel !== pixelId)) {
    if (google && google !== googleId) {
      window['ga-disable-' + google] = true;
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    if (pixel && pixel !== pixelId) window.fbq('consent', 'revoke');
    // Removing a script element does not unload an SDK or its listeners.
    reloading = true;
    window.location.reload();
    return null;
  }
  if (googleId && !google) loadGoogle(googleId, page);
  if (pixelId && !pixel) loadMeta(pixelId);
  return page;
}

function sendGoogle(name, page) {
  if (!google) return;
  if (google.startsWith('GTM-')) {
    window.dataLayer.push({ ...page, event: name === 'page_view' ? 'virtual_page_view' : name });
  } else {
    window.gtag('event', name, { ...page, send_to: google });
  }
}

export function trackPageView() {
  const page = sync();
  if (!page) return;
  if (google && lastGooglePage !== page.page_path) {
    lastGooglePage = page.page_path;
    sendGoogle('page_view', page);
  }
  if (pixel && lastMetaPage !== page.page_path) {
    lastMetaPage = page.page_path;
    window.fbq('track', 'PageView');
  }
}

export function trackConversion(name) {
  if (!CONVERSIONS.has(name)) return;
  try {
    const page = sync();
    if (!page) return;
    sendGoogle(name, page);
    if (pixel) window.fbq('trackCustom', name);
  } catch { /* A tracking error cannot turn a saved submission into a failure. */ }
}

window.addEventListener('nvc:cookie-consent-updated', trackPageView);
window.addEventListener('hashchange', trackPageView);
window.addEventListener('pageshow', trackPageView);
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) trackPageView();
});
