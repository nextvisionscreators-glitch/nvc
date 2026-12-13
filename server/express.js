/**
 * Server / Express Configuration & CSP Hardening
 *
 * Provides Express middleware configuration with per-request dynamic cryptographic
 * nonce generation for Content Security Policy (CSP), strictly removing 'unsafe-inline'
 * from script-src and injecting the nonce into served HTML script tags.
 */

import crypto from 'node:crypto';
import helmet from 'helmet';

/**
 * Attaches a unique cryptographic nonce to res.locals for each HTTP request.
 */
export function cspNonceMiddleware(req, res, next) {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
}

/**
 * Creates and returns configured Helmet middleware with strict CSP directives
 * eliminating 'unsafe-inline' from script-src.
 */
export function createHelmetMiddleware(isProd = false) {
  return helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        // Nonce-based script execution — completely removes 'unsafe-inline'
        scriptSrc: [
          "'self'",
          (req, res) => `'nonce-${res.locals.cspNonce}'`,
          'https://cdnjs.cloudflare.com'
        ],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'https://api.emailjs.com', 'https://script.google.com'],
        frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.google.com'],
        frameAncestors: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
  });
}

/**
 * Injects the per-request nonce into all un-nonced script tags in the provided HTML string.
 */
export function injectCspNonce(html, nonce) {
  if (!html || !nonce) return html;
  return html.replace(/<script(?![^>]*nonce=)/gi, `<script nonce="${nonce}"`);
}

export default {
  cspNonceMiddleware,
  createHelmetMiddleware,
  injectCspNonce,
};
