/**
 * The single HTTP client for the whole app.
 *
 * Responsibilities that used to be scattered across 26 inline fetch calls:
 *  - one base URL
 *  - the access token, held in memory (never localStorage, so XSS cannot read it)
 *  - silent refresh via the httpOnly cookie when a call returns 401
 *  - request timeouts
 *  - one error shape, so callers can always show a real message
 *
 * Nothing here swallows an error. Every failure throws an ApiError with a
 * message that is safe to show a user.
 */

const BASE = import.meta.env.VITE_API_URL || '';
const TIMEOUT = 15000;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK', fields = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
  get isOffline() { return this.status === 0; }
  get isAuth() { return this.status === 401; }
  get isForbidden() { return this.status === 403; }
}

/* ------------------------------------------------------------ token state */

let accessToken = null;
let currentUser = null;
let permissions = [];
const listeners = new Set();

const emit = () => listeners.forEach((fn) => fn({ user: currentUser, permissions }));

export const onAuthChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const getUser = () => currentUser;
export const getPermissions = () => permissions;
export const hasPermission = (p) => permissions.includes(p);

export function setSession(payload) {
  accessToken = payload?.accessToken ?? null;
  currentUser = payload?.user ?? null;
  permissions = payload?.permissions ?? [];
  emit();
}

export function clearSession() {
  accessToken = null;
  currentUser = null;
  permissions = [];
  emit();
}

/* ------------------------------------------------------------- transport */

/**
 * A readable message for responses that carry no JSON error body.
 *
 * 502/503/504 almost always mean the API process is not running — during
 * development the Vite proxy returns an HTML error page, which used to surface
 * as the meaningless "Request failed (502)". Say what to actually do about it.
 */
function describeStatus(status) {
  if (status === 502 || status === 503 || status === 504) {
    return 'The API server is not responding. If you are running locally, start it with "npm run api" in a second terminal.';
  }
  if (status === 404) return 'That endpoint was not found on the server.';
  if (status === 413) return 'That upload is too large.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'The server hit an unexpected error. Please try again.';
  return `Request failed (${status}).`;
}

async function raw(pathname, options = {}) {
  const { method = 'GET', body, headers = {}, token, signal, isForm } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

  const finalHeaders = { ...headers };
  if (!isForm && body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  const bearer = token === undefined ? accessToken : token;
  if (bearer) finalHeaders.Authorization = `Bearer ${bearer}`;

  let response;
  try {
    response = await fetch(`${BASE}${pathname}`, {
      method,
      headers: finalHeaders,
      credentials: 'include',
      signal: controller.signal,
      body: body === undefined ? undefined : (isForm ? body : JSON.stringify(body)),
    });
  } catch (error) {
    clearTimeout(timer);
    throw new ApiError(
      error.name === 'AbortError'
        ? 'The server took too long to respond. Check your connection and try again.'
        : 'Could not reach the server. Check your connection and try again.',
      { status: 0, code: 'NETWORK' }
    );
  }
  clearTimeout(timer);

  if (response.status === 204) return null;
  if (options.binary && response.ok) return response.blob();

  let payload = null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const err = payload?.error;
    throw new ApiError(err?.message || describeStatus(response.status), {
      status: response.status,
      code: err?.code || 'HTTP_ERROR',
      fields: err?.fields || null,
    });
  }
  // Static hosts can rewrite unknown /api paths to index.html with HTTP 200.
  // Treat that as an unavailable API instead of accepting an empty login
  // response and redirecting the user back into a sign-in loop.
  if (!type.includes('application/json') || payload === null) {
    throw new ApiError('The site API is unavailable. Contact the site administrator to check the API deployment.', {
      status: 0,
      code: 'INVALID_RESPONSE',
    });
  }
  // Callers that need pagination ask for the whole envelope; everyone else
  // gets the unwrapped payload, which is what almost every call site wants.
  if (options?.envelope) return { data: payload?.data ?? payload, meta: payload?.meta ?? null };
  return payload?.data ?? payload;
}

/** Exchanges the httpOnly refresh cookie for a fresh access token. */
export async function refresh() {
  try {
    const data = await raw('/api/v1/auth/refresh', { method: 'POST', token: null });
    setSession(data);
    return data;
  } catch (error) {
    clearSession();
    throw error;
  }
}

let refreshInFlight = null;

/** Main entry point. Retries once through refresh() on a 401. */
async function request(pathname, options = {}) {
  try {
    return await raw(pathname, options);
  } catch (error) {
    const retryable = error instanceof ApiError && error.status === 401 && !options._retried;
    if (!retryable) throw error;
    try {
      refreshInFlight = refreshInFlight || refresh().finally(() => { refreshInFlight = null; });
      await refreshInFlight;
    } catch {
      throw error; // refresh failed — surface the original 401
    }
    return raw(pathname, { ...options, _retried: true });
  }
}

export const api = {
  get: (p, o) => request(p, { ...o, method: 'GET' }),
  post: (p, body, o) => request(p, { ...o, method: 'POST', body }),
  put: (p, body, o) => request(p, { ...o, method: 'PUT', body }),
  del: (p, o) => request(p, { ...o, method: 'DELETE' }),
  upload: (p, formData, o) => request(p, { ...o, method: 'POST', body: formData, isForm: true }),
  blob: (p, o) => request(p, { ...o, binary: true }),

  /**
   * GET a paginated collection. Returns `{ data, meta }` rather than just the
   * rows, so a table can render "showing 1-50 of 214".
   */
  list: (p, params = {}, o) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    ).toString();
    return request(`${p}${qs ? `?${qs}` : ''}`, { ...o, method: 'GET', envelope: true });
  },
};

/* ------------------------------------------------------------------ auth */

export const auth = {
  login: async (email, password) => {
    const data = await raw('/api/v1/auth/login', {
      method: 'POST', token: null, body: { email, password },
    });
    setSession(data);
    return data;
  },
  logout: async () => {
    try { await raw('/api/v1/auth/logout', { method: 'POST', token: null }); }
    finally { clearSession(); }
  },
  me: () => api.get('/api/v1/auth/me'),
  restore: refresh,
};
