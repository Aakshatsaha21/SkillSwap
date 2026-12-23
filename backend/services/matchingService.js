/**
 * Deterministic SkillSwap Matching Engine
 * Calculates a reproducible compatibility score (0–100) from concrete profile attributes.
 * Gemini only explains these computed scores — never invents them.
 */

const SKILL_CLUSTERS = {
  frontend: ['react', 'javascript', 'typescript', 'html', 'css', 'html & css', 'web development', 'next.js', 'vue', 'angular', 'frontend', 'accessibility', 'animations'],
  design: ['ui/ux', 'ui/ux design', 'ux', 'ui', 'figma', 'graphic design', 'canva', 'adobe xd', 'photoshop', 'illustrator', 'branding', 'wireframing', 'prototyping', 'design systems', 'typography'],
  data: ['python', 'machine learning', 'ml', 'ai', 'data analytics', 'data science', 'sql', 'pandas', 'tableau', 'power bi', 'statistics', 'excel', 'deep learning'],
  backend: ['java', 'node.js', 'nodejs', 'express', 'backend', 'backend development', 'rest api', 'apis', 'spring boot', 'databases', 'postgresql', 'supabase', 'system design', 'docker'],
  mobile: ['android', 'android development', 'kotlin', 'flutter', 'ios', 'swift', 'react native', 'mobile'],
  media: ['video editing', 'motion graphics', 'after effects', 'premiere pro', 'photography', 'photo editing', 'lightroom', 'color grading', 'storytelling', 'audio'],
  marketing: ['digital marketing', 'seo', 'social media', 'analytics', 'copywriting', 'email marketing', 'growth', 'ads', 'content strategy'],
  writing: ['content writing', 'copywriting', 'communication', 'technical writing', 'public speaking', 'blogging', 'editing', 'storytelling'],
};

const EXPERIENCE_ORDER = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  mentor: 4,
};

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function getClustersForSkill(skillName) {
  const norm = normalize(skillName);
  const clusters = new Set();
  for (const [cluster, terms] of Object.entries(SKILL_CLUSTERS)) {
    if (terms.some((term) => norm === term || norm.includes(term) || term.includes(norm))) {
      clusters.add(cluster);
    }
  }
  return clusters;
}

function findDirectMatches(learnList, teachList) {
  const matched = [];
  const normTeach = teachList.map((s) => ({ raw: s, norm: normalize(s) }));
  for (const learn of learnList) {
    const lNorm = normalize(learn);
    const hit = normTeach.find(
      (t) => t.norm === lNorm || t.norm.includes(lNorm) || lNorm.includes(t.norm)
    );
    if (hit && !matched.includes(learn)) {
      matched.push(learn);
    }
  }
  return matched;
}

function findRelatedMatches(learnList, teachList, alreadyMatched) {
  const related = [];
  const matchedNorms = new Set(alreadyMatched.map(normalize));
  const teachClusters = new Map();

  for (const teach of teachList) {
    for (const c of getClustersForSkill(teach)) {
      if (!teachClusters.has(c)) teachClusters.set(c, []);
      teachClusters.get(c).push(teach);
    }
  }

  for (const learn of learnList) {
    if (matchedNorms.has(normalize(learn))) continue;
    const clusters = getClustersForSkill(learn);
    for (const c of clusters) {
      if (teachClusters.has(c)) {
        const partnerSkill = teachClusters.get(c)[0];
        if (!related.some((r) => normalize(r.want) === normalize(learn))) {
          related.push({ want: learn, related: partnerSkill, cluster: c });
        }
        break;
      }
    }
  }
  return related;
}

function computeTokenOverlap(strA, strB) {
  const tokenize = (s) =>
    normalize(s)
      .split(/[\s,/&\-|]+/)
      .filter((t) => t.length > 2);
  const a = new Set(tokenize(strA));
  const b = new Set(tokenize(strB));
  if (a.size === 0 || b.size === 0) return 0.5;
  let shared = 0;
  for (const token of a) {
    if (b.has(token)) shared += 1;
  }
  if (shared === 0) return 0.2;
  return Math.min(1, shared / Math.min(a.size, b.size));
}

function computeAvailabilityScore(availA, availB) {
  const a = normalize(availA);
  const b = normalize(availB);
  if (!a || !b) return 5;
  if (a === b || a.includes('flexible') || b.includes('flexible')) return 10;
  const overlap = computeTokenOverlap(a, b);
  return Math.round(overlap * 10);
}

function computePreferenceScore(prefA, prefB) {
  const a = normalize(prefA);
  const b = normalize(prefB);
  if (!a || !b) return 5;
  if (a === b) return 10;
  if (a.includes('video') && b.includes('video')) return 9;
  if (a.includes('project') && b.includes('project')) return 9;
  const overlap = computeTokenOverlap(a, b);
  return Math.max(4, Math.round(overlap * 10));
}

function computeExperienceScore(levelA, levelB) {
  const a = EXPERIENCE_ORDER[normalize(levelA)] || 2;
  const b = EXPERIENCE_ORDER[normalize(levelB)] || 2;
  const diff = Math.abs(a - b);
  if (diff === 0) return 12;
  if (diff === 1) return 10;
  if (diff === 2) return 7;
  return 5;
}

/**
 * Computes deterministic compatibility between currentUser and candidateUser.
 */
export function calculateMatch(currentUser, candidateUser) {
  const userTeach = Array.isArray(currentUser.teach) ? currentUser.teach : [];
  const userLearn = Array.isArray(currentUser.learn) ? currentUser.learn : [];
  const candTeach = Array.isArray(candidateUser.teach) ? candidateUser.teach : [];
  const candLearn = Array.isArray(candidateUser.learn) ? candidateUser.learn : [];

  // 1. Direct Mutual Exchange (up to 68 points combined with related cluster matches)
  const candTeachesUser = findDirectMatches(userLearn, candTeach);
  const userTeachesCand = findDirectMatches(candLearn, userTeach);

  const learnCoverage = userLearn.length > 0 ? candTeachesUser.length / userLearn.length : 0;
  const teachCoverage = candLearn.length > 0 ? userTeachesCand.length / candLearn.length : 0;

  let mutualScore = Math.round(learnCoverage * 30 + teachCoverage * 30);
  if (candTeachesUser.length > 0 && userTeachesCand.length > 0) {
    mutualScore += 8; // True bidirectional exchange bonus
  }
  mutualScore = Math.min(68, mutualScore);

  // 2. Related / Semantically Similar Skills (fills up to 16 points, combined skill cap 68)
  const relatedForUser = findRelatedMatches(userLearn, candTeach, candTeachesUser);
  const relatedForCand = findRelatedMatches(candLearn, userTeach, userTeachesCand);
  const relatedCount = relatedForUser.length + relatedForCand.length;
  const relatedScore = Math.min(16, relatedCount * 6, Math.max(0, 68 - mutualScore));

  // 3. Experience Compatibility (up to 12 points)
  const experienceScore = computeExperienceScore(
    currentUser.experienceLevel || currentUser.experience_level,
    candidateUser.experienceLevel || candidateUser.experience_level
  );

  // 4. Availability Compatibility (up to 10 points)
  const availabilityScore = computeAvailabilityScore(
    currentUser.availability,
    candidateUser.availability
  );

  // 5. Learning Preference Compatibility (up to 10 points)
  const preferenceScore = computePreferenceScore(
    currentUser.learningPreference || currentUser.learning_preferences,
    candidateUser.learningPreference || candidateUser.learning_preferences
  );

  const rawTotal = mutualScore + relatedScore + experienceScore + availabilityScore + preferenceScore;
  const score = Math.max(0, Math.min(100, rawTotal));

  const isMutual = candTeachesUser.length > 0 && userTeachesCand.length > 0;

  return {
    score,
    isMutual,
    candTeachesUser,
    userTeachesCand,
    relatedMatches: [...relatedForUser, ...relatedForCand],
    breakdown: {
      mutualSkills: { score: mutualScore, max: 68 },
      relatedSkills: { score: relatedScore, max: 16 },
      experience: { score: experienceScore, max: 12 },
      availability: { score: availabilityScore, max: 10 },
      preferences: { score: preferenceScore, max: 10 },
    },
    summary: buildLocalExplanation(currentUser, candidateUser, {
      score,
      isMutual,
      candTeachesUser,
      userTeachesCand,
      relatedMatches: [...relatedForUser, ...relatedForCand],
    }),
  };
}

function buildLocalExplanation(currentUser, candidateUser, info) {
  const name = candidateUser.name || candidateUser.full_name || 'This partner';
  if (info.isMutual) {
    return `${name} is a strong mutual match (${info.score}%): they can teach you ${info.candTeachesUser.join(', ')} while learning ${info.userTeachesCand.join(', ')} from you.`;
  }
  if (info.candTeachesUser.length > 0) {
    return `${name} can teach you ${info.candTeachesUser.join(', ')}. Consider sharing your expertise in ${(currentUser.teach || []).slice(0, 2).join(', ') || 'your core skills'} during a session.`;
  }
  if (info.userTeachesCand.length > 0) {
    return `${name} wants to learn ${info.userTeachesCand.join(', ')} from you, creating a good mentoring opportunity.`;
  }
  if (info.relatedMatches.length > 0) {
    const first = info.relatedMatches[0];
    return `${name} works in an adjacent skill cluster (${first.related} ↔ ${first.want}), ideal for cross-disciplinary collaboration.`;
  }
  return `${name} matches your learning preferences and availability for exploratory skill sharing.`;
}

export function rankMatches(currentUser, candidates) {
  return candidates
    .filter((c) => c.id !== currentUser.id)
    .map((candidate) => ({
      user: candidate,
      match: calculateMatch(currentUser, candidate),
    }))
    .sort((a, b) => b.match.score - a.match.score);
}
