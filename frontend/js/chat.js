import { logout, requireAuth } from './auth.js';
import {
  escapeHtml,
  formatRelativeTime,
  getQueryParam,
  mountSidebar,
  renderAvatarHtml,
  showToast,
} from './main.js';
import {
  getMessages,
  getThreadMessages,
  getUnreadCount,
  getUnreadFrom,
  getUserById,
  getUsers,
  markThreadRead,
  sendDemoMessage,
} from './storage.js';
import { scheduleMeeting } from './meeting-service.js';

const currentUser = requireAuth();
if (!currentUser) throw new Error('Redirecting');

const allPeers = getUsers().filter((u) => u.id !== currentUser.id);
const initialPartner = getQueryParam('user');
let activePartnerId = initialPartner && getUserById(initialPartner) ? initialPartner : null;

const shell = document.getElementById('messagesShell');
const listHost = document.getElementById('conversationList');
const searchInput = document.getElementById('conversationSearch');
const chatHeader = document.getElementById('chatHeader');
const chatMessages = document.getElementById('chatMessages');
const composerForm = document.getElementById('composerForm');
const composerInput = document.getElementById('composerInput');

function refreshSidebar() {
  mountSidebar('messages', currentUser, getUnreadCount(currentUser.id));
  document.getElementById('sidebarLogoutBtn')?.addEventListener('click', logout);
}

function getSortedPeers(filterText = '') {
  const q = filterText.trim().toLowerCase();
  const messages = getMessages();

  return allPeers
    .filter((u) => !q || u.name.toLowerCase().includes(q) || u.teach.some((s) => s.toLowerCase().includes(q)))
    .map((u) => {
      const thread = messages.filter(
        (m) =>
          (m.senderId === currentUser.id && m.receiverId === u.id) ||
          (m.senderId === u.id && m.receiverId === currentUser.id)
      );
      thread.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return {
        user: u,
        lastMsg: thread[0] || null,
        unread: getUnreadFrom(currentUser.id, u.id),
      };
    })
    .sort((a, b) => {
      if (a.lastMsg && b.lastMsg) return new Date(b.lastMsg.createdAt) - new Date(a.lastMsg.createdAt);
      if (a.lastMsg) return -1;
      if (b.lastMsg) return 1;
      return a.user.name.localeCompare(b.user.name);
    });
}

function renderConversationList() {
  const peers = getSortedPeers(searchInput.value);
  listHost.innerHTML = peers
    .map(({ user, lastMsg, unread }) => {
      const preview = lastMsg ? lastMsg.text : `Teaches ${user.teach.join(', ')}`;
      const time = lastMsg ? formatRelativeTime(lastMsg.createdAt) : '';
      return `<button type="button" class="conversation-item ${activePartnerId === user.id ? 'active' : ''}" data-partner-id="${escapeHtml(user.id)}">
        ${renderAvatarHtml(user, 'avatar-md')}
        <div class="conversation-meta">
          <div class="conversation-top">
            <strong>${escapeHtml(user.name)}</strong>
            <span class="conversation-time">${escapeHtml(time)}</span>
          </div>
          <div class="conversation-preview">
            <span>${escapeHtml(preview)}</span>
            ${unread > 0 ? `<span class="unread-count">${unread}</span>` : ''}
          </div>
        </div>
      </button>`;
    })
    .join('');

  listHost.querySelectorAll('[data-partner-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectConversation(btn.getAttribute('data-partner-id'));
    });
  });
}

function selectConversation(partnerId) {
  activePartnerId = partnerId;
  markThreadRead(currentUser.id, partnerId);
  shell.classList.add('chat-active');
  refreshSidebar();
  renderConversationList();
  renderActiveChat();
}

function renderActiveChat() {
  if (!activePartnerId) {
    chatHeader.innerHTML = `<div class="chat-header-info"><strong>Select a conversation</strong></div>`;
    chatMessages.innerHTML = `<div class="empty-state" style="margin:auto;border:0"><h3>Your SkillSwap Inbox</h3><p>Pick a partner from the list to send a message or start a video session.</p></div>`;
    composerForm.style.display = 'none';
    return;
  }

  const partner = getUserById(activePartnerId);
  if (!partner) return;

  chatHeader.innerHTML = `
    <div class="chat-header-info">
      <button type="button" class="btn btn-secondary btn-sm back-to-threads" id="backToThreadsBtn">Back</button>
      ${renderAvatarHtml(partner, 'avatar-sm')}
      <div>
        <strong>${escapeHtml(partner.name)}</strong>
        <span>${partner.online ? 'Available now' : 'Offline'} · ${escapeHtml(partner.availability)}</span>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-shrink:0">
      <a class="btn btn-secondary btn-sm" href="./profile.html?id=${encodeURIComponent(partner.id)}">Profile</a>
      <button type="button" class="btn btn-primary btn-sm" id="quickCallBtn">Start Call</button>
    </div>
  `;

  document.getElementById('backToThreadsBtn')?.addEventListener('click', () => {
    shell.classList.remove('chat-active');
  });

  document.getElementById('quickCallBtn')?.addEventListener('click', async () => {
    const meeting = await scheduleMeeting({
      hostId: currentUser.id,
      participantId: partner.id,
      title: `Instant Session with ${partner.name}`,
      notes: 'Started directly from messages.',
      scheduledAt: new Date().toISOString(),
      durationMinutes: 45,
    });
    sendDemoMessage(
      currentUser.id,
      partner.id,
      `I started a SkillSwap video room for us: "${meeting.title}". Join from your Meetings page!`
    );
    window.location.href = `./video-call.html?room=${encodeURIComponent(meeting.roomId)}&meetingId=${encodeURIComponent(meeting.id)}`;
  });

  const thread = getThreadMessages(currentUser.id, partner.id);
  if (thread.length === 0) {
    chatMessages.innerHTML = `<div class="empty-state" style="margin:auto;border:0"><h3>Start the conversation</h3><p>Say hello to ${escapeHtml(partner.name)} and suggest a skill exchange topic.</p></div>`;
  } else {
    chatMessages.innerHTML = thread
      .map((m) => {
        const mine = m.senderId === currentUser.id;
        return `<div class="msg-row ${mine ? 'mine' : 'theirs'}">
          <div class="msg-bubble">${escapeHtml(m.text)}</div>
          <span class="msg-time">${escapeHtml(formatRelativeTime(m.createdAt))}</span>
        </div>`;
      })
      .join('');
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  composerForm.style.display = 'flex';
}

composerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!activePartnerId) return;
  const text = composerInput.value.trim();
  if (!text) return;

  sendDemoMessage(currentUser.id, activePartnerId, text);
  composerInput.value = '';
  renderActiveChat();
  renderConversationList();
  showToast('Message sent.', 'success');
});

searchInput.addEventListener('input', renderConversationList);

// Sync across browser tabs (simulated real-time in Demo Mode)
window.addEventListener('storage', () => {
  refreshSidebar();
  renderConversationList();
  if (activePartnerId) renderActiveChat();
});

refreshSidebar();
if (!activePartnerId) {
  const firstPeer = getSortedPeers()[0]?.user;
  if (firstPeer && window.innerWidth > 720) {
    activePartnerId = firstPeer.id;
    markThreadRead(currentUser.id, activePartnerId);
  }
}
renderConversationList();
renderActiveChat();
