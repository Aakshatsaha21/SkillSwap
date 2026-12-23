import { Router } from 'express';
import { getSupabaseAdmin } from '../services/supabaseService.js';
import { requireSupabaseAuth } from '../middleware/authMiddleware.js';
import { generateRoomId, isValidRoomId, validateScheduledDate } from '../services/meetingService.js';
import { createHttpError } from '../middleware/errorMiddleware.js';

const router = Router();

// POST /api/meetings/generate-room - works in both Demo Mode and Production
router.post('/generate-room', (req, res) => {
  const topic = String(req.body?.topic || 'skill-exchange').slice(0, 60);
  const roomId = generateRoomId(topic);
  return res.json({
    roomId,
    jitsiDomain: 'meet.jit.si',
    privacyNotice:
      'Public meet.jit.si rooms are accessible to anyone with the exact room URL. Configure a self-hosted Jitsi deployment with JWT authentication for strict production privacy.',
  });
});

// GET /api/meetings/validate-room/:roomId
router.get('/validate-room/:roomId', (req, res) => {
  const roomId = String(req.params.roomId || '').trim();
  return res.json({
    valid: isValidRoomId(roomId),
    roomId,
  });
});

// GET /api/meetings - authenticated user's Supabase meetings
router.get('/', requireSupabaseAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .or(`host_id.eq.${userId},participant_id.eq.${userId}`)
      .order('scheduled_at', { ascending: true });

    if (error) return next(error);
    return res.json({ meetings: data || [] });
  } catch (err) {
    return next(err);
  }
});

// POST /api/meetings - create a scheduled meeting in Supabase
router.post('/', requireSupabaseAuth, async (req, res, next) => {
  try {
    const participantId = String(req.body?.participant_id || '').trim();
    const title = String(req.body?.title || 'Skill Exchange Session').trim().slice(0, 120);
    const notes = String(req.body?.notes || '').trim().slice(0, 500);
    const durationMinutes = Math.min(180, Math.max(15, Number(req.body?.duration_minutes) || 45));
    const dateCheck = validateScheduledDate(req.body?.scheduled_at);

    if (!participantId || participantId === req.user.id) {
      return next(createHttpError(400, 'A valid participant_id is required.'));
    }
    if (!dateCheck.valid) {
      return next(createHttpError(400, dateCheck.error));
    }

    const roomId = generateRoomId(title);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('meetings')
      .insert({
        host_id: req.user.id,
        participant_id: participantId,
        room_id: roomId,
        title,
        notes,
        scheduled_at: dateCheck.iso,
        duration_minutes: durationMinutes,
        status: 'pending',
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ meeting: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
