import { Router } from 'express';
import { calculateMatch, rankMatches } from '../services/matchingService.js';
import { createHttpError } from '../middleware/errorMiddleware.js';

const router = Router();

// POST /api/matching/score
router.post('/score', (req, res, next) => {
  const { currentUser, partnerUser } = req.body || {};
  if (!currentUser || !partnerUser) {
    return next(createHttpError(400, 'currentUser and partnerUser are required.', 'INVALID_INPUT'));
  }
  const match = calculateMatch(currentUser, partnerUser);
  return res.json({ match });
});

// POST /api/matching/rank
router.post('/rank', (req, res, next) => {
  const { currentUser, candidates } = req.body || {};
  if (!currentUser || !Array.isArray(candidates)) {
    return next(createHttpError(400, 'currentUser and candidates array are required.', 'INVALID_INPUT'));
  }
  const ranked = rankMatches(currentUser, candidates.slice(0, 50));
  return res.json({
    ranked: ranked.map((r) => ({ id: r.user.id, match: r.match })),
  });
});

export default router;
