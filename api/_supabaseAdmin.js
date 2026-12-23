import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

/**
 * Obtiene el cliente administrador de Supabase (usa SERVICE_ROLE_KEY solo en servidor).
 */
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    const err = new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en las variables de entorno del servidor.');
    err.code = 'MISSING_SERVER_ENV';
    err.statusCode = 503;
    throw err;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function getAuthSecret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return crypto.createHash('sha256').update(`${serviceKey}:deborita_auth_hmac_v1`).digest('hex');
}

/**
 * Genera el hash SHA-256 de un PIN (compatible con src/utils/security.js).
 */
export function hashPin(pin) {
  if (!pin) return '';
  const str = String(pin);
  if (/^[a-f0-9]{64}$/i.test(str)) {
    return str.toLowerCase();
  }
  return crypto.createHash('sha256').update(str).digest('hex');
}

/**
 * Verifica un PIN plano contra el valor guardado (soporta texto plano legado o SHA-256).
 */
export function verifyPin(rawPin, storedHash) {
  if (!rawPin || !storedHash) return false;
  const stored = String(storedHash);
  const raw = String(rawPin);

  if (stored.length < 64) {
    return raw === stored;
  }

  const candidate = hashPin(raw);
  const bufA = Buffer.from(candidate, 'utf8');
  const bufB = Buffer.from(stored.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Firma un token de sesión HMAC-SHA256.
 */
export function signSessionToken(sessionData) {
  const payload = {
    ...sessionData,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

/**
 * Verifica el Bearer token de la petición y retorna el payload decodificado.
 */
export function verifySessionToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encodedPayload)
    .digest('base64url');

  const sigA = Buffer.from(providedSig, 'utf8');
  const sigB = Buffer.from(expectedSig, 'utf8');
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Elimina el hash del PIN antes de enviar usuarios al navegador.
 */
export function sanitizeUser(user) {
  if (!user) return null;
  const { pin: _pin, ...safe } = user;
  return safe;
}

/**
 * Lee y parsea el cuerpo JSON tanto en Vercel como en middleware dev de Vite.
 */
export async function parseBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

/**
 * Resuelve el committeeId para un usuario COMITE (por ID, snake_case o coincidencia de nombre).
 */
export function resolveCommitteeForUser(user, committees = []) {
  if (!user) return null;
  let commId = user.committeeId || user.committee_id || null;
  if (user.role === 'COMITE' && !commId && committees.length > 0) {
    const congCommittees = committees.filter((c) => c.congregationId === user.congregationId);
    const uName = (user.name || '').toLowerCase().trim();
    const matched = congCommittees.find((c) =>
      uName.includes((c.name || '').toLowerCase().trim()) ||
      (c.name || '').toLowerCase().trim().includes(uName) ||
      (c.treasurer && c.treasurer.toLowerCase().trim() === uName)
    );
    commId = matched ? matched.id : (congCommittees[0]?.id || null);
  }
  return commId;
}

/**
 * Respuesta JSON uniforme para endpoints /api.
 */
export function sendJson(res, status, data) {
  res.statusCode = status;
  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  }
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(data);
  }
  res.end(JSON.stringify(data));
}
