import { Router } from 'express';
import { isSupabaseConfigured, getSupabaseAdmin } from '../services/supabaseService.js';
import { requireSupabaseAuth } from '../middleware/authMiddleware.js';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = Router();

// GET /api/auth/status - exposes non-secret server capabilities
router.get('/status', (_req, res) => {
  res.json({
    mode: isSupabaseConfigured() ? 'production' : 'demo',
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    jitsiDomain: 'meet.jit.si',
  });
});

// GET /api/auth/me - verifies current Supabase JWT and returns profile
router.get('/me', requireSupabaseAuth, async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, profile_picture, bio, experience_level, learning_preferences, availability, learning_goals, portfolio_url, created_at')
      .eq('id', req.user.id)
      .single();

    if (error) return next(error);
    return res.json({ user: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
