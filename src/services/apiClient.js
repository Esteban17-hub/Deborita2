const TOKEN_STORAGE_KEY = 'deborita_token';
const SESSION_STORAGE_KEY = 'deborita_session';

let inMemoryToken = '';

export function getAuthToken() {
  if (inMemoryToken) return inMemoryToken;
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAuthSession({ token, user, remember = true }) {
  inMemoryToken = token || '';
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token || '');
    if (remember) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token || '');
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
        congregation: user.congregation,
        congregationId: user.congregationId,
        username: user.username,
        role: user.role,
        committeeId: user.committeeId || null
      }));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch (_) {}
}

export function clearAuthSession() {
  inMemoryToken = '';
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (_) {}
}

async function parseApiResponse(res) {
  let data = {};
  try {
    data = await res.json();
  } catch (_) {}

  if (!res.ok) {
    const err = new Error(data.error || `Error de servidor (${res.status})`);
    err.status = res.status;
    err.code = data.code || '';
    throw err;
  }
  return data;
}

export async function fetchLoginOptions() {
  const res = await fetch('/api/auth?action=options', {
    method: 'GET',
    headers: { 'Accept': 'application/json' }
  });
  return parseApiResponse(res);
}

export async function loginWithServer(credentials) {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', ...credentials })
  });
  return parseApiResponse(res);
}

export async function verifyServerSession() {
  const token = getAuthToken();
  if (!token) return { valid: false };

  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ action: 'verify' })
  });
  if (res.status === 401) {
    clearAuthSession();
    return { valid: false };
  }
  return parseApiResponse(res);
}

export async function apiDb(action, payload = {}, extra = {}) {
  const token = getAuthToken();
  if (!token) {
    const err = new Error('Sesión no iniciada');
    err.status = 401;
    throw err;
  }

  const res = await fetch('/api/db', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ action, payload, ...extra })
  });

  if (res.status === 401) {
    clearAuthSession();
  }

  return parseApiResponse(res);
}
