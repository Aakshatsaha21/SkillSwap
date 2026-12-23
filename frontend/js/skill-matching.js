/**
 * Deterministic client-side SkillSwap matching engine (mirrors backend/services/matchingService.js).
 * Ensures GitHub Pages / offline Demo Mode computes reproducible 0–100 scores without random numbers.
 */

const SKILL_CLUSTERS = {
  frontend: ['react', 'javascript', 'typescript', 'html', 'css', 'html & css', 'web development', 'next.js', 'frontend'],
  design: ['ui/ux', 'ui/ux design', 'ux', 'ui', 'figma', 'graphic design', 'canva', 'branding', 'wireframing', 'prototyping'],
  data: ['python', 'machine learning', 'ml', 'data analytics', 'data science', 'sql', 'analytics', 'statistics'],
  backend: ['java', 'node.js', 'nodejs', 'express', 'backend', 'backend development', 'rest api', 'postgresql', 'supabase'],
  mobile: ['android', 'android development', 'kotlin', 'flutter', 'ios', 'mobile'],
  media: ['video editing', 'motion graphics', 'photography', 'photo editing', 'lightroom', 'storytelling'],
  marketing: ['digital marketing', 'seo', 'social media', 'copywriting', 'growth'],
  writing: ['content writing', 'copywriting', 'communication', 'technical writing', 'public speaking'],
};

const EXPERIENCE_ORDER = { beginner: 1, intermediate: 2, advanced: 3, mentor: 4 };

const normalize = (v) => String(v || '').trim().toLowerCase();

function getClusters(skill) {
  const n = normalize(skill);
  const found = new Set();
  for (const [cluster, terms] of Object.entries(SKILL_CLUSTERS)) {
    if (terms.some((t) => n === t || n.includes(t) || t.includes(n))) found.add(cluster);
  }
  return found;
}

function findDirectMatches(learnList, teachList) {
  const matched = [];
  const normTeach = teachList.map((raw) => normalize(raw));
  for (const learn of learnList) {
    const ln = normalize(learn);
    if (normTeach.some((tn) => tn === ln || tn.includes(ln) || ln.includes(tn))) {
      if (!matched.includes(learn)) matched.push(learn);
    }
  }
  return matched;
}

function findRelatedMatches(learnList, teachList, alreadyMatched) {
  const related = [];
  const done = new Set(alreadyMatched.map(normalize));
  const teachClusters = new Map();
  for (const t of teachList) {
    for (const c of getClusters(t)) {
      if (!teachClusters.has(c)) teachClusters.set(c, []);
      teachClusters.get(c).push(t);
    }
  }
  for (const learn of learnList) {
    if (done.has(normalize(learn))) continue;
    for (const c of getClusters(learn)) {
      if (teachClusters.has(c)) {
        related.push({ want: learn, related: teachClusters.get(c)[0], cluster: c });
        break;
      }
    }
  }
  return related;
}

function tokenOverlap(aStr, bStr) {
  const tok = (s) => normalize(s).split(/[\s,/&\-|]+/).filter((x) => x.length > 2);
  const a = new Set(tok(aStr));
  const b = new Set(tok(bStr));
  if (!a.size || !b.size) return 0.5;
  let shared = 0;
  for (const t of a) if (b.has(t)) shared += 1;
  return shared ? Math.min(1, shared / Math.min(a.size, b.size)) : 0.2;
}

export function calculateMatchScore(currentUser, candidateUser) {
  const uTeach = Array.isArray(currentUser?.teach) ? currentUser.teach : [];
  const uLearn = Array.isArray(currentUser?.learn) ? currentUser.learn : [];
  const cTeach = Array.isArray(candidateUser?.teach) ? candidateUser.teach : [];
  const cLearn = Array.isArray(candidateUser?.learn) ? candidateUser.learn : [];

  const candTeachesUser = findDirectMatches(uLearn, cTeach);
  const userTeachesCand = findDirectMatches(cLearn, uTeach);

  const learnCoverage = uLearn.length ? candTeachesUser.length / uLearn.length : 0;
  const teachCoverage = cLearn.length ? userTeachesCand.length / cLearn.length : 0;

  let mutualScore = Math.round(learnCoverage * 30 + teachCoverage * 30);
  if (candTeachesUser.length > 0 && userTeachesCand.length > 0) mutualScore += 8;
  mutualScore = Math.min(68, mutualScore);

  const relatedForUser = findRelatedMatches(uLearn, cTeach, candTeachesUser);
  const relatedForCand = findRelatedMatches(cLearn, uTeach, userTeachesCand);
  const relatedMatches = [...relatedForUser, ...relatedForCand];
  const relatedScore = Math.min(16, relatedMatches.length * 6, Math.max(0, 68 - mutualScore));

  const diff = Math.abs(
    (EXPERIENCE_ORDER[normalize(currentUser?.experienceLevel)] || 2) -
    (EXPERIENCE_ORDER[normalize(candidateUser?.experienceLevel)] || 2)
  );
  const experienceScore = diff === 0 ? 12 : diff === 1 ? 10 : diff === 2 ? 7 : 5;

  const availA = normalize(currentUser?.availability);
  const availB = normalize(candidateUser?.availability);
  const availabilityScore =
    !availA || !availB ? 5 : availA === availB || availA.includes('flexible') || availB.includes('flexible')
      ? 10
      : Math.round(tokenOverlap(availA, availB) * 10);

  const prefA = normalize(currentUser?.learningPreference);
  const prefB = normalize(candidateUser?.learningPreference);
  const preferenceScore =
    !prefA || !prefB ? 5 : prefA === prefB ? 10 : Math.max(4, Math.round(tokenOverlap(prefA, prefB) * 10));

  const score = Math.max(0, Math.min(100, mutualScore + relatedScore + experienceScore + availabilityScore + preferenceScore));
  const isMutual = candTeachesUser.length > 0 && userTeachesCand.length > 0;

  const summary = isMutual
    ? `${candidateUser.name} is a mutual match (${score}%): teaches you ${candTeachesUser.join(', ')} and wants to learn ${userTeachesCand.join(', ')}.`
    : candTeachesUser.length > 0
      ? `${candidateUser.name} can teach you ${candTeachesUser.join(', ')}.`
      : userTeachesCand.length > 0
        ? `${candidateUser.name} wants to learn ${userTeachesCand.join(', ')} from you.`
        : relatedMatches.length > 0
          ? `Adjacent skills detected: ${relatedMatches[0].related} ↔ ${relatedMatches[0].want}.`
          : `Compatible learning schedule and preferences.`;

  return {
    score,
    isMutual,
    candTeachesUser,
    userTeachesCand,
    relatedMatches,
    breakdown: {
      mutualSkills: { score: mutualScore, max: 68 },
      relatedSkills: { score: relatedScore, max: 16 },
      experience: { score: experienceScore, max: 12 },
      availability: { score: availabilityScore, max: 10 },
      preferences: { score: preferenceScore, max: 10 },
    },
    summary,
  };
}

export function rankPartners(currentUser, allUsers) {
  return allUsers
    .filter((u) => u.id !== currentUser?.id)
    .map((user) => ({
      user,
      match: calculateMatchScore(currentUser, user),
    }))
    .sort((a, b) => b.match.score - a.match.score);
}
