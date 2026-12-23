import { Router } from 'express';
import { getSupabaseAdmin } from '../services/supabaseService.js';
import { requireSupabaseAuth } from '../middleware/authMiddleware.js';
import { createHttpError } from '../middleware/errorMiddleware.js';

const router = Router();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/messages/:partnerId - only returns messages involving authenticated user
router.get('/:partnerId', requireSupabaseAuth, async (req, res, next) => {
  try {
    const partnerId = String(req.params.partnerId || '').trim();
    if (!UUID_RE.test(partnerId)) return next(createHttpError(400, 'Invalid partner ID format.'));

    const userId = req.user.id;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('messages')
      .select('id, sender_id, receiver_id, message, read_status, created_at')
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) return next(error);
    return res.json({ messages: data || [] });
  } catch (err) {
    return next(err);
  }
});

// POST /api/messages - sender_id always derives from verified JWT
router.post('/', requireSupabaseAuth, async (req, res, next) => {
  try {
    const receiverId = String(req.body?.receiver_id || '').trim();
    const text = String(req.body?.message || '').trim();

    if (!receiverId || !text || text.length > 2000) {
      return next(createHttpError(400, 'Valid receiver_id and message (1-2000 chars) are required.'));
    }
    if (receiverId === req.user.id) {
      return next(createHttpError(400, 'You cannot message yourself.'));
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: req.user.id,
        receiver_id: receiverId,
        message: text,
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ message: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
