import { logout, requireAuth } from './auth.js';
import {
  SKILL_CATALOG,
  escapeHtml,
  getQueryParam,
  mountSidebar,
  renderAvatarHtml,
  showToast,
} from './main.js';
import {
  getConnectionBetween,
  getUnreadCount,
  getUsers,
  requestConnection,
} from './storage.js';
import { rankPartners } from './skill-matching.js';

const currentUser = requireAuth();
if (!currentUser) throw new Error('Redirecting');

mountSidebar('discover', currentUser, getUnreadCount(currentUser.id));
document.getElementById('sidebarLogoutBtn')?.addEventListener('click', logout);

const searchInput = document.getElementById('discoverSearch');
const teachSelect = document.getElementById('filterTeach');
const learnSelect = document.getElementById('filterLearn');
const levelSelect = document.getElementById('filterLevel');
const sortSelect = document.getElementById('filterSort');
const resultsHost = document.getElementById('discoverResults');
const countLabel = document.getElementById('discoverCount');

// Populate skill filters
const skillOptions = `<option value="">All Skills</option>${SKILL_CATALOG.map(
  (s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`
).join('')}`;
teachSelect.innerHTML = skillOptions;
learnSelect.innerHTML = skillOptions;

// Pre-fill query skill if linked from landing page
const initialSkill = getQueryParam('skill');
if (initialSkill) {
  searchInput.value = initialSkill;
}

const rankedAll = rankPartners(currentUser, getUsers());

function render() {
  const q = searchInput.value.trim().toLowerCase();
  const teachFilter = teachSelect.value.toLowerCase();
  const learnFilter = learnSelect.value.toLowerCase();
  const levelFilter = levelSelect.value.toLowerCase();
  const sortMode = sortSelect.value;

  let filtered = rankedAll.filter(({ user }) => {
    const matchesSearch =
      !q ||
      user.name.toLowerCase().includes(q) ||
      user.bio.toLowerCase().includes(q) ||
      user.teach.some((s) => s.toLowerCase().includes(q)) ||
      user.learn.some((s) => s.toLowerCase().includes(q));

    const matchesTeach = !teachFilter || user.teach.some((s) => s.toLowerCase().includes(teachFilter));
    const matchesLearn = !learnFilter || user.learn.some((s) => s.toLowerCase().includes(learnFilter));
    const matchesLevel = !levelFilter || user.experienceLevel.toLowerCase() === levelFilter;

    return matchesSearch && matchesTeach && matchesLearn && matchesLevel;
  });

  if (sortMode === 'name') {
    filtered = [...filtered].sort((a, b) => a.user.name.localeCompare(b.user.name));
  } else if (sortMode === 'sessions') {
    filtered = [...filtered].sort((a, b) => (b.user.completedSessions || 0) - (a.user.completedSessions || 0));
  } else if (sortMode === 'mutual') {
    filtered = [...filtered].sort((a, b) => Number(b.match.isMutual) - Number(a.match.isMutual) || b.match.score - a.match.score);
  } else {
    filtered = [...filtered].sort((a, b) => b.match.score - a.match.score);
  }

  countLabel.textContent = `${filtered.length} partner${filtered.length === 1 ? '' : 's'} shown`;

  if (filtered.length === 0) {
    resultsHost.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <h3>No matching partners</h3>
      <p>Try widening your search query or clearing one of the active filters.</p>
      <button type="button" class="btn btn-secondary btn-sm" id="clearFiltersBtn">Clear Filters</button>
    </div>`;
    document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
      searchInput.value = '';
      teachSelect.value = '';
      learnSelect.value = '';
      levelSelect.value = '';
      sortSelect.value = 'compatibility';
      render();
    });
    return;
  }

  resultsHost.innerHTML = filtered
    .map(({ user, match }) => {
      const conn = getConnectionBetween(currentUser.id, user.id);
      let connectText = 'Connect';
      let connectDisabled = '';
      if (conn?.status === 'accepted') {
        connectText = 'Connected';
        connectDisabled = 'disabled';
      } else if (conn?.status === 'pending' && conn.senderId === currentUser.id) {
        connectText = 'Pending';
        connectDisabled = 'disabled';
      }

      const mutualNote = match.isMutual ? 'Mutual exchange · ' : '';

      return `<article class="partner-card">
        <div class="partner-head">
          <div class="partner-identity">
            ${renderAvatarHtml(user, 'avatar-md')}
            <div style="min-width:0">
              <h3>${escapeHtml(user.name)}</h3>
              <div class="meta-line">
                <span>${escapeHtml(user.experienceLevel)}</span>
                <span class="meta-sep">·</span>
                <span>${escapeHtml(user.completedSessions || 0)} sessions</span>
              </div>
            </div>
          </div>
          <div class="partner-score tabular-nums">${match.score}%</div>
        </div>
        <p class="partner-bio">${escapeHtml(user.bio || 'Ready to collaborate and trade practical skills.')}</p>
        <div class="partner-skills">
          <div class="partner-skill-row">
            <span class="partner-skill-key">Teaches</span>
            <span class="partner-skill-val">${escapeHtml(user.teach.join(', ') || '—')}</span>
          </div>
          <div class="partner-skill-row">
            <span class="partner-skill-key">Learns</span>
            <span class="partner-skill-val">${escapeHtml(user.learn.join(', ') || '—')}</span>
          </div>
        </div>
        <div class="meta-line" style="font-size:0.78rem">
          <span>${mutualNote}${escapeHtml(user.availability)}</span>
        </div>
        <div class="partner-actions">
          <a class="btn btn-secondary btn-sm" href="./profile.html?id=${encodeURIComponent(user.id)}">View Profile</a>
          <button type="button" class="btn btn-primary btn-sm" data-connect-id="${escapeHtml(user.id)}" ${connectDisabled}>${connectText}</button>
        </div>
      </article>`;
    })
    .join('');

  resultsHost.querySelectorAll('[data-connect-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-connect-id');
      requestConnection(currentUser.id, targetId);
      btn.textContent = 'Pending';
      btn.disabled = true;
      showToast('Connection request sent.', 'success');
    });
  });
}

[searchInput, teachSelect, learnSelect, levelSelect, sortSelect].forEach((el) => {
  el?.addEventListener('input', render);
  el?.addEventListener('change', render);
});

render();
