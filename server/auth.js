import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { normaliseRole, permissionsForRole, roleHasPermission } from './rbac.js';

/**
 * Authentication and authorisation.
 *
 * Design rules, in order of importance:
 *  1. There are NO fallback credentials. If the configured secrets are absent
 *     the server refuses to start rather than accepting a default password.
 *  2. Everything fails closed. A missing, malformed or expired token is a 401,
 *     never an implicit grant.
 *  3. The access token is short-lived and travels in the Authorization header.
 *     The refresh token is long-lived and travels only in an httpOnly cookie,
 *     so page scripts (and therefore XSS) cannot read it.
 */

const ACCESS_TTL = '15m';
const REFRESH_TTL_DAYS = 7;
export const REFRESH_COOKIE = 'nvc_refresh';

const isProd = process.env.NODE_ENV === 'production';

/** Reads secrets once at boot and hard-fails on anything unusable. */
export function loadSecrets() {
  const problems = [];
  const jwtSecret = process.env.JWT_SECRET;
  const refreshSecret = process.env.REFRESH_SECRET || process.env.JWT_SECRET;

  const placeholder = /replace|change-?me|development-only|your-secret|example/i;

  if (!jwtSecret || jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be set and at least 32 characters long.');
  } else if (placeholder.test(jwtSecret)) {
    problems.push('JWT_SECRET still contains a placeholder value.');
  }
  if (!refreshSecret || refreshSecret.length < 32) {
    problems.push('REFRESH_SECRET must be set and at least 32 characters long.');
  }
  if (refreshSecret === jwtSecret) {
    problems.push('REFRESH_SECRET must be different from JWT_SECRET.');
  }

  if (problems.length) {
    console.error('\n  NVC API refused to start — authentication is not configured safely:\n');
    problems.forEach((p) => console.error('    • ' + p));
    console.error('\n  Generate values with:');
    console.error("    node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"");
    console.error('\n  See .env.example.\n');
    process.exit(1);
  }

  return { jwtSecret, refreshSecret };
}

/* ------------------------------------------------------------------ tokens */

export const signAccessToken = (secret, user) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: normaliseRole(user.role),
      typ: 'access',
    },
    secret,
    { expiresIn: ACCESS_TTL }
  );

export const signRefreshToken = (secret, user, sessionId) =>
  jwt.sign({ sub: user.id, sid: sessionId, typ: 'refresh' }, secret, {
    expiresIn: `${REFRESH_TTL_DAYS}d`,
  });

export const newSessionId = () => crypto.randomUUID();

export const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/api/v1/auth',
  maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
});

/* ------------------------------------------------------------------ cookies */

/**
 * Minimal cookie reader. Avoids pulling in cookie-parser for one header.
 * Returns {} for a missing or malformed Cookie header rather than throwing.
 */
export function readCookies(req) {
  const header = req.headers?.cookie;
  if (!header || typeof header !== 'string') return {};
  const out = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    const key = part.slice(0, eq).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      out[key] = part.slice(eq + 1).trim();
    }
  }
  return out;
}

/* -------------------------------------------------------------- middleware */

const deny = (res, status, code, message) =>
  res.status(status).json({ error: { code, message } });

/**
 * Verifies the access token. Attaches req.user and req.permissions.
 * Fails closed on every error path.
 */
export function requireAuth(secret) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return deny(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    const token = header.slice(7).trim();
    if (!token) {
      return deny(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    let claims;
    try {
      claims = jwt.verify(token, secret);
    } catch (error) {
      const expired = error?.name === 'TokenExpiredError';
      return deny(
        res,
        401,
        expired ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED',
        expired ? 'Your session expired. Sign in again.' : 'Sign in to continue.'
      );
    }
    if (claims.typ !== 'access') {
      return deny(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    const role = normaliseRole(claims.role);
    if (!role) {
      return deny(res, 403, 'FORBIDDEN', 'Your account has no valid role assigned.');
    }
    req.user = { id: claims.sub, email: claims.email, name: claims.name, role };
    req.permissions = permissionsForRole(role);
    next();
  };
}

/** Requires one specific permission. Use on every protected route. */
export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return deny(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    if (!roleHasPermission(req.user.role, permission)) {
      return deny(
        res,
        403,
        'FORBIDDEN',
        `Your role (${req.user.role}) does not have permission to do this.`
      );
    }
    next();
  };
}

/** Requires any one of several permissions. */
export function requireAnyPermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) {
      return deny(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    if (permissions.some((p) => roleHasPermission(req.user.role, p))) return next();
    return deny(res, 403, 'FORBIDDEN', 'Your role does not have permission to do this.');
  };
}
