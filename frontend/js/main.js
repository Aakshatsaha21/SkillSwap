/**
 * Shared UI helpers, safe escaping, brand SVG, toast notifications, and app shell rendering.
 */

export const SKILL_CATALOG = [
  'React',
  'JavaScript',
  'HTML & CSS',
  'UI/UX Design',
  'Figma',
  'Graphic Design',
  'Canva',
  'Python',
  'Machine Learning',
  'Data Analytics',
  'SQL',
  'Java',
  'Node.js',
  'Backend Development',
  'Android Development',
  'Video Editing',
  'Motion Graphics',
  'Photography',
  'Photo Editing',
  'Digital Marketing',
  'SEO',
  'Content Writing',
  'Communication',
];

export const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Mentor'];

export const LEARNING_PREFERENCES = [
  '1-on-1 Live Video',
  'Project-Based Exchange',
  'Screen-Share Walkthrough',
  'Async Chat + Weekly Call',
];

export const AVAILABILITY_OPTIONS = [
  'Weekday Evenings',
  'Weekends',
  'Flexible Schedule',
  'Mornings',
];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('./') || trimmed.startsWith('../') || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function getInitials(name) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
}

const AVATAR_PALETTES = [
  'linear-gradient(135deg, #4F46E5, #2563EB)',
  'linear-gradient(135deg, #7C5CFC, #4F46E5)',
  'linear-gradient(135deg, #2563EB, #0EA5E9)',
  'linear-gradient(135deg, #6366F1, #8B5CF6)',
  'linear-gradient(135deg, #3B82F6, #1D4ED8)',
  'linear-gradient(135deg, #5B21B6, #4F46E5)',
];

export function getAvatarGradient(seed) {
  let hash = 0;
  const str = String(seed || 'skillswap');
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function renderAvatarHtml(user, sizeClass = '') {
  const src = safeUrl(user?.avatar || user?.profile_picture || '');
  const initials = escapeHtml(getInitials(user?.name || user?.full_name));
  const bg = getAvatarGradient(user?.id || user?.name);
  const alt = escapeHtml(`${user?.name || 'User'} portrait`);

  if (src) {
    return `<div class="avatar ${sizeClass}" style="background:${bg}">
      <img src="${escapeHtml(src)}" alt="${alt}" referrerpolicy="no-referrer" onerror="this.remove();" />
    </div>`;
  }
  return `<div class="avatar ${sizeClass}" style="background:${bg}" aria-label="${alt}">${initials}</div>`;
}

export function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(6px)';
    window.setTimeout(() => toast.remove(), 220);
  }, 3600);
}

export function formatRelativeTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatMeetingDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export function computeProfileCompletion(user) {
  if (!user) return 0;
  let score = 0;
  if (user.name?.trim()) score += 15;
  if (user.bio?.trim()) score += 20;
  if (Array.isArray(user.teach) && user.teach.length > 0) score += 20;
  if (Array.isArray(user.learn) && user.learn.length > 0) score += 20;
  if (user.availability?.trim()) score += 10;
  if (user.learningPreference?.trim()) score += 5;
  if (user.learningGoals?.trim()) score += 10;
  return Math.min(100, score);
}

export function initPublicTopbar() {
  const toggle = document.getElementById('mobileMenuBtn');
  const nav = document.getElementById('publicNav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('mobile-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('mobile-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

export function getBrandSvg() {
  return `<svg class="brand-logo-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="url(#ssBrandGrad)" />
    <path d="M9 12.5H21M21 12.5L17.5 9M21 12.5L17.5 16" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M23 19.5H11M11 19.5L14.5 16M11 19.5L14.5 23" stroke="#E0E7FF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
    <defs>
      <linearGradient id="ssBrandGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop stop-color="#7C5CFC" />
        <stop offset="1" stop-color="#3B82F6" />
      </linearGradient>
    </defs>
  </svg>`;
}

const NAV_ITEMS = [
  {
    href: './dashboard.html',
    key: 'dashboard',
    label: 'Dashboard',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  },
  {
    href: './discover.html',
    key: 'discover',
    label: 'Discover',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  },
  {
    href: './messages.html',
    key: 'messages',
    label: 'Messages',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  },
  {
    href: './meetings.html',
    key: 'meetings',
    label: 'Meetings',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  },
  {
    href: './profile.html',
    key: 'profile',
    label: 'Profile',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>',
  },
  {
    href: './settings.html',
    key: 'settings',
    label: 'Settings',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  },
];

export function mountSidebar(activeKey, currentUser, unreadCount = 0) {
  const host = document.getElementById('appSidebar');
  const overlay = document.getElementById('sidebarOverlay');
  if (!host) return;

  const linksHtml = NAV_ITEMS.map((item) => {
    const badge = item.key === 'messages' && unreadCount > 0 ? `<span class="sidebar-badge">${unreadCount}</span>` : '';
    return `<a class="sidebar-link ${activeKey === item.key ? 'active' : ''}" href="${item.href}">
      ${item.icon}
      <span>${item.label}</span>
      ${badge}
    </a>`;
  }).join('');

  host.innerHTML = `
    <div class="sidebar-brand">
      <a class="brand-mark" href="./index.html">
        ${getBrandSvg()}
        <span>SkillSwap</span>
      </a>
    </div>
    <nav class="sidebar-nav" aria-label="Workspace navigation">
      ${linksHtml}
    </nav>
    <div class="sidebar-footer">
      <a class="sidebar-user" href="./profile.html">
        ${renderAvatarHtml(currentUser, 'avatar-sm')}
        <div class="sidebar-user-meta">
          <div class="sidebar-user-name">${escapeHtml(currentUser?.name || 'Guest')}</div>
          <div class="sidebar-user-mode">Demo Mode</div>
        </div>
      </a>
      <button type="button" class="btn btn-secondary btn-sm btn-block" id="sidebarLogoutBtn">Log Out</button>
    </div>
  `;

  const menuToggle = document.getElementById('appMenuBtn');
  if (menuToggle && overlay) {
    menuToggle.addEventListener('click', () => {
      host.classList.toggle('open');
      overlay.classList.toggle('open');
    });
    overlay.addEventListener('click', () => {
      host.classList.remove('open');
      overlay.classList.remove('open');
    });
  }
}

export function openModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.add('open');
}

export function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.remove('open');
}

export function wireModalDismiss(modalId) {
  const el = document.getElementById(modalId);
  if (!el) return;
  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal(modalId);
  });
  el.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(modalId));
  });
}
