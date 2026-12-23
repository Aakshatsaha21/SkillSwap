import { getSupabaseAdmin, isSupabaseConfigured } from '../services/supabaseService.js';
import { createHttpError } from './errorMiddleware.js';

/**
 * Strict auth middleware for production Supabase-backed routes.
 * Verifies the Bearer JWT server-side using Supabase Auth and attaches req.user.
 */
export async function requireSupabaseAuth(req, _res, next) {
  if (!isSupabaseConfigured()) {
    return next(
      createHttpError(
        503,
        'Supabase production database is not configured on this server. Use Demo Mode in the browser.',
        'SUPABASE_NOT_CONFIGURED'
      )
    );
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next(createHttpError(401, 'Missing or invalid Authorization bearer token.', 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(createHttpError(401, 'Empty authentication token.', 'UNAUTHORIZED'));
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return next(createHttpError(401, 'Session expired or invalid token.', 'INVALID_TOKEN'));
    }
    req.user = data.user;
    return next();
  } catch (err) {
    return next(createHttpError(401, 'Unable to verify authentication token.', 'AUTH_ERROR'));
  }
}

/**
 * Optional auth helper used on AI routes: attaches verified Supabase user if token is valid.
 */
export async function optionalAuth(req, _res, next) {
  req.user = null;
  if (!isSupabaseConfigured()) return next();

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();

  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.auth.getUser(token);
    if (data?.user) req.user = data.user;
  } catch {
    req.user = null;
  }
  return next();
}
