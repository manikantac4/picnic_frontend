const API_BASE = import.meta.env.VITE_API_BASE || '/api';

let csrfTokenCache = null;

function getCookie(name) {
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export async function ensureCsrfToken() {
  const existing = getCookie('csrf_token') || csrfTokenCache;
  if (existing) {
    csrfTokenCache = existing;
    return existing;
  }
  const res = await fetch(`${API_BASE}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Unable to initialize security token');
  const data = await res.json();
  csrfTokenCache = data.csrfToken;
  return csrfTokenCache;
}

async function rawRequest(path, options = {}, retryRefresh = true) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = await ensureCsrfToken();
    headers['X-CSRF-Token'] = token;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });

  if (res.status === 401 && retryRefresh && !path.startsWith('/auth/login') && !path.startsWith('/auth/refresh')) {
    const refreshToken = await ensureCsrfToken();
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': refreshToken },
    });
    if (refreshRes.ok) {
      return rawRequest(path, options, false);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    if (!res.ok) throw new Error('Export failed');
    return res.text();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }

  return data;
}

export const api = {
  get: (path) => rawRequest(path, { method: 'GET' }),
  post: (path, body) => rawRequest(path, { method: 'POST', body }),
  patch: (path, body) => rawRequest(path, { method: 'PATCH', body }),
  del: (path) => rawRequest(path, { method: 'DELETE' }),
};

export function formatMoney(amount, symbol = '₹') {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}
