/**
 * Real Jitsi Meet External API Video Conferencing Controller
 * Loads https://meet.jit.si/external_api.js dynamically and handles camera/mic errors,
 * screen sharing, participant count, offline recovery, and clean call exit.
 */
import { APP_CONFIG } from './config.js';
import { requireAuth } from './auth.js';
import { escapeHtml, getQueryParam, showToast } from './main.js';
import { getMeetings, getUserById } from './storage.js';
import { completeMeeting, isValidRoomId } from './meeting-service.js';

const currentUser = requireAuth();
if (!currentUser) throw new Error('Redirecting');

const roomParam = (getQueryParam('room') || '').trim();
const meetingId = (getQueryParam('meetingId') || '').trim();
const matchedMeeting = getMeetings().find((m) => m.id === meetingId || m.roomId === roomParam) || null;

const titleEl = document.getElementById('videoTitle');
const roomEl = document.getElementById('videoRoomId');
const overlay = document.getElementById('videoOverlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const overlayRetryBtn = document.getElementById('overlayRetryBtn');
const participantCountEl = document.getElementById('participantCount');
const statusEl = document.getElementById('connectionStatus');
const notesEl = document.getElementById('meetingNotesHost');
const partnerMetaEl = document.getElementById('meetingPartnerHost');

let jitsiApi = null;
let audioMuted = false;
let videoMuted = false;
let participants = new Map();

function showOverlay(title, message, showRetry = true) {
  overlayTitle.textContent = title;
  overlayMessage.textContent = message;
  overlayRetryBtn.style.display = showRetry ? 'inline-flex' : 'none';
  overlay.style.display = 'flex';
}

function hideOverlay() {
  overlay.style.display = 'none';
}

function updateParticipantUI() {
  const count = Math.max(1, participants.size);
  participantCountEl.textContent = `${count} participant${count === 1 ? '' : 's'} connected`;
}

if (!isValidRoomId(roomParam)) {
  titleEl.textContent = 'Invalid Meeting Room';
  roomEl.textContent = 'No valid room ID provided';
  statusEl.textContent = 'Room ID invalid';
  showOverlay(
    'Invalid or missing meeting ID',
    'Open this page from a scheduled session in Meetings so a valid unique room identifier is supplied.',
    false
  );
  throw new Error('Invalid room ID');
}

titleEl.textContent = matchedMeeting?.title || 'SkillSwap Video Session';
roomEl.textContent = `Room: ${roomParam}`;
if (matchedMeeting) {
  const partnerId = matchedMeeting.hostId === currentUser.id ? matchedMeeting.participantId : matchedMeeting.hostId;
  const partner = getUserById(partnerId);
  partnerMetaEl.textContent = partner ? `Partner: ${partner.name} (${partner.teach.join(', ')})` : 'Partner: SkillSwap Member';
  notesEl.textContent = matchedMeeting.notes || 'No session notes added yet.';
} else {
  partnerMetaEl.textContent = `Display Name: ${currentUser.name}`;
  notesEl.textContent = 'Direct video room session.';
}

function loadJitsiScript() {
  return new Promise((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-jitsi-api]');
    if (existing) {
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', () => reject(new Error('Could not load Jitsi Meet service.')));
      return;
    }
    const script = document.createElement('script');
    script.src = `https://${APP_CONFIG.JITSI_DOMAIN}/external_api.js`;
    script.async = true;
    script.dataset.jitsiApi = 'true';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Unable to reach meet.jit.si. Check your internet connection or firewall settings.'));
    document.head.appendChild(script);
  });
}

async function checkPermissionsWarning() {
  if (!navigator.mediaDevices?.getUserMedia) {
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch (err) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      showToast('Camera or microphone permission was denied. You can still join and adjust browser permissions.', 'info');
      statusEl.textContent = 'Permission warning (audio/video blocked)';
    }
  }
}

async function initializeMeeting() {
  if (!navigator.onLine) {
    statusEl.textContent = 'Offline';
    showOverlay(
      'Internet connection lost',
      'Reconnect to the internet and retry to join the video session.',
      true
    );
    return;
  }

  showOverlay('Connecting to Jitsi Meet…', `Joining room ${roomParam}. Allow camera and microphone access when prompted.`, false);
  statusEl.textContent = 'Connecting...';

  try {
    await loadJitsiScript();
    await checkPermissionsWarning();

    if (jitsiApi) {
      jitsiApi.dispose();
      jitsiApi = null;
    }

    const container = document.getElementById('jitsiContainer');
    container.innerHTML = '';

    jitsiApi = new window.JitsiMeetExternalAPI(APP_CONFIG.JITSI_DOMAIN, {
      roomName: roomParam,
      parentNode: container,
      width: '100%',
      height: '100%',
      userInfo: {
        displayName: currentUser.name,
        email: currentUser.email,
      },
      configOverwrite: {
        startWithAudioMuted: false,
        startWithVideoMuted: false,
        prejoinPageEnabled: true,
        disableDeepLinking: true,
        enableWelcomePage: false,
      },
      interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: [
          'microphone',
          'camera',
          'desktop',
          'chat',
          'participants-pane',
          'raisehand',
          'tileview',
          'settings',
          'hangup',
        ],
        SHOW_JITSI_WATERMARK: false,
        SHOW_WATERMARK_FOR_GUESTS: false,
      },
    });

    participants.clear();
    participants.set('self', currentUser.name);
    updateParticipantUI();

    jitsiApi.addListener('videoConferenceJoined', () => {
      hideOverlay();
      statusEl.textContent = 'Connected via Jitsi Meet';
      showToast('You joined the video meeting.', 'success');
    });

    jitsiApi.addListener('participantJoined', (p) => {
      participants.set(p.id, p.displayName || 'Participant');
      updateParticipantUI();
      showToast(`${p.displayName || 'A participant'} joined the room.`, 'info');
    });

    jitsiApi.addListener('participantLeft', (p) => {
      participants.delete(p.id);
      updateParticipantUI();
    });

    jitsiApi.addListener('audioMuteStatusChanged', ({ muted }) => {
      audioMuted = muted;
      const btn = document.getElementById('toggleMicBtn');
      if (btn) btn.textContent = muted ? 'Unmute Mic' : 'Mute Mic';
    });

    jitsiApi.addListener('videoMuteStatusChanged', ({ muted }) => {
      videoMuted = muted;
      const btn = document.getElementById('toggleCamBtn');
      if (btn) btn.textContent = muted ? 'Start Camera' : 'Stop Camera';
    });

    jitsiApi.addListener('errorOccurred', (error) => {
      const msg = error?.error?.message || 'A conference connection error occurred.';
      statusEl.textContent = 'Connection error';
      showOverlay('Meeting connection issue', msg, true);
    });

    jitsiApi.addListener('readyToClose', () => {
      handleLeave(false);
    });

    // Clear loading overlay cleanly once prejoin iframe is mounted
    window.setTimeout(() => {
      if (overlayTitle.textContent === 'Connecting to Jitsi Meet…') {
        hideOverlay();
        statusEl.textContent = 'Jitsi prejoin ready';
      }
    }, 2600);
  } catch (err) {
    statusEl.textContent = 'Unavailable';
    showOverlay('Meeting service unavailable', err.message || 'Unable to load Jitsi Meet.', true);
  }
}

function handleLeave(dispose = true) {
  if (dispose && jitsiApi) {
    try {
      jitsiApi.executeCommand('hangup');
      jitsiApi.dispose();
    } catch {
      // ignore dispose errors
    }
    jitsiApi = null;
  }
  if (matchedMeeting && matchedMeeting.status === 'scheduled') {
    completeMeeting(matchedMeeting.id);
  }
  window.location.href = './meetings.html';
}

document.getElementById('toggleMicBtn')?.addEventListener('click', () => {
  if (!jitsiApi) return;
  jitsiApi.executeCommand('toggleAudio');
  audioMuted = !audioMuted;
});

document.getElementById('toggleCamBtn')?.addEventListener('click', () => {
  if (!jitsiApi) return;
  jitsiApi.executeCommand('toggleVideo');
  videoMuted = !videoMuted;
});

document.getElementById('toggleShareBtn')?.addEventListener('click', () => {
  if (!jitsiApi) return;
  jitsiApi.executeCommand('toggleShareScreen');
});

document.getElementById('toggleParticipantsBtn')?.addEventListener('click', () => {
  if (!jitsiApi) return;
  jitsiApi.executeCommand('toggleParticipantsPane');
});

document.getElementById('copyRoomBtn')?.addEventListener('click', async () => {
  const link = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomParam)}`;
  try {
    await navigator.clipboard.writeText(link);
    showToast('Room link copied to clipboard.', 'success');
  } catch {
    showToast(`Room ID: ${roomParam}`, 'info');
  }
});

document.getElementById('leaveCallBtn')?.addEventListener('click', () => handleLeave(true));
document.getElementById('topLeaveBtn')?.addEventListener('click', () => handleLeave(true));
overlayRetryBtn?.addEventListener('click', () => initializeMeeting());

window.addEventListener('offline', () => {
  statusEl.textContent = 'Offline';
  showToast('Internet connection lost. Video call may pause until reconnected.', 'error');
});

window.addEventListener('online', () => {
  statusEl.textContent = 'Reconnected';
  showToast('Connection restored.', 'success');
});

// Keep notes safe in sidebar
notesEl.innerHTML = escapeHtml(matchedMeeting?.notes || 'Use this call to exchange core workflows and agree on one small follow-up exercise.');

initializeMeeting();
