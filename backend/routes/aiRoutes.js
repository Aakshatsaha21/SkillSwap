
import { Router } from 'express';
import { calculateMatch, rankMatches } from '../services/matchingService.js';
import {
  explainSkillMatch,
  generateLearningRoadmap,
  generateProfileSuggestions,
  generateRecommendations,
  isGeminiConfigured,
} from '../services/geminiService.js';
import { createHttpError } from '../middleware/errorMiddleware.js';

const router = Router();

function sanitizeProfile(input) {
  if (!input || typeof input !== 'object') return null;

  const toStringArray = (val) =>
    Array.isArray(val)
      ? val
          .map((s) => String(s || '').trim())
          .filter(Boolean)
          .slice(0, 20)
      : [];

  return {
    id: String(input.id || 'user').slice(0, 80),
    name: String(input.name || input.full_name || 'Learner')
      .trim()
      .slice(0, 100),
    bio: String(input.bio || '').trim().slice(0, 600),
    teach: toStringArray(input.teach),
    learn: toStringArray(input.learn),
    experienceLevel: String(
      input.experienceLevel || input.experience_level || 'Intermediate'
    ).slice(0, 40),
    availability: String(input.availability || 'Flexible').slice(0, 80),
    learningPreference: String(
      input.learningPreference ||
      input.learning_preferences ||
      '1-on-1 Live Video'
    ).slice(0, 80),
    learningGoals: String(
      input.learningGoals || input.learning_goals || ''
    ).slice(0, 400),
  };
}

// POST /api/ai/skill-match
router.post('/skill-match', async (req, res, next) => {
  try {
    const currentUser = sanitizeProfile(req.body?.currentUser);
    const partnerUser = sanitizeProfile(req.body?.partnerUser);

    if (!currentUser || !partnerUser) {
      return next(
        createHttpError(
          400,
          'Both currentUser and partnerUser profiles are required.',
          'INVALID_INPUT'
        )
      );
    }

    const match = calculateMatch(currentUser, partnerUser);

    if (!isGeminiConfigured()) {
      return res.status(200).json({
        aiAvailable: false,
        provider: 'local-deterministic',
        notice:
          'Gemini API key is not configured on the server. Showing deterministic match analysis.',
        match,
        ai: null,
      });
    }

    try {
      const ai = await explainSkillMatch(
        currentUser,
        partnerUser,
        match
      );

      return res.json({
        aiAvailable: true,
        provider: 'gemini-helium',
        notice: null,
        match,
        ai,
      });
    } catch (aiErr) {
      return res.status(aiErr.statusCode || 502).json({
        aiAvailable: false,
        provider: 'local-deterministic',
        error: aiErr.message,
        notice:
          'AI explanation is temporarily unavailable. Deterministic compatibility score is still shown.',
        match,
        ai: null,
      });
    }
  } catch (err) {
    return next(err);
  }
});

// POST /api/ai/recommendations
router.post('/recommendations', async (req, res, next) => {
  try {
    const currentUser = sanitizeProfile(req.body?.currentUser);

    const rawCandidates = Array.isArray(req.body?.candidates)
      ? req.body.candidates.slice(0, 30)
      : [];

    const candidates = rawCandidates
      .map(sanitizeProfile)
      .filter(Boolean);

    if (!currentUser || candidates.length === 0) {
      return next(
        createHttpError(
          400,
          'currentUser and a non-empty candidates array are required.',
          'INVALID_INPUT'
        )
      );
    }

    const ranked = rankMatches(currentUser, candidates);

    if (!isGeminiConfigured()) {
      return res.json({
        aiAvailable: false,
        provider: 'local-deterministic',
        notice:
          'Gemini API key is not configured on the server. Partners are ranked by deterministic compatibility.',
        ranked: ranked.map((r) => ({
          id: r.user.id,
          name: r.user.name,
          match: r.match,
        })),
        ai: null,
      });
    }

    try {
      const ai = await generateRecommendations(currentUser, ranked);

      return res.json({
        aiAvailable: true,
        provider: 'gemini-helium',
        notice: null,
        ranked: ranked.map((r) => ({
          id: r.user.id,
          name: r.user.name,
          match: r.match,
        })),
        ai,
      });
    } catch (aiErr) {
      return res.status(aiErr.statusCode || 502).json({
        aiAvailable: false,
        provider: 'local-deterministic',
        error: aiErr.message,
        notice:
          'AI recommendations are temporarily unavailable. Showing deterministic ranking.',
        ranked: ranked.map((r) => ({
          id: r.user.id,
          name: r.user.name,
          match: r.match,
        })),
        ai: null,
      });
    }
  } catch (err) {
    return next(err);
  }
});

// POST /api/ai/learning-roadmap
router.post('/learning-roadmap', async (req, res, next) => {
  try {
    const currentUser = sanitizeProfile(req.body?.currentUser);

    const partnerUser = req.body?.partnerUser
      ? sanitizeProfile(req.body.partnerUser)
      : null;

    const targetSkill = String(req.body?.targetSkill || '')
      .trim()
      .slice(0, 80);

    if (!currentUser || !targetSkill) {
      return next(
        createHttpError(
          400,
          'currentUser and targetSkill are required.',
          'INVALID_INPUT'
        )
      );
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        aiAvailable: false,
        error:
          'Gemini API key is not configured on the server. Unable to generate a custom roadmap right now.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
    }

    try {
      const ai = await generateLearningRoadmap(
        currentUser,
        targetSkill,
        partnerUser
      );

      return res.json({
        aiAvailable: true,
        provider: 'gemini-helium',
        targetSkill,
        roadmap: ai,
      });
    } catch (aiErr) {
      return res.status(aiErr.statusCode || 502).json({
        aiAvailable: false,
        error:
          aiErr.message ||
          'Could not generate a learning roadmap right now.',
        code: aiErr.code || 'AI_UPSTREAM_ERROR',
      });
    }
  } catch (err) {
    return next(err);
  }
});

// POST /api/ai/profile-suggestions
router.post('/profile-suggestions', async (req, res, next) => {
  try {
    const currentUser = sanitizeProfile(req.body?.currentUser);

    if (!currentUser) {
      return next(
        createHttpError(
          400,
          'currentUser profile is required.',
          'INVALID_INPUT'
        )
      );
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        aiAvailable: false,
        error:
          'Gemini API key is not configured on the server. Unable to generate profile suggestions right now.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
    }

    try {
      const suggestions = await generateProfileSuggestions(currentUser);

      return res.json({
        aiAvailable: true,
        provider: 'gemini-helium',
        suggestions,
      });
    } catch (aiErr) {
      return res.status(aiErr.statusCode || 502).json({
        aiAvailable: false,
        error:
          aiErr.message ||
          'Could not generate profile suggestions right now.',
        code: aiErr.code || 'AI_UPSTREAM_ERROR',
      });
    }
  } catch (err) {
    return next(err);
  }
});

export default router;
