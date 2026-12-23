import { Router } from 'express';
import { getSupabaseAdmin } from '../services/supabaseService.js';
import { requireSupabaseAuth } from '../middleware/authMiddleware.js';
import { createHttpError } from '../middleware/errorMiddleware.js';

const router = Router();

// GET /api/users - lists peer profiles (requires verified Supabase session)
router.get('/', requireSupabaseAuth, async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, profile_picture, bio, experience_level, learning_preferences, availability, learning_goals, portfolio_url, created_at')
      .neq('id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) return next(error);
    return res.json({ users: data || [] });
  } catch (err) {
    return next(err);
  }
});

// GET /api/users/:id
router.get('/:id', requireSupabaseAuth, async (req, res, next) => {
  try {
    const userId = String(req.params.id || '').trim();
    if (!userId) return next(createHttpError(400, 'Invalid user ID.'));

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, profile_picture, bio, experience_level, learning_preferences, availability, learning_goals, portfolio_url, created_at')
      .eq('id', userId)
      .single();

    if (error) return next(createHttpError(404, 'User profile not found.'));
    return res.json({ user: data });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/users/me - updates only the authenticated caller's own profile
router.patch('/me', requireSupabaseAuth, async (req, res, next) => {
  try {
    const allowedFields = [
      'full_name',
      'profile_picture',
      'bio',
      'experience_level',
      'learning_preferences',
      'availability',
      'learning_goals',
      'portfolio_url',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (typeof req.body?.[key] === 'string') {
        updates[key] = req.body[key].trim().slice(0, key === 'bio' ? 600 : 250);
      }
    }

    if (updates.portfolio_url && !/^https?:\/\//i.test(updates.portfolio_url)) {
      return next(createHttpError(400, 'Portfolio URL must start with http:// or https://.'));
    }

    if (Object.keys(updates).length === 0) {
      return next(createHttpError(400, 'No valid profile fields provided.'));
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, full_name, profile_picture, bio, experience_level, learning_preferences, availability, learning_goals, portfolio_url')
      .single();

    if (error) return next(error);
    return res.json({ user: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
