
import { logout, requireAuth } from './auth.js';
import {
  SKILL_CATALOG,
  closeModal,
  escapeHtml,
  formatRelativeTime,
  getQueryParam,
  mountSidebar,
  openModal,
  renderAvatarHtml,
  safeUrl,
  showToast,
  wireModalDismiss,
} from './main.js';
import {
  addReview,
  getConnectionBetween,
  getReviewsForUser,
  getUnreadCount,
  getUserById,
  requestConnection,
  saveUser,
  updateConnectionStatus,
} from './storage.js';
import { calculateMatchScore } from './skill-matching.js';
import {
  requestLearningRoadmap,
  requestProfileSuggestions,
  requestSkillMatchAnalysis,
} from './gemini-service.js';
import { scheduleMeeting } from './meeting-service.js';

const currentUser = requireAuth();
if (!currentUser) throw new Error('Redirecting');

const profileId = getQueryParam('id') || currentUser.id;
const isOwnProfile = profileId === currentUser.id;
let profileUser = getUserById(profileId) || currentUser;

mountSidebar(
  isOwnProfile ? 'profile' : 'discover',
  currentUser,
  getUnreadCount(currentUser.id)
);

document.getElementById('sidebarLogoutBtn')?.addEventListener('click', logout);

wireModalDismiss('editProfileModal');
wireModalDismiss('scheduleModal');
wireModalDismiss('reviewModal');

function renderHero() {
  const conn = !isOwnProfile
    ? getConnectionBetween(currentUser.id, profileUser.id)
    : null;

  const reviews = getReviewsForUser(profileUser.id);

  const avgRating = reviews.length
    ? (
        reviews.reduce((sum, r) => sum + r.rating, 0) /
        reviews.length
      ).toFixed(1)
    : 'New';

  let actionsHtml = '';

  if (isOwnProfile) {
    actionsHtml = `
      <button type="button" class="btn btn-primary" id="openEditProfileBtn">Edit Profile</button>
      <button type="button" class="btn btn-secondary" id="aiImproveProfileBtn">AI Profile Suggestions</button>
    `;
  } else {
    let connectBtn = `
      <button type="button" class="btn btn-primary" id="connectBtn">Connect</button>
    `;

    if (conn?.status === 'accepted') {
      connectBtn = `
        <button type="button" class="btn btn-secondary" disabled>Connected</button>
      `;
    } else if (
      conn?.status === 'pending' &&
      conn.senderId === currentUser.id
    ) {
      connectBtn = `
        <button type="button" class="btn btn-secondary" disabled>Request Pending</button>
      `;
    } else if (
      conn?.status === 'pending' &&
      conn.receiverId === currentUser.id
    ) {
      connectBtn = `
        <button type="button" class="btn btn-primary" id="acceptConnBtn">Accept Request</button>
      `;
    }

    actionsHtml = `
      ${connectBtn}
      <a class="btn btn-secondary" href="./messages.html?user=${encodeURIComponent(profileUser.id)}">Message</a>
      <button type="button" class="btn btn-secondary" id="openScheduleBtn">Schedule Meeting</button>
    `;
  }

  const safePortfolio = safeUrl(profileUser.portfolioUrl);

  document.getElementById('profileHero').innerHTML = `
    <div class="profile-hero-main">
      ${renderAvatarHtml(profileUser, 'avatar-xl')}
      <div class="profile-hero-info">
        <h1>${escapeHtml(profileUser.name)}</h1>
        <div class="meta-line">
          <span>${escapeHtml(profileUser.experienceLevel)}</span>
          <span class="meta-sep">·</span>
          <span>${escapeHtml(profileUser.availability)}</span>
          <span class="meta-sep">·</span>
          <span>${escapeHtml(profileUser.completedSessions || 0)} sessions</span>
          <span class="meta-sep">·</span>
          <span>Rating ${avgRating}</span>
        </div>
        ${
          safePortfolio
            ? `<a class="text-accent" style="font-size:0.85rem;margin-top:4px" href="${escapeHtml(safePortfolio)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safePortfolio)}</a>`
            : ''
        }
      </div>
    </div>
    <div class="profile-hero-actions">${actionsHtml}</div>
  `;

  document.getElementById('openEditProfileBtn')
    ?.addEventListener('click', openEditModal);

  document.getElementById('openScheduleBtn')
    ?.addEventListener('click', () => {
      const defaultDate = new Date(Date.now() + 86400000);
      defaultDate.setMinutes(0, 0, 0);

      document.getElementById('mtgDateInput').value =
        defaultDate.toISOString().slice(0, 16);

      document.getElementById('mtgTitleInput').value =
        `${profileUser.teach[0] || 'Skill'} ↔ ${currentUser.teach[0] || 'Skill'} Exchange`;

      openModal('scheduleModal');
    });

  document.getElementById('connectBtn')
    ?.addEventListener('click', () => {
      requestConnection(currentUser.id, profileUser.id);
      showToast(
        `Connection request sent to ${profileUser.name}.`,
        'success'
      );
      renderHero();
    });

  document.getElementById('acceptConnBtn')
    ?.addEventListener('click', () => {
      const c = getConnectionBetween(
        currentUser.id,
        profileUser.id
      );

      if (c) updateConnectionStatus(c.id, 'accepted');

      showToast(
        `You are now connected with ${profileUser.name}.`,
        'success'
      );

      renderHero();
    });

  document.getElementById('aiImproveProfileBtn')
    ?.addEventListener('click', runProfileSuggestions);
}

function renderDetails() {
  document.getElementById('profileDetails').innerHTML = `
    <div class="profile-section">
      <h2>About</h2>
      <p class="profile-skill-text" style="color:var(--text-secondary)">
        ${escapeHtml(profileUser.bio || 'No bio added yet.')}
      </p>
      <hr class="divider" />
      <div class="detail-list">
        <div class="detail-item">
          <span class="detail-item-label">Skills I Can Teach</span>
          <span class="detail-item-value">${escapeHtml(profileUser.teach.join(', ') || 'None specified')}</span>
        </div>
        <div class="detail-item">
          <span class="detail-item-label">Skills I Want to Learn</span>
          <span class="detail-item-value">${escapeHtml(profileUser.learn.join(', ') || 'None specified')}</span>
        </div>
        <div class="detail-item">
          <span class="detail-item-label">Preferred Learning Method</span>
          <span class="detail-item-value">${escapeHtml(profileUser.learningPreference)}</span>
        </div>
        <div class="detail-item">
          <span class="detail-item-label">Availability</span>
          <span class="detail-item-value">${escapeHtml(profileUser.availability)}</span>
        </div>
      </div>
      ${
        profileUser.learningGoals
          ? `<hr class="divider" /><div class="detail-item"><span class="detail-item-label">Learning Goals</span><span class="detail-item-value" style="color:var(--text-secondary)">${escapeHtml(profileUser.learningGoals)}</span></div>`
          : ''
      }
    </div>

    <div class="profile-section">
      <div class="section-bar" style="margin-bottom:0">
        <h2>Reviews & Feedback</h2>
        ${
          !isOwnProfile
            ? '<button type="button" class="btn btn-secondary btn-sm" id="openReviewBtn">Leave Review</button>'
            : ''
        }
      </div>
      <div id="reviewsList"></div>
    </div>
  `;

  document.getElementById('openReviewBtn')
    ?.addEventListener('click', () => openModal('reviewModal'));

  renderReviews();
}

function renderReviews() {
  const reviews = getReviewsForUser(profileUser.id);
  const host = document.getElementById('reviewsList');

  if (!reviews.length) {
    host.innerHTML = `
      <p class="text-secondary" style="font-size:0.875rem">
        No peer reviews yet.
      </p>
    `;
    return;
  }

  host.innerHTML = reviews
    .map((r) => {
      const author = getUserById(r.reviewerId);

      return `
        <div class="review-item">
          <div class="review-head">
            <strong>${escapeHtml(author?.name || 'SkillSwap Learner')}</strong>
            <span class="mono text-accent">
              ${r.rating}/5 · ${escapeHtml(formatRelativeTime(r.createdAt))}
            </span>
          </div>
          <p style="font-size:0.9rem;color:var(--text-secondary)">
            ${escapeHtml(r.feedback)}
          </p>
        </div>
      `;
    })
    .join('');
}

function renderSidePanel() {
  const sideHost = document.getElementById('profileSidePanel');

  if (isOwnProfile) {
    const targetOptions = (
      profileUser.learn.length
        ? profileUser.learn
        : SKILL_CATALOG.slice(0, 8)
    )
      .map(
        (s) =>
          `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`
      )
      .join('');

    sideHost.innerHTML = `
      <div class="profile-section">
        <h2>AI Learning Roadmap</h2>
        <p class="text-secondary" style="font-size:0.875rem">
          Generate a 4-week peer-exchange plan tailored to your target skill.
        </p>
        <div class="form-group">
          <label class="form-label" for="roadmapSkillSelect">Target Skill</label>
          <select id="roadmapSkillSelect" class="form-select">
            ${targetOptions}
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="genRoadmapBtn">
          Generate 4-Week Roadmap
        </button>
        <div id="roadmapOutput"></div>
      </div>

      <div class="profile-section" id="suggestionsBox" style="display:none">
        <h2>AI Profile Suggestions</h2>
        <div id="suggestionsOutput"></div>
      </div>
    `;

    document.getElementById('genRoadmapBtn')
      ?.addEventListener('click', async () => {
        const targetSkill =
          document.getElementById('roadmapSkillSelect').value;

        const out = document.getElementById('roadmapOutput');
        const btn = document.getElementById('genRoadmapBtn');

        if (!targetSkill) {
          out.innerHTML = `
            <div class="notice notice-warning">
              Please choose a target skill first.
            </div>
          `;
          return;
        }

        btn.disabled = true;
        btn.textContent = 'Generating...';

        out.innerHTML = `
          <div class="skeleton" style="height:60px;width:100%"></div>
        `;

        try {
          const roadmap = await requestLearningRoadmap(
            currentUser,
            targetSkill
          );

          const weeks = Array.isArray(roadmap.weeks)
            ? roadmap.weeks
            : [];

          out.innerHTML = `
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px">
              <strong>${escapeHtml(roadmap.title || `${targetSkill} Roadmap`)}</strong>

              <p class="text-secondary" style="font-size:0.85rem">
                ${escapeHtml(roadmap.summary || '')}
              </p>

              <div>
                ${weeks
                  .map(
                    (w) => `
                      <div class="roadmap-week">
                        <strong>
                          ${escapeHtml(w.week || 'Week')}: ${escapeHtml(w.topic || '')}
                        </strong>
                        <p>
                          ${escapeHtml(w.sessionGoal || '')}
                          ${
                            w.practiceTask
                              ? ` — Practice: ${escapeHtml(w.practiceTask)}`
                              : ''
                          }
                        </p>
                      </div>
                    `
                  )
                  .join('')}
              </div>

              ${
                roadmap.capstoneProject
                  ? `<p style="font-size:0.85rem"><strong>Capstone:</strong> <span class="text-secondary">${escapeHtml(roadmap.capstoneProject)}</span></p>`
                  : ''
              }
            </div>
          `;
        } catch (err) {
          out.innerHTML = `
            <div class="notice notice-warning">
              ${escapeHtml(err.message || 'Could not generate a learning roadmap right now.')}
            </div>
          `;
        } finally {
          btn.disabled = false;
          btn.textContent = 'Generate 4-Week Roadmap';
        }
      });

    return;
  }

  // Viewing another user: Compatibility Breakdown + AI Match Explanation
  const match = calculateMatchScore(currentUser, profileUser);

  const rows = [
    ['Mutual Skills', match.breakdown.mutualSkills],
    ['Related Skills', match.breakdown.relatedSkills],
    ['Experience', match.breakdown.experience],
    ['Availability', match.breakdown.availability],
    ['Preferences', match.breakdown.preferences],
  ];

  sideHost.innerHTML = `
    <div class="profile-section">
      <div class="section-bar" style="margin-bottom:0">
        <h2>Compatibility</h2>
        <span class="mono text-accent" style="font-size:1.35rem;font-weight:700">
          ${match.score}%
        </span>
      </div>

      <p class="text-secondary" style="font-size:0.875rem">
        ${escapeHtml(match.summary)}
      </p>

      <div class="match-breakdown-list">
        ${rows
          .map(
            ([label, part]) => `
              <div class="breakdown-row">
                <span style="min-width:105px;color:var(--text-secondary)">
                  ${label}
                </span>
                <div class="breakdown-bar">
                  <div class="breakdown-bar-fill" style="width:${Math.round((part.score / part.max) * 100)}%"></div>
                </div>
                <span class="mono" style="min-width:44px;text-align:right">
                  ${part.score}/${part.max}
                </span>
              </div>
            `
          )
          .join('')}
      </div>

      <button type="button" class="btn btn-primary btn-sm" id="explainMatchBtn">
        Explain Match with AI
      </button>
      <div id="aiMatchExplanation"></div>
    </div>
  `;

  document.getElementById('explainMatchBtn')
    ?.addEventListener('click', async () => {
      const btn = document.getElementById('explainMatchBtn');
      const out = document.getElementById('aiMatchExplanation');

      btn.disabled = true;
      btn.textContent = 'Analyzing...';

      out.innerHTML = `
        <div class="skeleton" style="height:48px;width:100%"></div>
      `;

      try {
        const res = await requestSkillMatchAnalysis(
          currentUser,
          profileUser
        );

        if (res.aiAvailable && res.ai) {
          out.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:10px;font-size:0.875rem">
              <strong>${escapeHtml(res.ai.headline || '')}</strong>

              <p class="text-secondary">
                ${escapeHtml(res.ai.explanation || '')}
              </p>

              <div>
                <strong style="font-size:0.8rem">Suggested 45-min Session</strong>
                <ul style="margin:6px 0 0;padding-left:18px;color:var(--text-secondary)">
                  ${(Array.isArray(res.ai.exchangePlan) ? res.ai.exchangePlan : [])
                    .map((step) => `<li>${escapeHtml(step)}</li>`)
                    .join('')}
                </ul>
              </div>

              <p class="text-secondary">
                <strong style="color:var(--text)">Mini Project:</strong>
                ${escapeHtml(res.ai.projectIdea || '')}
              </p>

              <div class="notice" style="flex-direction:column;gap:6px">
                <span style="font-size:0.75rem;color:var(--text-muted)">
                  Suggested opener
                </span>
                <span>${escapeHtml(res.ai.firstMessageOpener || '')}</span>
              </div>
            </div>
          `;
        } else {
          out.innerHTML = `
            <div class="notice notice-warning">
              ${escapeHtml(res.notice || 'AI explanation unavailable.')}
            </div>
          `;
        }
      } catch (err) {
        out.innerHTML = `
          <div class="notice notice-warning">
            ${escapeHtml(err.message || 'AI explanation unavailable.')}
          </div>
        `;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Explain Match with AI';
      }
    });
}

async function runProfileSuggestions() {
  const box = document.getElementById('suggestionsBox');
  const out = document.getElementById('suggestionsOutput');

  if (!box || !out) return;

  box.style.display = 'flex';
  out.innerHTML = `
    <div class="skeleton" style="height:72px;width:100%"></div>
  `;

  try {
    const s = await requestProfileSuggestions(currentUser);

    const improvements = Array.isArray(s.improvements)
      ? s.improvements
      : [];

    const teachNext = Array.isArray(s.suggestedTeachSkills)
      ? s.suggestedTeachSkills
      : [];

    const learnNext = Array.isArray(s.suggestedLearnSkills)
      ? s.suggestedLearnSkills
      : [];

    out.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;font-size:0.875rem">
        <div>
          <strong>Suggested Bio Draft</strong>
          <p class="text-secondary" style="margin-top:4px">
            ${escapeHtml(s.bioDraft || '')}
          </p>
        </div>

        ${
          improvements.length
            ? `
              <div>
                <strong>Improvements</strong>
                <ul style="margin:4px 0 0;padding-left:18px;color:var(--text-secondary)">
                  ${improvements.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
                </ul>
              </div>
            `
            : ''
        }

        ${
          teachNext.length
            ? `<p class="text-secondary"><strong style="color:var(--text)">Adjacent to teach:</strong> ${escapeHtml(teachNext.join(', '))}</p>`
            : ''
        }

        ${
          learnNext.length
            ? `<p class="text-secondary"><strong style="color:var(--text)">Next to learn:</strong> ${escapeHtml(learnNext.join(', '))}</p>`
            : ''
        }
      </div>
    `;
  } catch (err) {
    out.innerHTML = `
      <div class="notice notice-warning">
        ${escapeHtml(err.message || 'Could not generate profile suggestions right now.')}
      </div>
    `;
  }
}

// Edit Profile Modal
let editTeach = new Set(currentUser.teach || []);
let editLearn = new Set(currentUser.learn || []);

function renderSkillPickers() {
  const teachHost = document.getElementById('editTeachPicker');
  const learnHost = document.getElementById('editLearnPicker');

  teachHost.innerHTML = SKILL_CATALOG
    .map(
      (s) => `
        <button type="button"
          class="skill-option ${editTeach.has(s) ? 'selected' : ''}"
          data-skill="${escapeHtml(s)}">
          ${escapeHtml(s)}
        </button>
      `
    )
    .join('');

  learnHost.innerHTML = SKILL_CATALOG
    .map(
      (s) => `
        <button type="button"
          class="skill-option ${editLearn.has(s) ? 'selected-learn' : ''}"
          data-skill="${escapeHtml(s)}">
          ${escapeHtml(s)}
        </button>
      `
    )
    .join('');

  teachHost.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = btn.getAttribute('data-skill');

      if (editTeach.has(s)) editTeach.delete(s);
      else editTeach.add(s);

      btn.classList.toggle('selected');
    });
  });

  learnHost.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = btn.getAttribute('data-skill');

      if (editLearn.has(s)) editLearn.delete(s);
      else editLearn.add(s);

      btn.classList.toggle('selected-learn');
    });
  });
}

function openEditModal() {
  editTeach = new Set(profileUser.teach || []);
  editLearn = new Set(profileUser.learn || []);

  document.getElementById('editName').value = profileUser.name || '';
  document.getElementById('editBio').value = profileUser.bio || '';
  document.getElementById('editLevel').value =
    profileUser.experienceLevel || 'Intermediate';
  document.getElementById('editAvailability').value =
    profileUser.availability || 'Weekends';
  document.getElementById('editPreference').value =
    profileUser.learningPreference || '1-on-1 Live Video';
  document.getElementById('editGoals').value =
    profileUser.learningGoals || '';
  document.getElementById('editPortfolio').value =
    profileUser.portfolioUrl || '';

  renderSkillPickers();
  openModal('editProfileModal');
}

document.getElementById('editProfileForm')
  ?.addEventListener('submit', (e) => {
    e.preventDefault();

    const portfolioUrl = document
      .getElementById('editPortfolio')
      .value.trim();

    if (portfolioUrl && !/^https?:\/\//i.test(portfolioUrl)) {
      showToast(
        'Portfolio URL must start with https:// or http://',
        'error'
      );
      return;
    }

    profileUser = saveUser({
      id: currentUser.id,
      name:
        document.getElementById('editName').value.trim() ||
        currentUser.name,
      bio: document.getElementById('editBio').value.trim(),
      experienceLevel: document.getElementById('editLevel').value,
      availability: document.getElementById('editAvailability').value,
      learningPreference:
        document.getElementById('editPreference').value,
      learningGoals:
        document.getElementById('editGoals').value.trim(),
      portfolioUrl,
      teach: Array.from(editTeach),
      learn: Array.from(editLearn),
    });

    Object.assign(currentUser, profileUser);

    closeModal('editProfileModal');
    renderHero();
    renderDetails();
    renderSidePanel();

    showToast('Profile saved.', 'success');
  });

// Schedule Meeting Form
document.getElementById('scheduleMeetingForm')
  ?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector(
      'button[type="submit"]'
    );

    submitBtn.disabled = true;

    try {
      const meeting = await scheduleMeeting({
        hostId: currentUser.id,
        participantId: profileUser.id,
        title: document.getElementById('mtgTitleInput').value.trim(),
        notes: document.getElementById('mtgNotesInput').value.trim(),
        scheduledAt: document.getElementById('mtgDateInput').value,
        durationMinutes:
          document.getElementById('mtgDurationInput').value,
      });

      closeModal('scheduleModal');

      showToast(
        `Meeting scheduled with ${profileUser.name}. Room ready!`,
        'success'
      );

      setTimeout(() => {
        window.location.href =
          `./meetings.html?created=${encodeURIComponent(meeting.id)}`;
      }, 650);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

// Review Form
document.getElementById('reviewForm')
  ?.addEventListener('submit', (e) => {
    e.preventDefault();

    addReview({
      reviewerId: currentUser.id,
      reviewedUserId: profileUser.id,
      rating: document.getElementById('reviewRating').value,
      feedback: document.getElementById('reviewFeedback').value,
    });

    document.getElementById('reviewFeedback').value = '';

    closeModal('reviewModal');
    renderHero();
    renderReviews();

    showToast('Review submitted.', 'success');
  });

renderHero();
renderDetails();
renderSidePanel();
