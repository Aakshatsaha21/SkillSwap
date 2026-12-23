/**
 * Frontend client for backend Gemini AI REST APIs.
 * Never holds API keys. Surfaces real errors & fallback notices transparently.
 */
import { apiUrl } from './config.js';
import { calculateMatchScore, rankPartners } from './skill-matching.js';

<<<<<<< HEAD
function toAiProfile(user) {
  if (!user || typeof user !== 'object') return null;
  return {
    id: user.id || 'user',
    name: user.name || user.full_name || 'Learner',
    bio: user.bio || '',
    teach: Array.isArray(user.teach) ? user.teach : [],
    learn: Array.isArray(user.learn) ? user.learn : [],
    experienceLevel: user.experienceLevel || user.experience_level || 'Intermediate',
    availability: user.availability || 'Flexible',
    learningPreference: user.learningPreference || user.learning_preferences || '1-on-1 Live Video',
    learningGoals: user.learningGoals || user.learning_goals || '',
  };
}

async function postJson(endpoint, payload, attempt = 0) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45000);
=======
async function postJson(endpoint, payload) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 22000);
>>>>>>> fcb60b8 (First commit)
  try {
    const res = await fetch(apiUrl(endpoint), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
<<<<<<< HEAD
    const rawText = await res.text();
    let data = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
    }

    // Retry once automatically on transient gateway/server hiccups
    if (!res.ok && [502, 503, 504].includes(res.status) && attempt === 0) {
      window.clearTimeout(timeout);
      await new Promise((resolve) => setTimeout(resolve, 900));
      return postJson(endpoint, payload, 1);
    }

    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('The AI request timed out. Please try again.');
    }
    if (attempt === 0) {
      window.clearTimeout(timeout);
      await new Promise((resolve) => setTimeout(resolve, 900));
      return postJson(endpoint, payload, 1);
    }
    throw new Error('Unable to reach the SkillSwap backend server. Please refresh and try again.');
=======
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
>>>>>>> fcb60b8 (First commit)
  } finally {
    window.clearTimeout(timeout);
  }
}

<<<<<<< HEAD
function buildErrorMessage(status, data, fallback) {
  if (data?.error) return data.error;
  if (status === 413) return 'Profile payload is too large. Please try again.';
  if (status === 429) return 'AI rate limit reached. Please wait a minute and try again.';
  if (status === 404) return 'AI endpoint not found. Make sure the SkillSwap backend server is running.';
  if (status === 503) return 'AI service is starting up or temporarily unavailable. Please try again.';
  if (status >= 500) return `${fallback} (server error ${status})`;
  return fallback;
}

export async function requestSkillMatchAnalysis(currentUser, partnerUser) {
  const localMatch = calculateMatchScore(currentUser, partnerUser);
  try {
    const { data } = await postJson('/api/ai/skill-match', {
      currentUser: toAiProfile(currentUser),
      partnerUser: toAiProfile(partnerUser),
    });
=======
export async function requestSkillMatchAnalysis(currentUser, partnerUser) {
  const localMatch = calculateMatchScore(currentUser, partnerUser);
  try {
    const { data } = await postJson('/api/ai/skill-match', { currentUser, partnerUser });
>>>>>>> fcb60b8 (First commit)
    return {
      aiAvailable: Boolean(data.aiAvailable),
      notice: data.notice || data.error || null,
      match: data.match || localMatch,
      ai: data.ai || null,
    };
<<<<<<< HEAD
  } catch (err) {
    return {
      aiAvailable: false,
      notice: err?.message || 'Backend AI service is unreachable. Showing deterministic local match analysis.',
=======
  } catch {
    return {
      aiAvailable: false,
      notice: 'Backend AI service is unreachable. Showing deterministic local match analysis.',
>>>>>>> fcb60b8 (First commit)
      match: localMatch,
      ai: null,
    };
  }
}

export async function requestAiRecommendations(currentUser, candidates) {
  const localRanked = rankPartners(currentUser, candidates);
  try {
<<<<<<< HEAD
    const { data } = await postJson('/api/ai/recommendations', {
      currentUser: toAiProfile(currentUser),
      candidates: candidates.map(toAiProfile).filter(Boolean),
    });
=======
    const { data } = await postJson('/api/ai/recommendations', { currentUser, candidates });
>>>>>>> fcb60b8 (First commit)
    return {
      aiAvailable: Boolean(data.aiAvailable),
      notice: data.notice || data.error || null,
      ranked: data.ranked || localRanked.map((r) => ({ id: r.user.id, name: r.user.name, match: r.match })),
      ai: data.ai || null,
    };
<<<<<<< HEAD
  } catch (err) {
    return {
      aiAvailable: false,
      notice: err?.message || 'AI recommendations unavailable right now. Ranked by local deterministic compatibility.',
=======
  } catch {
    return {
      aiAvailable: false,
      notice: 'AI recommendations unavailable right now. Ranked by local deterministic compatibility.',
>>>>>>> fcb60b8 (First commit)
      ranked: localRanked.map((r) => ({ id: r.user.id, name: r.user.name, match: r.match })),
      ai: null,
    };
  }
}

export async function requestLearningRoadmap(currentUser, targetSkill, partnerUser = null) {
<<<<<<< HEAD
  const { ok, status, data } = await postJson('/api/ai/learning-roadmap', {
    currentUser: toAiProfile(currentUser),
    targetSkill,
    partnerUser: toAiProfile(partnerUser),
  });
  if (!ok || !data.roadmap) {
    throw new Error(buildErrorMessage(status, data, 'Could not generate a learning roadmap right now.'));
=======
  const { ok, data } = await postJson('/api/ai/learning-roadmap', {
    currentUser,
    targetSkill,
    partnerUser,
  });
  if (!ok || !data.roadmap) {
    throw new Error(data.error || 'Could not generate a learning roadmap right now.');
>>>>>>> fcb60b8 (First commit)
  }
  return data.roadmap;
}

export async function requestProfileSuggestions(currentUser) {
<<<<<<< HEAD
  const { ok, status, data } = await postJson('/api/ai/profile-suggestions', {
    currentUser: toAiProfile(currentUser),
  });
  if (!ok || !data.suggestions) {
    throw new Error(buildErrorMessage(status, data, 'Could not generate profile suggestions right now.'));
=======
  const { ok, data } = await postJson('/api/ai/profile-suggestions', { currentUser });
  if (!ok || !data.suggestions) {
    throw new Error(data.error || 'Could not generate profile suggestions right now.');
>>>>>>> fcb60b8 (First commit)
  }
  return data.suggestions;
}
