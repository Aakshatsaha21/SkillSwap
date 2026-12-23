import crypto from 'crypto';

/**
 * Generates a unique, URL-safe Jitsi room identifier scoped to SkillSwap.
 * Note: Public meet.jit.si rooms are not private solely due to randomness.
 * Production deployments with strict privacy should run self-hosted Jitsi with JWT auth.
 */
export function generateRoomId(topic = 'session') {
  const slug = String(topic || 'session')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'session';
  const token = crypto.randomBytes(6).toString('hex');
  return `SkillSwap-${slug}-${token}`;
}

export function isValidRoomId(roomId) {
  if (typeof roomId !== 'string') return false;
  return /^[A-Za-z0-9_-]{8,100}$/.test(roomId.trim());
}

export function validateScheduledDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { valid: false, error: 'Invalid date and time.' };
  }
  return { valid: true, iso: date.toISOString() };
}
