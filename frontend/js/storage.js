/**
 * LocalStorage Demo Store & Seed Data (12 realistic SkillSwap users)
 * Clearly separated from production Supabase mode.
 */

const KEYS = {
  users: 'skillswap_demo_users_v1',
  session: 'skillswap_demo_session_v1',
  connections: 'skillswap_demo_connections_v1',
  messages: 'skillswap_demo_messages_v1',
  meetings: 'skillswap_demo_meetings_v1',
  reviews: 'skillswap_demo_reviews_v1',
};

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function futureIso(daysFromNow, hour = 18) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function pastIso(hoursAgo) {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

const SEED_USERS = [
  {
    id: 'arnav',
    name: 'Arnav Mehta',
    email: 'arnav@skillswap.demo',
    avatar: './assets/images/avatar-arnav.jpg',
    bio: 'Frontend engineer building fast web apps with React and modern JavaScript. Looking to sharpen product intuition and Figma workflows.',
    teach: ['React', 'JavaScript'],
    learn: ['UI/UX Design', 'Figma'],
    experienceLevel: 'Advanced',
    learningPreference: '1-on-1 Live Video',
    availability: 'Weekday Evenings',
    learningGoals: 'Design clean SaaS interfaces independently before handing them off or building them in code.',
    portfolioUrl: 'https://github.com/skillswap-demo',
    completedSessions: 7,
    online: true,
    createdAt: pastIso(720),
  },
  {
    id: 'rahul',
    name: 'Rahul Nair',
    email: 'rahul@skillswap.demo',
    avatar: './assets/images/avatar-rahul.jpg',
    bio: 'Product designer focused on clear user flows, design systems, and Figma prototyping. Excited to learn frontend implementation with React.',
    teach: ['UI/UX Design', 'Figma'],
    learn: ['React', 'JavaScript'],
    experienceLevel: 'Advanced',
    learningPreference: '1-on-1 Live Video',
    availability: 'Weekday Evenings',
    learningGoals: 'Turn my interactive Figma prototypes into functional React components without relying on handoff guesses.',
    portfolioUrl: 'https://dribbble.com',
    completedSessions: 9,
    online: true,
    createdAt: pastIso(690),
  },
  {
    id: 'aditi',
    name: 'Aditi Sharma',
    email: 'aditi@skillswap.demo',
    avatar: './assets/images/avatar-aditi.jpg',
    bio: 'ML engineer working with Python pipelines and predictive analytics. Interested in communicating technical concepts through clearer design and writing.',
    teach: ['Python', 'Machine Learning'],
    learn: ['UI/UX Design', 'Content Writing'],
    experienceLevel: 'Advanced',
    learningPreference: 'Project-Based Exchange',
    availability: 'Weekends',
    learningGoals: 'Build intuitive dashboards for model evaluation and publish clearer engineering articles.',
    portfolioUrl: '',
    completedSessions: 5,
    online: true,
    createdAt: pastIso(650),
  },
  {
    id: 'priya',
    name: 'Priya Kapoor',
    email: 'priya@skillswap.demo',
    avatar: './assets/images/avatar-priya.jpg',
    bio: 'Brand and graphic designer helping early-stage founders craft cohesive visual identities in Canva and vector tools.',
    teach: ['Graphic Design', 'Canva'],
    learn: ['Digital Marketing', 'SEO'],
    experienceLevel: 'Intermediate',
    learningPreference: 'Screen-Share Walkthrough',
    availability: 'Flexible Schedule',
    learningGoals: 'Pair strong visuals with measurable organic reach and conversion copywriting.',
    portfolioUrl: '',
    completedSessions: 6,
    online: false,
    createdAt: pastIso(610),
  },
  {
    id: 'aman',
    name: 'Aman Verma',
    email: 'aman@skillswap.demo',
    avatar: '',
    bio: 'Backend developer specializing in Java APIs, distributed queues, and clean database schemas. Eager to learn modern frontend basics.',
    teach: ['Java', 'Backend Development'],
    learn: ['React', 'JavaScript'],
    experienceLevel: 'Advanced',
    learningPreference: '1-on-1 Live Video',
    availability: 'Weekends',
    learningGoals: 'Ship complete full-stack side projects with polished client interfaces.',
    portfolioUrl: '',
    completedSessions: 4,
    online: true,
    createdAt: pastIso(590),
  },
  {
    id: 'neha',
    name: 'Neha Gupta',
    email: 'neha@skillswap.demo',
    avatar: '',
    bio: 'Data analyst turning raw product metrics into crisp SQL reports and executive dashboards. Exploring Python automation and ML fundamentals.',
    teach: ['Data Analytics', 'SQL'],
    learn: ['Python', 'Machine Learning'],
    experienceLevel: 'Intermediate',
    learningPreference: 'Project-Based Exchange',
    availability: 'Weekends',
    learningGoals: 'Move from descriptive SQL reporting to predictive modeling in Python.',
    portfolioUrl: '',
    completedSessions: 5,
    online: false,
    createdAt: pastIso(540),
  },
  {
    id: 'rohan',
    name: 'Rohan Kulkarni',
    email: 'rohan@skillswap.demo',
    avatar: '',
    bio: 'Video editor and motion designer crafting tight product walkthroughs and animated explainers. Wanting to improve storytelling and photography.',
    teach: ['Video Editing', 'Motion Graphics'],
    learn: ['Photography', 'Graphic Design'],
    experienceLevel: 'Advanced',
    learningPreference: 'Screen-Share Walkthrough',
    availability: 'Weekday Evenings',
    learningGoals: 'Shoot crisp studio b-roll myself and refine custom motion title cards.',
    portfolioUrl: '',
    completedSessions: 8,
    online: true,
    createdAt: pastIso(500),
  },
  {
    id: 'simran',
    name: 'Simran Bedi',
    email: 'simran@skillswap.demo',
    avatar: '',
    bio: 'Growth marketer focused on technical SEO, organic search strategy, and funnel experiments. Looking to trade marketing advice for visual design skills.',
    teach: ['Digital Marketing', 'SEO'],
    learn: ['Graphic Design', 'Canva'],
    experienceLevel: 'Intermediate',
    learningPreference: 'Async Chat + Weekly Call',
    availability: 'Flexible Schedule',
    learningGoals: 'Design clean social graphics and landing visuals quickly without bottlenecks.',
    portfolioUrl: '',
    completedSessions: 6,
    online: false,
    createdAt: pastIso(470),
  },
  {
    id: 'karan',
    name: 'Karan Joshi',
    email: 'karan@skillswap.demo',
    avatar: '',
    bio: 'Web developer passionate about semantic HTML, CSS Grid architecture, and responsive accessibility. Learning Node.js backend patterns.',
    teach: ['HTML & CSS', 'JavaScript'],
    learn: ['Backend Development', 'Node.js'],
    experienceLevel: 'Intermediate',
    learningPreference: 'Project-Based Exchange',
    availability: 'Weekday Evenings',
    learningGoals: 'Build and deploy reliable REST APIs with authentication and PostgreSQL.',
    portfolioUrl: '',
    completedSessions: 3,
    online: true,
    createdAt: pastIso(420),
  },
  {
    id: 'ananya',
    name: 'Ananya Rao',
    email: 'ananya@skillswap.demo',
    avatar: '',
    bio: 'Portrait and product photographer focused on natural studio light and color grading. Looking to learn short-form video editing and motion graphics.',
    teach: ['Photography', 'Photo Editing'],
    learn: ['Video Editing', 'Motion Graphics'],
    experienceLevel: 'Mentor',
    learningPreference: 'Screen-Share Walkthrough',
    availability: 'Weekends',
    learningGoals: 'Deliver both stills and polished 30-second motion reels for small brands.',
    portfolioUrl: '',
    completedSessions: 11,
    online: false,
    createdAt: pastIso(390),
  },
  {
    id: 'dev',
    name: 'Dev Patel',
    email: 'dev@skillswap.demo',
    avatar: '',
    bio: 'Android developer building smooth Kotlin applications with clean offline storage. Interested in pairing up with designers and SQL experts.',
    teach: ['Android Development', 'Java'],
    learn: ['UI/UX Design', 'Data Analytics'],
    experienceLevel: 'Intermediate',
    learningPreference: '1-on-1 Live Video',
    availability: 'Mornings',
    learningGoals: 'Design mobile navigation patterns that feel effortless and measure retention clearly.',
    portfolioUrl: '',
    completedSessions: 4,
    online: false,
    createdAt: pastIso(340),
  },
  {
    id: 'ishita',
    name: 'Ishita Sen',
    email: 'ishita@skillswap.demo',
    avatar: '',
    bio: 'Technical writer and communication coach turning dense topics into crisp product copy and engaging presentations.',
    teach: ['Content Writing', 'Communication'],
    learn: ['HTML & CSS', 'SEO'],
    experienceLevel: 'Mentor',
    learningPreference: 'Async Chat + Weekly Call',
    availability: 'Flexible Schedule',
    learningGoals: 'Edit landing page layouts directly and optimize editorial hubs for search.',
    portfolioUrl: '',
    completedSessions: 12,
    online: true,
    createdAt: pastIso(300),
  },
];

const SEED_CONNECTIONS = [
  { id: 'c1', senderId: 'arnav', receiverId: 'rahul', status: 'accepted', createdAt: pastIso(120) },
  { id: 'c2', senderId: 'aditi', receiverId: 'arnav', status: 'accepted', createdAt: pastIso(96) },
  { id: 'c3', senderId: 'arnav', receiverId: 'ishita', status: 'pending', createdAt: pastIso(24) },
  { id: 'c4', senderId: 'priya', receiverId: 'simran', status: 'accepted', createdAt: pastIso(80) },
  { id: 'c5', senderId: 'rohan', receiverId: 'ananya', status: 'accepted', createdAt: pastIso(60) },
];

const SEED_MESSAGES = [
  {
    id: 'm1',
    senderId: 'rahul',
    receiverId: 'arnav',
    text: 'Hey Arnav! I saw we are a mutual match for React and Figma. Want to trade a 45-minute session this week?',
    createdAt: pastIso(18),
    read: true,
  },
  {
    id: 'm2',
    senderId: 'arnav',
    receiverId: 'rahul',
    text: 'Sounds great, Rahul. I can walk through React state and component architecture if you show me Figma auto-layout and design tokens.',
    createdAt: pastIso(16),
    read: true,
  },
  {
    id: 'm3',
    senderId: 'rahul',
    receiverId: 'arnav',
    text: 'Perfect — I sent over a video meeting invite for Thursday evening. Bring any screen you want to redesign.',
    createdAt: pastIso(3),
    read: false,
  },
  {
    id: 'm4',
    senderId: 'aditi',
    receiverId: 'arnav',
    text: 'Hi Arnav, would you be up for reviewing how I structure my model evaluation dashboard UI sometime this weekend?',
    createdAt: pastIso(28),
    read: false,
  },
];

const SEED_MEETINGS = [
  {
    id: 'mtg1',
    hostId: 'rahul',
    participantId: 'arnav',
    roomId: 'SkillSwap-react-figma-a8f4c12b9e01',
    title: 'React State ↔ Figma Auto-Layout Exchange',
    notes: 'First 20 min: Figma tokens and responsive frames. Next 20 min: mapping tokens into reusable React components.',
    scheduledAt: futureIso(2, 19),
    durationMinutes: 45,
    status: 'scheduled',
    createdAt: pastIso(12),
  },
  {
    id: 'mtg2',
    hostId: 'aditi',
    participantId: 'arnav',
    roomId: 'SkillSwap-ml-dashboard-55c9e02d11a3',
    title: 'Python ML Basics ↔ UI Layout Critique',
    notes: 'Reviewing notebook metrics and how to present confusion matrices clearly.',
    scheduledAt: futureIso(4, 11),
    durationMinutes: 45,
    status: 'pending',
    createdAt: pastIso(6),
  },
  {
    id: 'mtg3',
    hostId: 'arnav',
    participantId: 'karan',
    roomId: 'SkillSwap-css-grid-lab-91d4a7c3f022',
    title: 'CSS Grid Deep Dive & Accessibility',
    notes: 'Completed walkthrough of fluid layouts and focus states.',
    scheduledAt: pastIso(96),
    durationMinutes: 45,
    status: 'completed',
    createdAt: pastIso(140),
  },
];

const SEED_REVIEWS = [
  {
    id: 'r1',
    reviewerId: 'rahul',
    reviewedUserId: 'arnav',
    rating: 5,
    feedback: 'Arnav explained React component patterns clearly and helped me turn two static Figma screens into responsive components inside one session.',
    createdAt: pastIso(100),
  },
  {
    id: 'r2',
    reviewerId: 'arnav',
    reviewedUserId: 'rahul',
    rating: 5,
    feedback: 'Rahul broke down spacing scales and Figma auto-layout in a way that immediately improved my frontend layouts.',
    createdAt: pastIso(98),
  },
  {
    id: 'r3',
    reviewerId: 'karan',
    reviewedUserId: 'aditi',
    rating: 5,
    feedback: 'Super structured walkthrough of Python notebooks and evaluation metrics. Zero fluff.',
    createdAt: pastIso(160),
  },
];

export function ensureDemoSeeded() {
  if (!window.localStorage.getItem(KEYS.users)) {
    writeJson(KEYS.users, SEED_USERS);
  }
  if (!window.localStorage.getItem(KEYS.connections)) {
    writeJson(KEYS.connections, SEED_CONNECTIONS);
  }
  if (!window.localStorage.getItem(KEYS.messages)) {
    writeJson(KEYS.messages, SEED_MESSAGES);
  }
  if (!window.localStorage.getItem(KEYS.meetings)) {
    writeJson(KEYS.meetings, SEED_MEETINGS);
  }
  if (!window.localStorage.getItem(KEYS.reviews)) {
    writeJson(KEYS.reviews, SEED_REVIEWS);
  }
}

export function resetDemoData() {
  writeJson(KEYS.users, SEED_USERS);
  writeJson(KEYS.connections, SEED_CONNECTIONS);
  writeJson(KEYS.messages, SEED_MESSAGES);
  writeJson(KEYS.meetings, SEED_MEETINGS);
  writeJson(KEYS.reviews, SEED_REVIEWS);
}

// Users
export function getUsers() {
  ensureDemoSeeded();
  return readJson(KEYS.users, SEED_USERS);
}

export function getUserById(id) {
  return getUsers().find((u) => u.id === id) || null;
}

export function saveUser(user) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...user };
  } else {
    users.push(user);
  }
  writeJson(KEYS.users, users);
  return users[idx >= 0 ? idx : users.length - 1];
}

// Session
export function getSessionUserId() {
  ensureDemoSeeded();
  return window.localStorage.getItem(KEYS.session);
}

export function setSessionUserId(id) {
  if (id) {
    window.localStorage.setItem(KEYS.session, id);
  } else {
    window.localStorage.removeItem(KEYS.session);
  }
}

// Connections
export function getConnections() {
  ensureDemoSeeded();
  return readJson(KEYS.connections, []);
}

export function getConnectionBetween(userA, userB) {
  return (
    getConnections().find(
      (c) =>
        (c.senderId === userA && c.receiverId === userB) ||
        (c.senderId === userB && c.receiverId === userA)
    ) || null
  );
}

export function requestConnection(senderId, receiverId) {
  const connections = getConnections();
  const existing = getConnectionBetween(senderId, receiverId);
  if (existing) return existing;
  const record = {
    id: `c_${Date.now()}`,
    senderId,
    receiverId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  connections.push(record);
  writeJson(KEYS.connections, connections);
  return record;
}

export function updateConnectionStatus(connectionId, status) {
  const connections = getConnections().map((c) =>
    c.id === connectionId ? { ...c, status } : c
  );
  writeJson(KEYS.connections, connections);
  return connections.find((c) => c.id === connectionId) || null;
}

export function getAcceptedConnectionIds(userId) {
  return getConnections()
    .filter((c) => c.status === 'accepted' && (c.senderId === userId || c.receiverId === userId))
    .map((c) => (c.senderId === userId ? c.receiverId : c.senderId));
}

// Messages
export function getMessages() {
  ensureDemoSeeded();
  return readJson(KEYS.messages, []);
}

export function getThreadMessages(userA, userB) {
  return getMessages()
    .filter(
      (m) =>
        (m.senderId === userA && m.receiverId === userB) ||
        (m.senderId === userB && m.receiverId === userA)
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

export function sendDemoMessage(senderId, receiverId, text) {
  const messages = getMessages();
  const msg = {
    id: `m_${Date.now()}`,
    senderId,
    receiverId,
    text: String(text).trim(),
    createdAt: new Date().toISOString(),
    read: false,
  };
  messages.push(msg);
  writeJson(KEYS.messages, messages);
  return msg;
}

export function markThreadRead(currentUserId, partnerId) {
  const messages = getMessages().map((m) =>
    m.senderId === partnerId && m.receiverId === currentUserId ? { ...m, read: true } : m
  );
  writeJson(KEYS.messages, messages);
}

export function getUnreadCount(currentUserId) {
  return getMessages().filter((m) => m.receiverId === currentUserId && !m.read).length;
}

export function getUnreadFrom(currentUserId, partnerId) {
  return getMessages().filter(
    (m) => m.senderId === partnerId && m.receiverId === currentUserId && !m.read
  ).length;
}

// Meetings
export function getMeetings() {
  ensureDemoSeeded();
  return readJson(KEYS.meetings, []);
}

export function getUserMeetings(userId) {
  return getMeetings()
    .filter((m) => m.hostId === userId || m.participantId === userId)
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
}

export function createDemoMeeting({ hostId, participantId, roomId, title, notes, scheduledAt, durationMinutes }) {
  const meetings = getMeetings();
  const meeting = {
    id: `mtg_${Date.now()}`,
    hostId,
    participantId,
    roomId,
    title: title || 'Skill Exchange Session',
    notes: notes || '',
    scheduledAt,
    durationMinutes: Number(durationMinutes) || 45,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  meetings.push(meeting);
  writeJson(KEYS.meetings, meetings);
  return meeting;
}

export function updateDemoMeetingStatus(meetingId, status) {
  const meetings = getMeetings().map((m) =>
    m.id === meetingId ? { ...m, status } : m
  );
  writeJson(KEYS.meetings, meetings);
  return meetings.find((m) => m.id === meetingId) || null;
}

// Reviews
export function getReviewsForUser(userId) {
  ensureDemoSeeded();
  return readJson(KEYS.reviews, []).filter((r) => r.reviewedUserId === userId);
}

export function addReview({ reviewerId, reviewedUserId, rating, feedback }) {
  const reviews = readJson(KEYS.reviews, []);
  const item = {
    id: `r_${Date.now()}`,
    reviewerId,
    reviewedUserId,
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    feedback: String(feedback || '').trim(),
    createdAt: new Date().toISOString(),
  };
  reviews.unshift(item);
  writeJson(KEYS.reviews, reviews);
  return item;
}
