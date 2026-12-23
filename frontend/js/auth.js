/**
 * Authentication module supporting Demo Mode (LocalStorage + SHA-256 hashed credentials)
 * and backend capability detection for Supabase production mode.
 */
import { ensureDemoSeeded, getSessionUserId, getUserById, getUsers, saveUser, setSessionUserId } from './storage.js';
import { apiUrl } from './config.js';

const CRED_KEY = 'skillswap_demo_creds_v1';

async function hashPassword(password) {
  const enc = new TextEncoder().encode(`skillswap_demo_salt::${password}`);
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback non-empty digest for constrained contexts
  let h = 0;
  for (let i = 0; i < password.length; i += 1) {
    h = ((h << 5) - h + password.charCodeAt(i)) | 0;
  }
  return `fb_${Math.abs(h).toString(16)}`;
}

function readCreds() {
  try {
    return JSON.parse(window.localStorage.getItem(CRED_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeCreds(creds) {
  window.localStorage.setItem(CRED_KEY, JSON.stringify(creds));
}

export function getCurrentUser() {
  ensureDemoSeeded();
  const id = getSessionUserId();
  if (!id) return null;
  return getUserById(id);
}

/**
 * Ensures authenticated workspace pages have an active session.
 * Redirects unauthenticated visitors to login.html.
 */
export function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.replace('./login.html');
    return null;
  }
  return user;
}

export async function loginDemo(email, password) {
  ensureDemoSeeded();
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail || !password) {
    throw new Error('Please enter both your email and password.');
  }

  const users = getUsers();
  const user = users.find((u) => (u.email || '').toLowerCase() === normEmail);
  if (!user) {
    throw new Error('No account found with that email. Try a demo account below or register.');
  }

  const creds = readCreds();
  if (creds[normEmail]) {
    const hashed = await hashPassword(password);
    if (creds[normEmail] !== hashed) {
      throw new Error('Incorrect password. Please try again.');
    }
  } else if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  setSessionUserId(user.id);
  return user;
}

export function quickDemoLogin(userId) {
  ensureDemoSeeded();
  const user = getUserById(userId);
  if (!user) throw new Error('Demo account not found.');
  setSessionUserId(user.id);
  return user;
}

export async function registerDemo({ name, email, password, avatar = '' }) {
  ensureDemoSeeded();
  const cleanName = String(name || '').trim();
  const normEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2) throw new Error('Please enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) throw new Error('Please enter a valid email address.');
  if (String(password || '').length < 6) throw new Error('Password must be at least 6 characters.');

  const existing = getUsers().find((u) => (u.email || '').toLowerCase() === normEmail);
  if (existing) throw new Error('An account with that email already exists. Please log in instead.');

  const id = `u_${Date.now()}`;
  const newUser = saveUser({
    id,
    name: cleanName,
    email: normEmail,
    avatar,
    bio: '',
    teach: [],
    learn: [],
    experienceLevel: 'Intermediate',
    learningPreference: '1-on-1 Live Video',
    availability: 'Weekends',
    learningGoals: '',
    portfolioUrl: '',
    completedSessions: 0,
    online: true,
    createdAt: new Date().toISOString(),
  });

  const creds = readCreds();
  creds[normEmail] = await hashPassword(password);
  writeCreds(creds);

  setSessionUserId(id);
  return newUser;
}

export function completeOnboarding(userId, profileUpdates) {
  const existing = getUserById(userId);
  if (!existing) throw new Error('User session not found.');
  return saveUser({
    ...existing,
    ...profileUpdates,
  });
}

export function logout() {
  setSessionUserId(null);
  window.location.href = './login.html';
}

export async function fetchServerStatus() {
  try {
    const res = await fetch(apiUrl('/api/auth/status'));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
