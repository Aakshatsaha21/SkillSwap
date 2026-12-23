/**
 * Meeting scheduling service wrapping backend room generation & Demo Mode storage.
 */
import { apiUrl } from './config.js';
import { createDemoMeeting, getUserMeetings, updateDemoMeetingStatus } from './storage.js';

function createLocalRoomId(topic = 'session') {
  const slug = String(topic || 'session')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 26) || 'session';
  const bytes = new Uint8Array(6);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `SkillSwap-${slug}-${hex}`;
}

export async function generateMeetingRoomId(topic) {
  try {
    const res = await fetch(apiUrl('/api/meetings/generate-room'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.roomId) return data.roomId;
    }
  } catch {
    // Fallback to local Web Crypto room ID generator
  }
  return createLocalRoomId(topic);
}

export async function scheduleMeeting({ hostId, participantId, title, notes, scheduledAt, durationMinutes }) {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Please choose a valid meeting date and time.');
  }
  const roomId = await generateMeetingRoomId(title);
  return createDemoMeeting({
    hostId,
    participantId,
    roomId,
    title: String(title || 'Skill Exchange Session').trim(),
    notes: String(notes || '').trim(),
    scheduledAt: date.toISOString(),
    durationMinutes: Number(durationMinutes) || 45,
  });
}

export function listMeetingsForUser(userId) {
  return getUserMeetings(userId);
}

export function acceptMeeting(meetingId) {
  return updateDemoMeetingStatus(meetingId, 'scheduled');
}

export function declineMeeting(meetingId) {
  return updateDemoMeetingStatus(meetingId, 'cancelled');
}

export function completeMeeting(meetingId) {
  return updateDemoMeetingStatus(meetingId, 'completed');
}

export function isValidRoomId(roomId) {
  return typeof roomId === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(roomId.trim());
}
