import { logout, requireAuth } from './auth.js';
import {
  computeProfileCompletion,
  escapeHtml,
  formatMeetingDate,
  mountSidebar,
  renderAvatarHtml,
  showToast,
} from './main.js';
import {
  getAcceptedConnectionIds,
  getConnectionBetween,
  getUnreadCount,
  getUserById,
  getUserMeetings,
  getUsers,
  requestConnection,
} from './storage.js';
import { rankPartners } from './skill-matching.js';
import { requestAiRecommendations } from './gemini-service.js';

const currentUser = requireAuth();
if (!currentUser) throw new Error('Redirecting to login');

const unreadCount = getUnreadCount(currentUser.id);
mountSidebar('dashboard', currentUser, unreadCount);
document.getElementById('sidebarLogoutBtn')?.addEventListener('click', logout);

// Greeting
const firstName = (currentUser.name || 'Learner').split(' ')[0];
document.getElementById('welcomeHeading').textContent = `Welcome back, ${firstName}`;
document.getElementById('welcomeSub').textContent =
  currentUser.teach.length && currentUser.learn.length
    ? `Teaching ${currentUser.teach.join(', ')} · Learning ${currentUser.learn.join(', ')}`
    : 'Add the skills you teach and want to learn to sharpen your match scores.';

// Metrics
const allUsers = getUsers();
const acceptedIds = getAcceptedConnectionIds(currentUser.id);
const meetings = getUserMeetings(currentUser.id);
const upcomingMeetings = meetings.filter(
  (m) => (m.status === 'scheduled' || m.status === 'pending') && new Date(m.scheduledAt).getTime() >= Date.now() - 3600000
);
const completedCount = meetings.filter((m) => m.status === 'completed').length + (currentUser.completedSessions || 0);
const completionPct = computeProfileCompletion(currentUser);
const progressPct = Math.min(100, completedCount * 10);

document.getElementById('metricsGrid').innerHTML = `
  <div class="metric-card">
    <span class="metric-label">Profile Completion</span>
    <span class="metric-value tabular-nums">${completionPct}%</span>
    <div class="metric-bar"><div class="metric-bar-fill" style="width:${completionPct}%"></div></div>
    <span class="metric-sub">${completionPct === 100 ? 'Ready for mutual matches' : 'Complete bio and goals'}</span>
  </div>
  <div class="metric-card">
    <span class="metric-label">Skills I Teach</span>
    <span class="metric-value tabular-nums">${currentUser.teach.length}</span>
    <span class="metric-sub">${escapeHtml(currentUser.teach.join(', ') || 'None added yet')}</span>
  </div>
  <div class="metric-card">
    <span class="metric-label">Skills I Want to Learn</span>
    <span class="metric-value tabular-nums">${currentUser.learn.length}</span>
    <span class="metric-sub">${escapeHtml(currentUser.learn.join(', ') || 'None added yet')}</span>
  </div>
  <div class="metric-card">
    <span class="metric-label">Total Connections</span>
    <span class="metric-value tabular-nums">${acceptedIds.length}</span>
    <span class="metric-sub">${unreadCount} unread message${unreadCount === 1 ? '' : 's'}</span>
  </div>
  <div class="metric-card">
    <span class="metric-label">Upcoming Meetings</span>
    <span class="metric-value tabular-nums">${upcomingMeetings.length}</span>
    <span class="metric-sub">${upcomingMeetings.length ? escapeHtml(formatMeetingDate(upcomingMeetings[0].scheduledAt)) : 'No sessions scheduled'}</span>
  </div>
  <div class="metric-card">
    <span class="metric-label">Learning Progress</span>
    <span class="metric-value tabular-nums">${completedCount}</span>
    <div class="metric-bar"><div class="metric-bar-fill" style="width:${progressPct}%"></div></div>
    <span class="metric-sub">Completed skill-exchange sessions</span>
  </div>
`;

// Upcoming meetings panel
const upcomingHost = document.getElementById('upcomingMeetingsHost');
if (upcomingMeetings.length === 0) {
  upcomingHost.innerHTML = `<p class="text-secondary" style="font-size:0.875rem">No upcoming video sessions yet. Open any partner profile to schedule one.</p>`;
} else {
  upcomingHost.innerHTML = upcomingMeetings
    .slice(0, 3)
    .map((m) => {
      const otherId = m.hostId === currentUser.id ? m.participantId : m.hostId;
      const other = getUserById(otherId);
      const statusText = m.status === 'pending' ? 'Invitation pending' : 'Confirmed';
      return `<div class="upcoming-item">
        <strong>${escapeHtml(m.title)}</strong>
        <div class="meta-line">
          <span>with ${escapeHtml(other?.name || 'Partner')}</span>
          <span class="meta-sep">·</span>
          <span>${escapeHtml(formatMeetingDate(m.scheduledAt))}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px;gap:8px">
          <span class="text-muted" style="font-size:0.78rem">${statusText}</span>
          <a class="btn btn-primary btn-sm" href="./video-call.html?room=${encodeURIComponent(m.roomId)}&meetingId=${encodeURIComponent(m.id)}">Join Call</a>
        </div>
      </div>`;
    })
    .join('');
}

// Render recommended matches
const ranked = rankPartners(currentUser, allUsers);
const matchesHost = document.getElementById('recommendedMatchesHost');

function renderMatches(list, aiReasonsMap = new Map()) {
  if (list.length === 0) {
    matchesHost.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>No partners found</h3><p>Add skills in your profile to receive personalized matches.</p></div>`;
    return;
  }

  matchesHost.innerHTML = list
    .slice(0, 6)
    .map(({ user, match }) => {
      const conn = getConnectionBetween(currentUser.id, user.id);
      let connectLabel = 'Connect';
      let connectDisabled = '';
      if (conn?.status === 'accepted') {
        connectLabel = 'Connected';
        connectDisabled = 'disabled';
      } else if (conn?.status === 'pending') {
        connectLabel = conn.senderId === currentUser.id ? 'Pending' : 'Respond';
        if (conn.senderId === currentUser.id) connectDisabled = 'disabled';
      }
      const reason = aiReasonsMap.get(user.id) || match.summary;

      return `<article class="partner-card">
        <div class="partner-head">
          <div class="partner-identity">
            ${renderAvatarHtml(user, 'avatar-md')}
            <div style="min-width:0">
              <h3>${escapeHtml(user.name)}</h3>
              <div class="meta-line">
                <span>${escapeHtml(user.experienceLevel)}</span>
                <span class="meta-sep">·</span>
                <span>${escapeHtml(user.availability)}</span>
              </div>
            </div>
          </div>
          <div class="partner-score tabular-nums" title="Deterministic compatibility score">${match.score}%</div>
        </div>
        <p class="partner-bio">${escapeHtml(reason)}</p>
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
        <div class="partner-actions">
          <a class="btn btn-secondary btn-sm" href="./profile.html?id=${encodeURIComponent(user.id)}">Profile</a>
          <button type="button" class="btn btn-primary btn-sm" data-connect-id="${escapeHtml(user.id)}" ${connectDisabled}>${connectLabel}</button>
          <a class="btn btn-secondary btn-sm" href="./messages.html?user=${encodeURIComponent(user.id)}">Message</a>
        </div>
      </article>`;
    })
    .join('');

  matchesHost.querySelectorAll('[data-connect-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-connect-id');
      requestConnection(currentUser.id, targetId);
      btn.textContent = 'Pending';
      btn.disabled = true;
      showToast('Connection request sent.', 'success');
    });
  });
}

renderMatches(ranked);

// AI Recommendations Trigger
const aiPanel = document.getElementById('aiInsightsBody');
const runAiBtn = document.getElementById('runAiAnalysisBtn');

runAiBtn?.addEventListener('click', async () => {
  runAiBtn.disabled = true;
  runAiBtn.textContent = 'Analyzing...';
  aiPanel.innerHTML = `<div class="skeleton" style="height:14px;width:90%"></div><div class="skeleton" style="height:14px;width:72%"></div>`;

  const result = await requestAiRecommendations(currentUser, allUsers);
  runAiBtn.disabled = false;
  runAiBtn.textContent = 'Refresh AI Insights';

  if (result.aiAvailable && result.ai) {
    const reasonsMap = new Map();
    (result.ai.partnerInsights || []).forEach((item) => {
      reasonsMap.set(item.partnerId, `${item.reason} Focus: ${item.suggestedFocus}`);
    });
    renderMatches(ranked, reasonsMap);

    const suggestedSkills = (result.ai.recommendedSkillsToAdd || []).join(', ');
    aiPanel.innerHTML = `
      <p style="color:var(--text)">${escapeHtml(result.ai.overview)}</p>
      ${suggestedSkills ? `<p><strong style="color:var(--text)">Consider adding:</strong> ${escapeHtml(suggestedSkills)}</p>` : ''}
      <span class="text-muted" style="font-size:0.75rem">Powered by Gemini using deterministic compatibility scores</span>
    `;
    showToast('AI match analysis updated.', 'success');
  } else {
    aiPanel.innerHTML = `
      <div class="notice notice-warning">${escapeHtml(result.notice || 'AI service unavailable. Deterministic match scores are displayed.')}</div>
    `;
  }
});
