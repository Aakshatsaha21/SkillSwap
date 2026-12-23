import { GoogleGenAI } from '@google/genai';

const MODEL_NAME = 'gemini-helium';
<<<<<<< HEAD
const REQUEST_TIMEOUT_MS = 40000;
=======
const REQUEST_TIMEOUT_MS = 20000;
>>>>>>> fcb60b8 (First commit)

let aiClient = null;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'your_gemini_api_key') {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

export function isGeminiConfigured() {
  return Boolean(getGeminiClient());
}

async function runWithTimeout(promise, timeoutMs = REQUEST_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('AI request timed out. Please try again.');
      err.statusCode = 504;
      err.code = 'AI_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

<<<<<<< HEAD
function stripJsonFences(raw) {
  return String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

function normalizeAiError(err) {
  if (err?.code === 'GEMINI_NOT_CONFIGURED' || err?.code === 'AI_TIMEOUT' || err?.code === 'AI_PARSE_ERROR') {
    return err;
  }
  const status = Number(err?.status || err?.statusCode) || 502;
  const msg = String(err?.message || '');
  const wrapped = new Error(
    status === 429
      ? 'AI rate limit or quota reached. Please wait a moment and try again.'
      : status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)
        ? 'Gemini API key is invalid or unauthorized on the server.'
        : status === 504
          ? 'AI request timed out. Please try again.'
          : 'Gemini AI service is temporarily unavailable. Please try again.'
  );
  wrapped.statusCode = status >= 400 && status < 600 ? status : 502;
  wrapped.code =
    status === 429
      ? 'AI_RATE_LIMIT'
      : status === 400 || status === 403
        ? 'AI_AUTH_ERROR'
        : 'AI_UPSTREAM_ERROR';
  return wrapped;
}

function isRetryableError(err) {
  const status = Number(err?.status || err?.statusCode) || 0;
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

=======
>>>>>>> fcb60b8 (First commit)
async function generateStructuredJson({ systemInstruction, prompt, schema }) {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Using local deterministic matching results.'
    );
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

<<<<<<< HEAD
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const call = ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const interaction = await runWithTimeout(call);
      const raw = stripJsonFences(interaction.output_text);
      if (!raw) {
        const err = new Error('Empty response received from Gemini. Please try again.');
        err.statusCode = 502;
        err.code = 'AI_EMPTY_RESPONSE';
        throw err;
      }

      try {
        return JSON.parse(raw);
      } catch {
        const err = new Error('Received an incomplete response from Gemini. Please try again.');
        err.statusCode = 502;
        err.code = 'AI_PARSE_ERROR';
        throw err;
      }
    } catch (err) {
      lastErr = err;
      console.error(`[Gemini Error] attempt ${attempt + 1}:`, err?.status || err?.statusCode || '', err?.message || err);
      if (attempt === 0 && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        continue;
      }
      throw normalizeAiError(err);
    }
  }
  throw normalizeAiError(lastErr);
=======
  const call = ai.interactions.create({
    model: MODEL_NAME,
    system_instruction: systemInstruction,
    input: prompt,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });

  const interaction = await runWithTimeout(call);
  const raw = interaction.output_text?.trim();
  if (!raw) {
    const err = new Error('Empty response received from Gemini.');
    err.statusCode = 502;
    err.code = 'AI_EMPTY_RESPONSE';
    throw err;
  }

  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Malformed JSON response from Gemini.');
    err.statusCode = 502;
    err.code = 'AI_PARSE_ERROR';
    throw err;
  }
>>>>>>> fcb60b8 (First commit)
}

export async function explainSkillMatch(currentUser, partnerUser, matchResult) {
  const schema = {
    type: 'object',
    properties: {
      headline: { type: 'string' },
      explanation: { type: 'string' },
      exchangePlan: {
        type: 'array',
        items: { type: 'string' },
      },
      projectIdea: { type: 'string' },
      firstMessageOpener: { type: 'string' },
    },
    required: ['headline', 'explanation', 'exchangePlan', 'projectIdea', 'firstMessageOpener'],
  };

  const prompt = [
    `Current user: ${currentUser.name}`,
    `- Teaches: ${(currentUser.teach || []).join(', ') || 'None specified'}`,
    `- Wants to learn: ${(currentUser.learn || []).join(', ') || 'None specified'}`,
    `- Experience: ${currentUser.experienceLevel || 'Intermediate'}`,
    `- Availability: ${currentUser.availability || 'Flexible'}`,
    `- Learning Preference: ${currentUser.learningPreference || '1-on-1 Live Video'}`,
    '',
    `Partner user: ${partnerUser.name}`,
    `- Teaches: ${(partnerUser.teach || []).join(', ') || 'None specified'}`,
    `- Wants to learn: ${(partnerUser.learn || []).join(', ') || 'None specified'}`,
    `- Experience: ${partnerUser.experienceLevel || 'Intermediate'}`,
    `- Availability: ${partnerUser.availability || 'Flexible'}`,
    `- Learning Preference: ${partnerUser.learningPreference || '1-on-1 Live Video'}`,
    '',
    `Deterministic compatibility score (DO NOT change this score): ${matchResult.score}/100`,
    `Mutual exchange: ${matchResult.isMutual ? 'Yes' : 'No'}`,
    `Partner teaches current user: ${matchResult.candTeachesUser.join(', ') || 'None directly'}`,
    `Current user teaches partner: ${matchResult.userTeachesCand.join(', ') || 'None directly'}`,
    `Related clusters: ${matchResult.relatedMatches.map((r) => `${r.want} <-> ${r.related}`).join(', ') || 'None'}`,
    '',
    'Explain clearly why these two learners are compatible (referencing the exact computed score), propose 3 concise steps for a 45-minute exchange session, suggest 1 small collaborative portfolio project, and draft a warm 1-sentence first message.',
  ].join('\n');

  return generateStructuredJson({
    systemInstruction:
      'You are a concise, practical peer-learning advisor for SkillSwap. Never invent or alter the provided compatibility score. Write clear, grounded advice with zero hype or emojis.',
    prompt,
    schema,
  });
}

export async function generateRecommendations(currentUser, rankedMatches) {
  const topCandidates = rankedMatches.slice(0, 5).map(({ user, match }) => ({
    id: user.id,
    name: user.name,
    score: match.score,
    isMutual: match.isMutual,
    teaches: user.teach,
    learns: user.learn,
    candTeachesUser: match.candTeachesUser,
    userTeachesCand: match.userTeachesCand,
  }));

  const schema = {
    type: 'object',
    properties: {
      overview: { type: 'string' },
      partnerInsights: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            partnerId: { type: 'string' },
            reason: { type: 'string' },
            suggestedFocus: { type: 'string' },
          },
          required: ['partnerId', 'reason', 'suggestedFocus'],
        },
      },
      recommendedSkillsToAdd: {
        type: 'array',
        items: { type: 'string' },
      },
    },
    required: ['overview', 'partnerInsights', 'recommendedSkillsToAdd'],
  };

  const prompt = [
    `Current user: ${currentUser.name}`,
    `Teaches: ${(currentUser.teach || []).join(', ')}`,
    `Wants to learn: ${(currentUser.learn || []).join(', ')}`,
    `Learning goals: ${currentUser.learningGoals || 'Grow practical skills via peer exchange'}`,
    '',
    'Top ranked partners from the deterministic matching engine:',
    JSON.stringify(topCandidates, null, 2),
    '',
    'Provide a 2-sentence overview, a concise 1-sentence rationale and suggested session focus for each partnerId, and 3 complementary skills the user could add to improve mutual matches.',
  ].join('\n');

  return generateStructuredJson({
    systemInstruction:
      'You are SkillSwap’s AI matching analyst. Only reference the provided partners and exact deterministic scores. Keep explanations concrete, concise, and free of hype.',
    prompt,
    schema,
  });
}

export async function generateLearningRoadmap(currentUser, targetSkill, partnerUser) {
  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      summary: { type: 'string' },
      weeks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            week: { type: 'string' },
            topic: { type: 'string' },
            sessionGoal: { type: 'string' },
            practiceTask: { type: 'string' },
          },
          required: ['week', 'topic', 'sessionGoal', 'practiceTask'],
        },
      },
      capstoneProject: { type: 'string' },
    },
    required: ['title', 'summary', 'weeks', 'capstoneProject'],
  };

  const prompt = [
    `Learner: ${currentUser.name} (${currentUser.experienceLevel || 'Intermediate'})`,
    `Current skills: ${(currentUser.teach || []).join(', ') || 'General'}`,
    `Target skill to learn: ${targetSkill}`,
    `Availability: ${currentUser.availability || 'Weekends'}`,
    partnerUser
      ? `Exchange partner: ${partnerUser.name} (teaches ${(partnerUser.teach || []).join(', ')}, wants to learn ${(partnerUser.learn || []).join(', ')})`
      : 'Solo or future peer exchange roadmap.',
    '',
    'Build a practical 4-week peer-exchange learning roadmap tailored to weekly 45-minute live video sessions, including a focused capstone project.',
  ].join('\n');

  return generateStructuredJson({
    systemInstruction:
      'You design crisp, practical 4-week peer-learning roadmaps for SkillSwap. Avoid filler, keep every session goal achievable inside 45 minutes.',
    prompt,
    schema,
  });
}

export async function generateProfileSuggestions(currentUser) {
  const schema = {
    type: 'object',
    properties: {
      bioDraft: { type: 'string' },
      improvements: {
        type: 'array',
        items: { type: 'string' },
      },
      suggestedTeachSkills: {
        type: 'array',
        items: { type: 'string' },
      },
      suggestedLearnSkills: {
        type: 'array',
        items: { type: 'string' },
      },
      projectIdeas: {
        type: 'array',
        items: { type: 'string' },
      },
    },
    required: ['bioDraft', 'improvements', 'suggestedTeachSkills', 'suggestedLearnSkills', 'projectIdeas'],
  };

  const prompt = [
    `User: ${currentUser.name}`,
    `Bio: ${currentUser.bio || '(empty)'}`,
    `Teaches: ${(currentUser.teach || []).join(', ') || '(none)'}`,
    `Wants to learn: ${(currentUser.learn || []).join(', ') || '(none)'}`,
    `Experience Level: ${currentUser.experienceLevel || 'Intermediate'}`,
    `Learning Goals: ${currentUser.learningGoals || '(empty)'}`,
    `Availability: ${currentUser.availability || '(empty)'}`,
    '',
    'Suggest a sharper 2-sentence bio draft, 3 concrete profile improvements to attract mutual skill partners, 2 adjacent skills they could teach, 2 skills to learn next, and 2 mini exchange project ideas.',
  ].join('\n');

  return generateStructuredJson({
    systemInstruction:
      'You help SkillSwap learners craft clearer, more trustworthy peer-exchange profiles. Keep guidance specific, practical, and free of clichés.',
    prompt,
    schema,
  });
}
