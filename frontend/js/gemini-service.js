/**
 * Frontend client for backend Gemini AI REST APIs.
 * Never holds API keys. Surfaces real errors & fallback notices transparently.
 */

import { apiUrl } from './config.js';
import { calculateMatchScore, rankPartners } from './skill-matching.js';

// Convert user profile into AI-compatible format
function toAiProfile(user) {
  if (!user || typeof user !== 'object') return null;

  return {
    id: user.id || 'user',
    name: user.name || user.full_name || 'Learner',
    bio: user.bio || '',
    teach: Array.isArray(user.teach) ? user.teach : [],
    learn: Array.isArray(user.learn) ? user.learn : [],
    experienceLevel:
      user.experienceLevel || user.experience_level || 'Intermediate',
    availability: user.availability || 'Flexible',
    learningPreference:
      user.learningPreference ||
      user.learning_preferences ||
      '1-on-1 Live Video',
    learningGoals: user.learningGoals || user.learning_goals || '',
  };
}

// Common API request function
async function postJson(endpoint, payload, attempt = 0) {
  const controller = new AbortController();

  const timeout = window.setTimeout(
    () => controller.abort(),
    45000
  );

  try {
    const res = await fetch(apiUrl(endpoint), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await res.text();

    let data = {};

    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
    }

    // Retry once for temporary server errors
    if (
      !res.ok &&
      [502, 503, 504].includes(res.status) &&
      attempt === 0
    ) {
      window.clearTimeout(timeout);

      await new Promise((resolve) =>
        setTimeout(resolve, 900)
      );

      return postJson(endpoint, payload, 1);
    }

    return {
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'The AI request timed out. Please try again.'
      );
    }

    // Retry once for network errors
    if (attempt === 0) {
      window.clearTimeout(timeout);

      await new Promise((resolve) =>
        setTimeout(resolve, 900)
      );

      return postJson(endpoint, payload, 1);
    }

    throw new Error(
      'Unable to reach the SkillSwap backend server. Please refresh and try again.'
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

// Generate meaningful API error messages
function buildErrorMessage(status, data, fallback) {
  if (data?.error) return data.error;

  if (status === 413) {
    return 'Profile payload is too large. Please try again.';
  }

  if (status === 429) {
    return 'AI rate limit reached. Please wait a minute and try again.';
  }

  if (status === 404) {
    return 'AI endpoint not found. Make sure the SkillSwap backend server is running.';
  }

  if (status === 503) {
    return 'AI service is starting up or temporarily unavailable. Please try again.';
  }

  if (status >= 500) {
    return `${fallback} (server error ${status})`;
  }

  return fallback;
}

// Skill Match Analysis
export async function requestSkillMatchAnalysis(
  currentUser,
  partnerUser
) {
  const localMatch = calculateMatchScore(
    currentUser,
    partnerUser
  );

  try {
    const { data } = await postJson(
      '/api/ai/skill-match',
      {
        currentUser: toAiProfile(currentUser),
        partnerUser: toAiProfile(partnerUser),
      }
    );

    return {
      aiAvailable: Boolean(data.aiAvailable),
      notice: data.notice || data.error || null,
      match: data.match || localMatch,
      ai: data.ai || null,
    };
  } catch (err) {
    return {
      aiAvailable: false,
      notice:
        err?.message ||
        'Backend AI service is unreachable. Showing deterministic local match analysis.',
      match: localMatch,
      ai: null,
    };
  }
}

// AI Partner Recommendations
export async function requestAiRecommendations(
  currentUser,
  candidates
) {
  const localRanked = rankPartners(
    currentUser,
    candidates
  );

  try {
    const { data } = await postJson(
      '/api/ai/recommendations',
      {
        currentUser: toAiProfile(currentUser),
        candidates: candidates
          .map(toAiProfile)
          .filter(Boolean),
      }
    );

    return {
      aiAvailable: Boolean(data.aiAvailable),
      notice: data.notice || data.error || null,
      ranked:
        data.ranked ||
        localRanked.map((r) => ({
          id: r.user.id,
          name: r.user.name,
          match: r.match,
        })),
      ai: data.ai || null,
    };
  } catch (err) {
    return {
      aiAvailable: false,
      notice:
        err?.message ||
        'AI recommendations unavailable right now. Ranked by local deterministic compatibility.',
      ranked: localRanked.map((r) => ({
        id: r.user.id,
        name: r.user.name,
        match: r.match,
      })),
      ai: null,
    };
  }
}

// Generate Learning Roadmap
export async function requestLearningRoadmap(
  currentUser,
  targetSkill,
  partnerUser = null
) {
  const { ok, status, data } = await postJson(
    '/api/ai/learning-roadmap',
    {
      currentUser: toAiProfile(currentUser),
      targetSkill,
      partnerUser: toAiProfile(partnerUser),
    }
  );

  if (!ok || !data.roadmap) {
    throw new Error(
      buildErrorMessage(
        status,
        data,
        'Could not generate a learning roadmap right now.'
      )
    );
  }

  return data.roadmap;
}

// Generate Profile Suggestions
export async function requestProfileSuggestions(
  currentUser
) {
  const { ok, status, data } = await postJson(
    '/api/ai/profile-suggestions',
    {
      currentUser: toAiProfile(currentUser),
    }
  );

  if (!ok || !data.suggestions) {
    throw new Error(
      buildErrorMessage(
        status,
        data,
        'Could not generate profile suggestions right now.'
      )
    );
  }

  return data.suggestions;
}