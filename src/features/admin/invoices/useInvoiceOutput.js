import { useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import React from 'react';
import InvoiceDocument from './InvoiceDocument';
import printCss from '../../../styles/invoice-print.css?inline';

/**
 * Printing and downloading an invoice, without ever leaving the page.
 *
 * The old buttons were <a target="_blank"> pointing at /invoice/:id/print.
 * That opened a second tab, and because the access token is deliberately held
 * in memory (never localStorage, so XSS cannot read it) the new tab began with
 * no token at all. It had to re-authenticate from the refresh cookie before it
 * could fetch anything, and any hiccup there bounced the user to the login
 * screen — from which "back" led to the invoice, which bounced again. That is
 * the download/login loop.
 *
 * Both actions now happen in the current tab, using the session that is
 * already in memory:
 *   print    — renders the sheet into a same-origin iframe and prints that
 *   download — serialises the same sheet into a self-contained .html file
 *
 * The invoice markup comes from InvoiceDocument either way, so the preview,
 * the paper and the saved file cannot drift apart.
 */

/** Render a React element to an HTML string using the DOM, synchronously. */
function renderToHtml(element) {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:820px';
  document.body.appendChild(holder);
  const root = createRoot(holder);
  try {
    flushSync(() => root.render(element));
    return holder.innerHTML;
  } finally {
    // Unmount on a later tick — React forbids unmounting during a flush.
    setTimeout(() => { root.unmount(); holder.remove(); }, 0);
  }
}

/** A complete, self-contained HTML document for one invoice. */
function invoiceDocument(invoice, { forPrint }) {
  const body = renderToHtml(React.createElement(InvoiceDocument, { invoice }));
  const title = `${invoice.number || 'Invoice'} — Next Vision Creators`;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${printCss}</style>
${forPrint ? '' : '<style>body{margin:0;background:#fff}</style>'}
</head><body class="print-shell"><div class="print-sheet">${body}</div></body></html>`;
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fileName = (invoice) =>
  `${(invoice.number || 'invoice').replace(/[^\w.-]+/g, '-')}.html`;

export function useInvoiceOutput() {
  const frameRef = useRef(null);

  /** Print without navigating: a hidden same-origin iframe holds the sheet. */
  const printInvoice = useCallback((invoice) => {
    if (!invoice) return;
    frameRef.current?.remove();

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('title', 'Invoice print frame');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(frame);
    frameRef.current = frame;

    const doc = frame.contentDocument;
    doc.open();
    doc.write(invoiceDocument(invoice, { forPrint: true }));
    doc.close();

    const go = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        // Printing blocked (rare). Fall back to saving the file instead.
        downloadInvoice(invoice);
      }
    };
    // Wait for the logo so it is not missing from the printed sheet.
    const images = Array.from(doc.images || []);
    if (images.every((i) => i.complete)) setTimeout(go, 120);
    else {
      let left = images.length;
      const done = () => { left -= 1; if (left <= 0) setTimeout(go, 60); };
      images.forEach((i) => { i.addEventListener('load', done); i.addEventListener('error', done); });
      setTimeout(go, 2500); // never hang on a stalled image
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Save the invoice as a self-contained file. Stays on the current page. */
  const downloadInvoice = useCallback((invoice) => {
    if (!invoice) return;
    const blob = new Blob([invoiceDocument(invoice, { forPrint: false })], {
      type: 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(invoice);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, []);

  return { printInvoice, downloadInvoice };
}
