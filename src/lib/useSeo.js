import { useEffect } from 'react';

/**
 * Applies page metadata to the document head.
 *
 * The admin "General & SEO" tab wrote these values but nothing ever read them,
 * so editing them had no effect. This hook is what makes that tab real.
 */
const setMeta = (selector, attr, value) => {
  if (!value) return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const [, key, val] = selector.match(/\[(\w+)="([^"]+)"\]/) || [];
    if (key && val) el.setAttribute(key, val);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
};

const setLink = (rel, href) => {
  if (!href) return;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

/** A relative canonical becomes absolute; a search engine needs a full URL. */
const absolute = (href) => {
  if (!href) return typeof window !== 'undefined' ? window.location.href.split('?')[0] : '';
  if (/^https?:/.test(href)) return href;
  if (typeof window === 'undefined') return href;
  return new URL(href, window.location.origin).href;
};

export function useSeo({ title, description, image, canonical, robots, siteName, type } = {}) {
  useEffect(() => {
    const full = title && siteName && !title.includes(siteName) ? `${title} — ${siteName}` : title;
    if (full) document.title = full;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[name="robots"]', 'content', robots || 'index, follow');
    setMeta('meta[property="og:title"]', 'content', full || title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:type"]', 'content', type || 'website');
    setMeta('meta[property="og:image"]', 'content', image && absolute(image));
    setMeta('meta[property="og:url"]', 'content', absolute(canonical));
    setMeta('meta[name="twitter:card"]', 'content', image ? 'summary_large_image' : 'summary');
    setMeta('meta[name="twitter:title"]', 'content', full || title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setLink('canonical', absolute(canonical));
  }, [title, description, image, canonical, robots, siteName, type]);
}
