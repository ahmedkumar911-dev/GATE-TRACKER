/* =========================================================
   GATE OS — Application Logic
   Pure vanilla JS. IndexedDB storage. No backend, no tracking.
   ========================================================= */

const REVISION_INTERVALS = [7, 21, 45, 90, 180];
const DEFAULT_SETTINGS = {
  id: 'main',
  prepStart: '2026-08-03',
  syllabusTarget: '2027-09-27',
  examDate: '2028-02-01',
  animations: true,
  sound: true,
  dailyGoal: 3
};
const DISC_FIELDS = [
  { key: 'lecture', label: 'Lecture', ic: '&#127891;', group: 'study' },
  { key: 'pyq', label: 'PYQ', ic: '&#128221;', group: 'study' },
  { key: 'dpp', label: 'DPP', ic: '&#9997;', group: 'study' },
  { key: 'revision', label: 'Revision', ic: '&#8635;', group: 'study' },
  { key: 'noPhone', label: 'No Phone', ic: '&#128245;', group: 'discipline' },
  { key: 'noShorts', label: 'No Shorts/Reels', ic: '&#9654;', group: 'discipline' },
  { key: 'meditation', label: 'Meditation', ic: '&#9673;', group: 'discipline' }
];

/* ---------------- Date helpers ---------------- */
function fmt(d) {
  if (typeof d === 'string') return d;
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function todayStr() { return fmt(new Date()); }
function addDays(dateStr, n) { const d = parseDate(dateStr); d.setDate(d.getDate() + n); return fmt(d); }
function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
function nowTime() { const d = new Date(); return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }
function niceDate(s) { const d = parseDate(s); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
function monthLabel(y, m) { return new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); }
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

/* ---------------- IndexedDB layer ---------------- */
let DB;
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('gateos', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('nodes')) {
        const s = db.createObjectStore('nodes', { keyPath: 'id' });
        s.createIndex('parentId', 'parentId');
        s.createIndex('level', 'level');
      }
      if (!db.objectStoreNames.contains('revisions')) {
        const s = db.createObjectStore('revisions', { keyPath: 'id' });
        s.createIndex('topicId', 'topicId');
        s.createIndex('status', 'status');
        s.createIndex('dueDate', 'dueDate');
      }
      if (!db.objectStoreNames.contains('history')) {
        const s = db.createObjectStore('history', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('discipline')) {
        db.createObjectStore('discipline', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    };
    req.onsuccess = (e) => { DB = e.target.result; resolve(DB); };
    req.onerror = (e) => reject(e);
  });
}
function tx(store, mode) { return DB.transaction(store, mode).objectStore(store); }
function idbAll(store) { return new Promise((res, rej) => { const r = tx(store, 'readonly').getAll(); r.onsuccess = () => res(r.result); r.onerror = rej; }); }
function idbGet(store, key) { return new Promise((res, rej) => { const r = tx(store, 'readonly').get(key); r.onsuccess = () => res(r.result); r.onerror = rej; }); }
function idbPut(store, val) { return new Promise((res, rej) => { const r = tx(store, 'readwrite').put(val); r.onsuccess = () => res(val); r.onerror = rej; }); }
function idbDelete(store, key) { return new Promise((res, rej) => { const r = tx(store, 'readwrite').delete(key); r.onsuccess = () => res(); r.onerror = rej; }); }
function idbClear(store) { return new Promise((res, rej) => { const r = tx(store, 'readwrite').clear(); r.onsuccess = () => res(); r.onerror = rej; }); }

/* ---------------- Syllabus seed (GATE CS & IT 2027) ---------------- */
const SYLLABUS_SEED = {
  subject: 'GATE CS & IT — 2027',
  units: [
    { name: '1. Engineering Mathematics', topics: [
      'Propositional and first order logic',
      'Sets, relations, functions, partial orders and lattices',
      'Monoids, Groups',
      'Graphs: connectivity, matching, colouring',
      'Combinatorics: counting, recurrence relations, generating functions',
      'Matrices, determinants, system of linear equations, eigenvalues and eigenvectors, LU decomposition',
      'Limits, continuity and differentiability',
      'Maxima and minima, Mean value theorem, Integration',
      'Random variables; uniform, normal, exponential, Poisson and binomial distributions',
      'Mean, median, mode and standard deviation',
      'Conditional probability and Bayes theorem'
    ]},
    { name: '2. Digital Logic', topics: [
      'Boolean algebra and minimization — algebraic technique, Karnaugh map, tabular method',
      'Design of combinational circuits',
      'Design of sequential circuits',
      'Number representation and arithmetic (fixed and floating point)'
    ]},
    { name: '3. Computer Organization and Architecture', topics: [
      'Instruction set and addressing modes',
      'Design of arithmetic and logic unit (ALU)',
      'Design of control unit — hardwired and microprogrammed',
      'Memory interfacing and hierarchy: performance, cache memory mapping',
      'I/O interface (interrupt and DMA)',
      'Instruction pipelining, pipeline hazards'
    ]},
    { name: '4. Programming and Data Structures', topics: [
      'Programming in C',
      'Recursion',
      'Arrays, stacks, queues',
      'Linked lists',
      'Trees, binary search trees',
      'Binary heaps',
      'Graphs (data structure)'
    ]},
    { name: '5. Algorithms', topics: [
      'Searching, sorting, hashing',
      'Asymptotic worst case time and space complexity',
      'Greedy algorithm design technique',
      'Dynamic programming design technique',
      'Divide-and-conquer design technique',
      'Graph traversals',
      'Minimum spanning trees',
      'Shortest paths'
    ]},
    { name: '6. Theory of Computation', topics: [
      'Regular expressions and finite automata',
      'Context-free grammars and push-down automata',
      'Regular and context-free languages, pumping lemma',
      'Turing machines and undecidability'
    ]},
    { name: '7. Compiler Design', topics: [
      'Lexical analysis, parsing, syntax-directed translation',
      'Runtime environments',
      'Intermediate code generation',
      'Local optimisation',
      'Data flow analyses: constant propagation, liveness analysis, common sub-expression elimination'
    ]},
    { name: '8. Operating System', topics: [
      'System calls, processes, threads, inter-process communication',
      'Concurrency and synchronization',
      'Deadlock',
      'CPU and I/O scheduling',
      'Memory management and virtual memory',
      'File systems'
    ]},
    { name: '9. Databases', topics: [
      'ER-model',
      'Relational model: relational algebra, tuple calculus, SQL',
      'Integrity constraints, normal forms',
      'File organization, indexing (B and B+ trees)',
      'Transactions and concurrency control'
    ]},
    { name: '10. Computer Networks', topics: [
      'Principles of layering',
      'Switching (circuit, packet, virtual circuit) and performance metrics',
      'Data link layer: error detection, Medium Access Control, Ethernet',
      'Distance vector and link state routing',
      'IPv4 — fragmentation, CIDR notation, network address translation',
      'TCP — flow control and congestion control, socket API',
      'DNS and HTTP'
    ]}
  ]
};

function blankTopic(parentId, name, order) {
  return {
    id: genId(), parentId, level: 'topic', name, order,
    lecture: false, notes: false, dpp: false, pyq: false, abhyas: false,
    difficulty: 'medium', remarks: '', status: 'notstarted',
    completedDate: null, completedTime: null
  };
}
async function seedIfEmpty() {
  const existing = await idbAll('nodes');
  if (existing.length > 0) return;
  const subjId = genId();
  await idbPut('nodes', { id: subjId, parentId: null, level: 'subject', name: SYLLABUS_SEED.subject, order: 0 });
  let uOrder = 0;
  for (const unit of SYLLABUS_SEED.units) {
    const unitId = genId();
    await idbPut('nodes', { id: unitId, parentId: subjId, level: 'unit', name: unit.name, order: uOrder++ });
    let tOrder = 0;
    for (const tname of unit.topics) {
      await idbPut('nodes', blankTopic(unitId, tname, tOrder++));
    }
  }
  await addHistory('seed', 'Syllabus Imported', `${SYLLABUS_SEED.subject} loaded with ${SYLLABUS_SEED.units.length} units.`);
}
async function ensureSettings() {
  const s = await idbGet('settings', 'main');
  if (!s) { await idbPut('settings', { ...DEFAULT_SETTINGS }); return { ...DEFAULT_SETTINGS }; }
  return s;
}

/* ---------------- History logging ---------------- */
async function addHistory(type, title, description) {
  const entry = { id: genId(), date: todayStr(), time: nowTime(), type, title, description: description || '' };
  await idbPut('history', entry);
  return entry;
}

/* ---------------- Revision engine ---------------- */
async function generateNextRevision(topic, revisionNumber, baseDateStr) {
  if (revisionNumber > REVISION_INTERVALS.length) return;
  const dueDate = addDays(baseDateStr, REVISION_INTERVALS[revisionNumber - 1]);
  const rev = {
    id: genId(), topicId: topic.id, topicName: topic.name, revisionNumber,
    dueDate, status: 'pending', completedDate: null, completedTime: null, notes: ''
  };
  await idbPut('revisions', rev);
}

async function toggleTopicField(topicId, field) {
  const topic = await idbGet('nodes', topicId);
  if (!topic) return;
  topic[field] = !topic[field];
  const fields = ['lecture', 'notes', 'dpp', 'pyq', 'abhyas'];
  const doneCount = fields.filter(f => topic[f]).length;
  topic.completionPercent = Math.round((doneCount / fields.length) * 100);
  const wasCompleted = topic.status === 'completed' || topic.status === 'revised';
  if (doneCount === fields.length) {
    if (!wasCompleted) {
      topic.status = 'completed';
      topic.completedDate = todayStr();
      topic.completedTime = nowTime();
      await idbPut('nodes', topic);
      await generateNextRevision(topic, 1, topic.completedDate);
      await addHistory('completed', `Completed: ${topic.name}`, 'Lecture, Notes, DPP, PYQ and Abhyas all marked done.');
    } else {
      await idbPut('nodes', topic);
    }
  } else {
    if (doneCount === 0) topic.status = 'notstarted';
    else if (!wasCompleted) topic.status = 'inprogress';
    await idbPut('nodes', topic);
  }
  if (topic[field] === true) {
    await addHistory('progress', `${labelFor(field)} marked for ${topic.name}`, '');
  }
  return topic;
}
function labelFor(f) {
  return { lecture: 'Lecture', notes: 'Notes', dpp: 'DPP', pyq: 'PYQ', abhyas: 'Abhyas' }[f] || f;
}

async function completeRevision(revId) {
  const rev = await idbGet('revisions', revId);
  if (!rev || rev.status === 'completed') return;
  rev.status = 'completed';
  rev.completedDate = todayStr();
  rev.completedTime = nowTime();
  await idbPut('revisions', rev);
  const topic = await idbGet('nodes', rev.topicId);
  if (topic) { topic.status = 'revised'; await idbPut('nodes', topic); }
  await addHistory('revision', `Revision ${rev.revisionNumber} completed`, rev.topicName);
  if (rev.revisionNumber < REVISION_INTERVALS.length && topic) {
    await generateNextRevision(topic, rev.revisionNumber + 1, rev.completedDate);
  }
}

/* ---------------- Discipline ---------------- */
async function getDisciplineDay(date) {
  let d = await idbGet('discipline', date);
  if (!d) {
    d = { date, lecture: false, pyq: false, dpp: false, revision: false, noPhone: false, noShorts: false, meditation: false };
  }
  return d;
}
async function toggleDiscipline(date, field) {
  const d = await getDisciplineDay(date);
  d[field] = !d[field];
  await idbPut('discipline', d);
  const meta = DISC_FIELDS.find(x => x.key === field);
  if (d[field]) await addHistory('discipline', `${meta.label} logged`, date === todayStr() ? 'Today' : date);
  return d;
}

/* ---------------- Streak computation (derived, always fresh) ---------------- */
function calcCurrentStreak(dateSet) {
  let streak = 0;
  let d = new Date();
  if (!dateSet.has(fmt(d))) d.setDate(d.getDate() - 1);
  while (dateSet.has(fmt(d))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}
function calcLongestStreak(dateSet) {
  if (dateSet.size === 0) return 0;
  const dates = Array.from(dateSet).sort();
  let longest = 1, cur = 1;
  for (let i = 1; i < dates.length; i++) {
    if (daysBetween(dates[i - 1], dates[i]) === 1) { cur++; longest = Math.max(longest, cur); }
    else cur = 1;
  }
  return longest;
}
async function buildStreakSets() {
  const nodes = await idbAll('nodes');
  const revisions = await idbAll('revisions');
  const discipline = await idbAll('discipline');
  const studySet = new Set();
  nodes.filter(n => n.level === 'topic' && n.completedDate).forEach(n => studySet.add(n.completedDate));
  revisions.filter(r => r.completedDate).forEach(r => studySet.add(r.completedDate));
  discipline.filter(d => d.lecture || d.pyq || d.dpp || d.revision).forEach(d => studySet.add(d.date));
  const discSet = new Set();
  discipline.filter(d => d.noPhone && d.noShorts && d.meditation).forEach(d => discSet.add(d.date));
  return { studySet, discSet };
}

/* ---------------- Data helpers ---------------- */
async function getTree() {
  const nodes = await idbAll('nodes');
  const subjects = nodes.filter(n => n.level === 'subject').sort((a, b) => a.order - b.order);
  return subjects.map(s => ({
    ...s,
    units: nodes.filter(n => n.parentId === s.id).sort((a, b) => a.order - b.order).map(u => ({
      ...u,
      topics: nodes.filter(n => n.parentId === u.id).sort((a, b) => a.order - b.order)
    }))
  }));
}
function subjectStats(subject) {
  let total = 0, completed = 0, fieldsDone = { lecture: 0, notes: 0, dpp: 0, pyq: 0, abhyas: 0 };
  subject.units.forEach(u => u.topics.forEach(t => {
    total++;
    if (t.status === 'completed' || t.status === 'revised') completed++;
    ['lecture', 'notes', 'dpp', 'pyq', 'abhyas'].forEach(f => { if (t[f]) fieldsDone[f]++; });
  }));
  return { total, completed, pct: total ? Math.round((completed / total) * 100) : 0, fieldsDone };
}

/* ---------------- Toasts ---------------- */
function showToast(title, body, kind) {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'overdue' ? ' overdue' : '');
  el.innerHTML = `<div class="tt-head"><span>${title}</span><span class="tt-close">&times;</span></div><div class="tt-body">${body}</div>`;
  el.querySelector('.tt-close').onclick = () => el.remove();
  stack.appendChild(el);
  setTimeout(() => el.remove(), 9000);
}
function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 720;
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch (e) { /* audio not available */ }
}

/* ---------------- Modal ---------------- */
function openModal(html) {
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('show');
}
function closeModal() { document.getElementById('modalOverlay').classList.remove('show'); }
document.getElementById('modalOverlay').addEventListener('click', (e) => { if (e.target.id === 'modalOverlay') closeModal(); });

/* ================================================================
   NAVIGATION
   ================================================================ */
const PAGES = ['dashboard', 'subjects', 'revision', 'discipline', 'calendar', 'analytics', 'history', 'settings', 'about'];
function goToPage(name) {
  PAGES.forEach(p => {
    document.getElementById('page-' + p).classList.toggle('active', p === name);
    document.querySelector(`.nav-item[data-page="${p}"]`)?.classList.toggle('active', p === name);
  });
  renderPage(name);
}
async function renderPage(name) {
  if (name === 'dashboard') await renderDashboard();
  if (name === 'subjects') await renderSubjects();
  if (name === 'revision') await renderRevision();
  if (name === 'discipline') await renderDiscipline();
  if (name === 'calendar') await renderCalendar();
  if (name === 'analytics') await renderAnalytics();
  if (name === 'history') await renderHistory();
  if (name === 'settings') await renderSettings();
}
document.querySelectorAll('.nav-item[data-page]').forEach(el => {
  el.addEventListener('click', () => goToPage(el.dataset.page));
});
document.getElementById('collapseBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});

/* ================================================================
   DASHBOARD
   ================================================================ */
async function renderDashboard() {
  const settings = await ensureSettings();
  const today = todayStr();
  const dayNumber = daysBetween(settings.prepStart, today) + 1;
  const daysToSyllabus = daysBetween(today, settings.syllabusTarget);
  const daysToGate = daysBetween(today, settings.examDate);
  const totalPrepDuration = daysBetween(settings.prepStart, settings.examDate);
  const elapsed = daysBetween(settings.prepStart, today);
  const timeProgress = Math.min(100, Math.max(0, Math.round((elapsed / totalPrepDuration) * 100)));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning, Ronak' : hour < 17 ? 'Good Afternoon, Ronak' : 'Good Evening, Ronak';
  document.getElementById('greetingEyebrow').textContent = greeting;
  document.getElementById('dayNumberHeading').textContent = dayNumber > 0 ? `Day ${dayNumber}` : `Starts in ${-dayNumber} days`;
  document.getElementById('motivationLine').textContent = daysToGate > 0
    ? `${daysToGate} days remain until GATE. Keep going.`
    : `Exam day is here. Trust your preparation.`;
  document.getElementById('statDaysGate').textContent = daysToGate;
  document.getElementById('statDaysSyllabus').textContent = daysToSyllabus;
  document.getElementById('statTimeProgress').textContent = timeProgress + '%';

  const tree = await getTree();
  let totalTopics = 0, completedTopics = 0, completedToday = 0;
  tree.forEach(s => s.units.forEach(u => u.topics.forEach(t => {
    totalTopics++;
    if (t.status === 'completed' || t.status === 'revised') completedTopics++;
    if (t.completedDate === today) completedToday++;
  })));
  const overallPct = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const revisions = await idbAll('revisions');
  const pending = revisions.filter(r => r.status === 'pending');
  const overdue = pending.filter(r => r.dueDate < today).length;
  const dueToday = pending.filter(r => r.dueDate === today).length;

  const { studySet, discSet } = await buildStreakSets();
  const studyCur = calcCurrentStreak(studySet);
  const discCur = calcCurrentStreak(discSet);

  const cards = [
    icon('&#128197;', 'Preparation Day', dayNumber > 0 ? dayNumber : 0, `since ${niceDate(settings.prepStart)}`),
    icon('&#128293;', 'Study Streak', studyCur, 'consecutive days'),
    icon('&#9673;', 'Discipline Streak', discCur, 'consecutive days'),
    icon('&#8635;', 'Revisions Due', dueToday + overdue, overdue > 0 ? `${overdue} overdue` : 'all on schedule'),
    icon('&#127942;', 'Overall Completion', overallPct + '%', `${completedTopics}/${totalTopics} topics`),
    icon('&#9989;', 'Completed Today', completedToday, 'topics finished today'),
    icon('&#128213;', 'Total Subjects', tree.length, `${tree.reduce((a, s) => a + s.units.length, 0)} units`),
    icon('&#9203;', 'Pending Topics', totalTopics - completedTopics, 'left to start/finish')
  ];
  document.getElementById('dashStatCards').innerHTML = cards.join('');

  document.getElementById('dashRevisions').innerHTML = pending.length === 0
    ? emptyState('&#127881;', 'No revisions pending', 'Complete a topic to start the revision cycle.')
    : pending.sort((a, b) => a.dueDate < b.dueDate ? -1 : 1).slice(0, 6).map(r => revisionRowMini(r, today)).join('');

  const hist = (await idbAll('history')).sort((a, b) => (b.date + b.time) > (a.date + a.time) ? 1 : -1).slice(0, 8);
  document.getElementById('dashActivity').innerHTML = hist.length === 0
    ? emptyState('&#128221;', 'No activity yet', 'Start checking off Lecture / Notes / DPP / PYQ / Abhyas in Subjects.')
    : hist.map(h => activityRow(h)).join('');

  document.getElementById('dashSubjects').innerHTML = tree.length === 0
    ? emptyState('&#128218;', 'No subjects yet', 'Add a subject in the Subjects tab.')
    : tree.map(s => {
        const st = subjectStats(s);
        return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div style="font-weight:600;font-size:13.5px;">${s.name}</div>
          <div style="font-family:var(--font-mono);color:var(--gold);font-size:13px;">${st.pct}%</div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${st.pct}%;"></div></div>
        <div style="margin-top:8px;color:var(--text-dim);font-size:12px;">${st.completed}/${st.total} topics · ${s.units.length} units</div>
        </div>`;
      }).join('');

  checkNotifications(pending, today);
}
function icon(ic, label, value, delta) {
  return `<div class="card stat-card"><div class="top"><div class="ic-wrap" style="background:var(--gold-dim);color:var(--gold);">${ic}</div></div>
    <div class="value">${value}</div><div class="label">${label}</div><div class="delta">${delta}</div></div>`;
}
function emptyState(ic, title, sub) {
  return `<div class="empty-state"><div class="ic">${ic}</div><div class="ttl">${title}</div><div>${sub}</div></div>`;
}
function activityRow(h) {
  const colors = { completed: 'var(--st-completed)', progress: 'var(--st-inprogress)', revision: 'var(--st-revised)', discipline: 'var(--gold)', seed: 'var(--cyan)' };
  return `<div class="activity-row"><div class="dot" style="background:${colors[h.type] || 'var(--text-dim)'}"></div>
    <div style="flex:1;"><div>${h.title}</div><div class="t">${niceDate(h.date)} · ${h.time}</div></div></div>`;
}
function revisionRowMini(r, today) {
  const status = r.dueDate < today ? 'overdue' : r.dueDate === today ? 'today' : 'upcoming';
  const label = status === 'overdue' ? 'Overdue' : status === 'today' ? 'Due Today' : niceDate(r.dueDate);
  return `<div class="activity-row"><div class="dot" style="background:${status === 'overdue' ? 'var(--red)' : status === 'today' ? 'var(--yellow)' : 'var(--cyan)'}"></div>
    <div style="flex:1;"><div>${r.topicName} <span style="color:var(--text-dim);font-size:11px;">· Rev ${r.revisionNumber}</span></div><div class="t">${label}</div></div>
    <button class="btn sm" onclick="completeRevision('${r.id}').then(()=>renderPage(currentPage()))">Done</button></div>`;
}
function currentPage() { return PAGES.find(p => document.getElementById('page-' + p).classList.contains('active')); }

async function checkNotifications(pending, today) {
  const dot = document.getElementById('notifDot');
  const due = pending.filter(r => r.dueDate <= today);
  dot.style.display = due.length > 0 ? 'block' : 'none';
}
document.getElementById('notifBtn').addEventListener('click', async () => {
  const revisions = await idbAll('revisions');
  const today = todayStr();
  const due = revisions.filter(r => r.status === 'pending' && r.dueDate <= today);
  if (due.length === 0) { showToast('All caught up', 'No revisions due right now.'); return; }
  const settings = await ensureSettings();
  due.slice(0, 5).forEach(r => {
    const overdue = r.dueDate < today;
    showToast((overdue ? '&#128276; Overdue Revision' : '&#128276; Revision Due'),
      `${r.topicName} · Rev ${r.revisionNumber} · ${overdue ? 'was due ' + niceDate(r.dueDate) : 'due today'}`, overdue ? 'overdue' : '');
  });
  if (settings.sound) playChime();
});
let soundOn = true;
document.getElementById('soundBtn').addEventListener('click', async () => {
  const s = await ensureSettings(); s.sound = !s.sound; await idbPut('settings', s);
  document.getElementById('soundBtn').style.color = s.sound ? '' : 'var(--text-dim)';
  showToast('Sound ' + (s.sound ? 'enabled' : 'muted'), '');
});

/* ================================================================
   SUBJECTS
   ================================================================ */
async function renderSubjects() {
  const tree = await getTree();
  const container = document.getElementById('subjectsTree');
  if (tree.length === 0) { container.innerHTML = emptyState('&#128218;', 'No subjects yet', 'Click "+ Add Subject" to begin.'); return; }
  container.innerHTML = tree.map(s => {
    const st = subjectStats(s);
    return `<div class="subject-block">
      <div class="subject-head" data-id="${s.id}">
        <span class="chev">&#9656;</span>
        <span class="sname">${s.name}</span>
        <span class="spct">${st.pct}%</span>
        <button class="btn sm ghost" onclick="event.stopPropagation(); promptAddUnit('${s.id}')">+ Unit</button>
      </div>
      <div class="subject-body" data-body="${s.id}">
        ${s.units.map(u => unitHtml(u)).join('')}
      </div>
    </div>`;
  }).join('');

  container.querySelectorAll('.subject-head').forEach(h => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      h.classList.toggle('open');
      container.querySelector(`.subject-body[data-body="${h.dataset.id}"]`).classList.toggle('open');
    });
  });
  container.querySelectorAll('.unit-head').forEach(h => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      h.classList.toggle('open');
      container.querySelector(`.unit-body[data-body="${h.dataset.id}"]`).classList.toggle('open');
    });
  });
  container.querySelectorAll('.chk').forEach(c => {
    c.addEventListener('click', async (e) => {
      e.stopPropagation();
      await toggleTopicField(c.dataset.topic, c.dataset.field);
      await renderSubjects();
      reopenTrail(container, c.dataset.topic);
    });
  });
  container.querySelectorAll('.tname').forEach(t => {
    t.addEventListener('click', () => openTopicModal(t.dataset.topic));
  });
}
function unitHtml(u) {
  const total = u.topics.length, done = u.topics.filter(t => t.status === 'completed' || t.status === 'revised').length;
  return `<div class="unit-block">
    <div class="unit-head" data-id="${u.id}">
      <span class="chev">&#9656;</span>
      <span class="uname">${u.name}</span>
      <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-dim);">${done}/${total}</span>
      <button class="btn sm ghost" onclick="event.stopPropagation(); promptAddTopic('${u.id}')">+ Topic</button>
    </div>
    <div class="unit-body" data-body="${u.id}">
      ${u.topics.map(t => topicRowHtml(t)).join('') || `<div style="padding:8px 12px;color:var(--text-dim);font-size:12px;">No topics yet.</div>`}
    </div>
  </div>`;
}
function topicRowHtml(t) {
  const pillClass = { notstarted: 'notstarted', inprogress: 'inprogress', completed: 'completed', revised: 'revised' }[t.status] || 'notstarted';
  const pillLabel = { notstarted: 'Not Started', inprogress: 'In Progress', completed: 'Completed', revised: 'Revised' }[t.status];
  const fields = [['lecture', 'L'], ['notes', 'N'], ['dpp', 'D'], ['pyq', 'P'], ['abhyas', 'A']];
  return `<div class="topic-row" data-topicrow="${t.id}">
    <span class="tname" data-topic="${t.id}">${t.name}</span>
    <span class="pill ${pillClass}">${pillLabel}</span>
    <div class="checks">
      ${fields.map(([f, l]) => `<div class="chk ${t[f] ? 'on' : ''}" title="${labelFor(f)}" data-topic="${t.id}" data-field="${f}">${l}</div>`).join('')}
    </div>
    <span class="pct">${t.completionPercent || 0}%</span>
  </div>`;
}
function reopenTrail(container, topicId) {
  const row = container.querySelector(`[data-topicrow="${topicId}"]`);
  if (!row) return;
  const unitBody = row.closest('.unit-body');
  const subjectBody = row.closest('.subject-body');
  if (unitBody) { unitBody.classList.add('open'); container.querySelector(`.unit-head[data-id="${unitBody.dataset.body}"]`)?.classList.add('open'); }
  if (subjectBody) { subjectBody.classList.add('open'); container.querySelector(`.subject-head[data-id="${subjectBody.dataset.body}"]`)?.classList.add('open'); }
  row.scrollIntoView({ block: 'nearest' });
}

async function openTopicModal(topicId) {
  const t = await idbGet('nodes', topicId);
  if (!t) return;
  openModal(`
    <h3>${t.name}</h3>
    <div class="field"><label>Difficulty</label>
      <select id="mDifficulty">
        <option value="easy" ${t.difficulty === 'easy' ? 'selected' : ''}>Easy</option>
        <option value="medium" ${t.difficulty === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="hard" ${t.difficulty === 'hard' ? 'selected' : ''}>Hard</option>
      </select>
    </div>
    <div class="field"><label>Remarks</label><textarea id="mRemarks">${t.remarks || ''}</textarea></div>
    <div class="field"><label>Status</label><div class="pill ${t.status}">${t.status}</div></div>
    ${t.completedDate ? `<div class="field"><label>Completed</label><div style="font-family:var(--font-mono);font-size:13px;">${niceDate(t.completedDate)} · ${t.completedTime}</div></div>` : ''}
    <div class="modal-actions">
      <button class="btn danger" id="mDelete">Delete Topic</button>
      <button class="btn" onclick="closeModal()">Cancel</button>
      <button class="btn primary" id="mSave">Save</button>
    </div>
  `);
  document.getElementById('mSave').onclick = async () => {
    t.difficulty = document.getElementById('mDifficulty').value;
    t.remarks = document.getElementById('mRemarks').value;
    await idbPut('nodes', t);
    closeModal(); showToast('Saved', t.name); await renderPage(currentPage());
  };
  document.getElementById('mDelete').onclick = async () => {
    if (!confirm('Delete this topic permanently?')) return;
    await idbDelete('nodes', t.id);
    const revs = (await idbAll('revisions')).filter(r => r.topicId === t.id);
    for (const r of revs) await idbDelete('revisions', r.id);
    closeModal(); await renderPage(currentPage());
  };
}
window.promptAddUnit = function (subjectId) {
  openModal(`<h3>Add Unit</h3><div class="field"><label>Unit name</label><input id="mName" placeholder="e.g. 11. Advanced Topics"></div>
  <div class="modal-actions"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn primary" id="mAdd">Add</button></div>`);
  document.getElementById('mAdd').onclick = async () => {
    const name = document.getElementById('mName').value.trim();
    if (!name) return;
    const siblings = (await idbAll('nodes')).filter(n => n.parentId === subjectId);
    await idbPut('nodes', { id: genId(), parentId: subjectId, level: 'unit', name, order: siblings.length });
    closeModal(); await renderSubjects();
  };
};
window.promptAddTopic = function (unitId) {
  openModal(`<h3>Add Topic</h3><div class="field"><label>Topic name</label><input id="mName" placeholder="e.g. Segmentation faults"></div>
  <div class="modal-actions"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn primary" id="mAdd">Add</button></div>`);
  document.getElementById('mAdd').onclick = async () => {
    const name = document.getElementById('mName').value.trim();
    if (!name) return;
    const siblings = (await idbAll('nodes')).filter(n => n.parentId === unitId);
    await idbPut('nodes', blankTopic(unitId, name, siblings.length));
    closeModal(); await renderSubjects();
  };
};
document.getElementById('addSubjectBtn').addEventListener('click', () => {
  openModal(`<h3>Add Subject</h3><div class="field"><label>Subject name</label><input id="mName" placeholder="e.g. GATE CS — Extra Practice"></div>
  <div class="modal-actions"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn primary" id="mAdd">Add</button></div>`);
  document.getElementById('mAdd').onclick = async () => {
    const name = document.getElementById('mName').value.trim();
    if (!name) return;
    const siblings = (await idbAll('nodes')).filter(n => n.level === 'subject');
    await idbPut('nodes', { id: genId(), parentId: null, level: 'subject', name, order: siblings.length });
    closeModal(); await renderSubjects();
  };
});
document.getElementById('addUnitTopBtn').addEventListener('click', async () => {
  const subjects = (await idbAll('nodes')).filter(n => n.level === 'subject');
  if (subjects.length === 0) { showToast('Add a subject first', ''); return; }
  promptAddUnit(subjects[0].id);
});

/* ================================================================
   REVISION CENTER
   ================================================================ */
async function renderRevision() {
  const revisions = await idbAll('revisions');
  const today = todayStr();
  const pending = revisions.filter(r => r.status === 'pending');
  const overdue = pending.filter(r => r.dueDate < today);
  const dueToday = pending.filter(r => r.dueDate === today);
  const tomorrow = addDays(today, 1);
  const dueTomorrow = pending.filter(r => r.dueDate === tomorrow);
  const upcoming = pending.filter(r => r.dueDate > tomorrow).sort((a, b) => a.dueDate < b.dueDate ? -1 : 1);
  const completed = revisions.filter(r => r.status === 'completed').length;

  document.getElementById('revisionSummary').innerHTML = [
    icon('&#128308;', 'Overdue', overdue.length, 'need attention'),
    icon('&#128993;', 'Due Today', dueToday.length, 'stay on schedule'),
    icon('&#128998;', 'Due Tomorrow', dueTomorrow.length, 'plan ahead'),
    icon('&#9989;', 'Completed', completed, 'all-time revisions')
  ].join('');

  const groups = [
    ['Overdue', overdue, 'overdue'],
    ['Due Today', dueToday, 'today'],
    ['Due Tomorrow', dueTomorrow, 'upcoming'],
    ['Upcoming', upcoming, 'upcoming']
  ];
  document.getElementById('revisionGroups').innerHTML = groups.map(([label, list, cls]) => `
    <div class="section-title">${label} <span style="color:var(--text-dim); font-size:12px; font-weight:400;">(${list.length})</span></div>
    <div class="card">${list.length === 0 ? emptyState('&#10003;', 'Nothing here', '') : list.map(r => revisionFullRow(r, cls)).join('')}</div>
  `).join('');

  document.querySelectorAll('[data-revdone]').forEach(b => {
    b.addEventListener('click', async () => { await completeRevision(b.dataset.revdone); await renderRevision(); });
  });
}
function revisionFullRow(r, cls) {
  return `<div class="activity-row">
    <div class="dot" style="background:var(--${cls === 'overdue' ? 'red' : cls === 'today' ? 'yellow' : 'cyan'})"></div>
    <div style="flex:1;">
      <div>${r.topicName}</div>
      <div class="t">Revision ${r.revisionNumber} · Due ${niceDate(r.dueDate)}</div>
    </div>
    <span class="pill ${cls}">${cls === 'overdue' ? 'Overdue' : cls === 'today' ? 'Today' : 'Upcoming'}</span>
    <button class="btn sm primary" data-revdone="${r.id}">Mark Done</button>
  </div>`;
}

/* ================================================================
   DAILY DISCIPLINE
   ================================================================ */
async function renderDiscipline() {
  const today = todayStr();
  document.getElementById('disciplineDateLabel').textContent = niceDate(today) + ' — resets at midnight, history remembered forever.';
  const day = await getDisciplineDay(today);
  document.getElementById('disciplineGrid').innerHTML = DISC_FIELDS.map(f => `
    <div class="disc-item ${day[f.key] ? 'on' : ''}" data-field="${f.key}">
      <div class="ic">${f.ic}</div>
      <div class="lbl">${f.label}</div>
      <div class="check">${day[f.key] ? '&#10003; Done' : ''}</div>
    </div>`).join('');
  document.querySelectorAll('#disciplineGrid .disc-item').forEach(el => {
    el.addEventListener('click', async () => { await toggleDiscipline(today, el.dataset.field); await renderDiscipline(); });
  });
  const { studySet, discSet } = await buildStreakSets();
  document.getElementById('studyStreakCur').textContent = calcCurrentStreak(studySet);
  document.getElementById('studyStreakLong').textContent = calcLongestStreak(studySet);
  document.getElementById('discStreakCur').textContent = calcCurrentStreak(discSet);
  document.getElementById('discStreakLong').textContent = calcLongestStreak(discSet);
}

/* ================================================================
   CALENDAR
   ================================================================ */
let calYear = new Date().getFullYear(), calMonth = new Date().getMonth();
async function renderCalendar() {
  document.getElementById('calMonthLabel').textContent = monthLabel(calYear, calMonth);
  const nodes = await idbAll('nodes');
  const revisions = await idbAll('revisions');
  const discipline = await idbAll('discipline');
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = todayStr();

  const activityByDate = {};
  nodes.filter(n => n.level === 'topic' && n.completedDate).forEach(n => {
    (activityByDate[n.completedDate] ||= []).push({ type: 'topic', label: n.name });
  });
  revisions.filter(r => r.completedDate).forEach(r => {
    (activityByDate[r.completedDate] ||= []).push({ type: 'revision', label: r.topicName + ' (Rev ' + r.revisionNumber + ')' });
  });
  const discByDate = {}; discipline.forEach(d => discByDate[d.date] = d);

  let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = fmt(new Date(calYear, calMonth, d));
    const acts = activityByDate[dateStr] || [];
    const disc = discByDate[dateStr];
    const discGood = disc && disc.noPhone && disc.noShorts && disc.meditation;
    let cls = '';
    if (dateStr < today) {
      if (acts.length >= 2 || (acts.length >= 1 && discGood)) cls = 'g-excellent';
      else if (acts.length === 1 || discGood) cls = 'g-average';
      else if (dateStr >= (await ensureSettings()).prepStart) cls = 'g-missed';
    }
    if (dateStr === today) cls += ' today';
    html += `<div class="cal-day ${cls}" data-date="${dateStr}">
      <div class="dnum">${d}</div>
      <div class="dot-row">${acts.slice(0, 4).map(a => `<div class="adot" style="background:${a.type === 'topic' ? 'var(--st-completed)' : 'var(--st-revised)'}"></div>`).join('')}</div>
    </div>`;
  }
  document.getElementById('calGrid').innerHTML = html;
  document.querySelectorAll('.cal-day[data-date]').forEach(el => {
    el.addEventListener('click', () => openDayModal(el.dataset.date, activityByDate[el.dataset.date] || [], discByDate[el.dataset.date]));
  });
}
function openDayModal(dateStr, acts, disc) {
  openModal(`<h3>${niceDate(dateStr)}</h3>
    <div class="section-title" style="margin-top:0;">Activities</div>
    ${acts.length === 0 ? '<p style="color:var(--text-dim);font-size:13px;">No study activity logged.</p>' :
      acts.map(a => `<div class="activity-row"><div class="dot" style="background:${a.type === 'topic' ? 'var(--st-completed)' : 'var(--st-revised)'}"></div><div>${a.label}</div></div>`).join('')}
    <div class="section-title">Discipline</div>
    ${disc ? DISC_FIELDS.map(f => `<div class="activity-row"><div class="dot" style="background:${disc[f.key] ? 'var(--gold)' : 'var(--text-dim)'}"></div><div>${f.label}: ${disc[f.key] ? 'Done' : 'Not done'}</div></div>`).join('') : '<p style="color:var(--text-dim);font-size:13px;">No discipline card for this day.</p>'}
    <div class="modal-actions"><button class="btn" onclick="closeModal()">Close</button></div>`);
}
document.getElementById('calPrev').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
document.getElementById('calNext').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
document.getElementById('calToday').addEventListener('click', () => { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); renderCalendar(); });

/* ================================================================
   ANALYTICS
   ================================================================ */
let chartRefs = {};
function destroyChart(key) { if (chartRefs[key]) { chartRefs[key].destroy(); delete chartRefs[key]; } }
async function renderAnalytics() {
  const tree = await getTree();
  const allTopics = [];
  tree.forEach(s => s.units.forEach(u => u.topics.forEach(t => allTopics.push({ ...t, subject: s.name }))));
  const total = allTopics.length;
  const completed = allTopics.filter(t => t.status === 'completed' || t.status === 'revised').length;
  const inProgress = allTopics.filter(t => t.status === 'inprogress').length;
  const notStarted = allTopics.filter(t => t.status === 'notstarted').length;
  const revisions = await idbAll('revisions');

  document.getElementById('analyticsSummary').innerHTML = [
    icon('&#127942;', 'Overall Progress', total ? Math.round(completed / total * 100) + '%' : '0%', `${completed}/${total} topics`),
    icon('&#128203;', 'Avg Daily Completion', avgDaily(allTopics), 'topics/day since start'),
    icon('&#8635;', 'Revisions Completed', revisions.filter(r => r.status === 'completed').length, `of ${revisions.length} total`),
    icon('&#128293;', 'Most Active Subject', mostCompletedSubject(tree)?.name?.slice(0, 18) || '—', 'by topics completed')
  ].join('');

  if (typeof Chart !== 'undefined') {
    Chart.defaults.color = '#9298AC';
    Chart.defaults.font.family = 'Inter';
    destroyChart('overall');
    chartRefs.overall = new Chart(document.getElementById('chartOverall'), {
      type: 'doughnut',
      data: { labels: ['Completed', 'In Progress', 'Not Started'], datasets: [{ data: [completed, inProgress, notStarted], backgroundColor: ['#35C782', '#4C8DFF', '#7B8194'], borderWidth: 0 }] },
      options: { plugins: { legend: { position: 'bottom' } }, cutout: '65%' }
    });

    const fieldTotals = { Lecture: 0, Notes: 0, DPP: 0, PYQ: 0, Abhyas: 0 };
    const fieldKeys = { Lecture: 'lecture', Notes: 'notes', DPP: 'dpp', PYQ: 'pyq', Abhyas: 'abhyas' };
    Object.keys(fieldTotals).forEach(k => fieldTotals[k] = allTopics.filter(t => t[fieldKeys[k]]).length);
    destroyChart('fields');
    chartRefs.fields = new Chart(document.getElementById('chartFields'), {
      type: 'bar',
      data: { labels: Object.keys(fieldTotals), datasets: [{ label: 'Topics', data: Object.values(fieldTotals), backgroundColor: '#E3B463', borderRadius: 6 }] },
      options: { scales: { y: { beginAtZero: true, max: total, grid: { color: 'rgba(255,255,255,0.06)' } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } }
    });

    destroyChart('subjects');
    chartRefs.subjects = new Chart(document.getElementById('chartSubjects'), {
      type: 'bar',
      data: {
        labels: tree.map(s => s.name.length > 16 ? s.name.slice(0, 16) + '…' : s.name),
        datasets: [{ label: '% Complete', data: tree.map(s => subjectStats(s).pct), backgroundColor: '#49D3C7', borderRadius: 6 }]
      },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.06)' } }, y: { grid: { display: false } } }, plugins: { legend: { display: false } } }
    });

    const weeks = last8Weeks(allTopics);
    destroyChart('weekly');
    chartRefs.weekly = new Chart(document.getElementById('chartWeekly'), {
      type: 'line',
      data: { labels: weeks.map(w => w.label), datasets: [{ label: 'Topics Completed', data: weeks.map(w => w.count), borderColor: '#E3B463', backgroundColor: 'rgba(227,180,99,0.15)', fill: true, tension: 0.35 }] },
      options: { scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } }
    });
  } else {
    ['chartOverall', 'chartFields', 'chartSubjects', 'chartWeekly'].forEach(id => {
      document.getElementById(id).replaceWith(Object.assign(document.createElement('div'), { innerHTML: '<p style="color:var(--text-dim);font-size:12px;">Charts need an internet connection on first load.</p>' }));
    });
  }

  document.getElementById('heatmap').innerHTML = last90DaysHeat(allTopics);
  document.getElementById('rankMostComplete').innerHTML = tree.slice().sort((a, b) => subjectStats(b).completed - subjectStats(a).completed)
    .map((s, i) => `<div class="rank-row"><div class="rn">${i + 1}</div><div class="rname">${s.name}</div><div class="rval">${subjectStats(s).completed} done</div></div>`).join('') || emptyState('', 'No data', '');
  document.getElementById('rankMostPending').innerHTML = tree.slice().sort((a, b) => (subjectStats(b).total - subjectStats(b).completed) - (subjectStats(a).total - subjectStats(a).completed))
    .map((s, i) => `<div class="rank-row"><div class="rn">${i + 1}</div><div class="rname">${s.name}</div><div class="rval">${subjectStats(s).total - subjectStats(s).completed} left</div></div>`).join('') || emptyState('', 'No data', '');
}
function avgDaily(topics) {
  const done = topics.filter(t => t.completedDate);
  if (done.length === 0) return '0';
  const earliest = done.reduce((a, t) => t.completedDate < a ? t.completedDate : a, done[0].completedDate);
  const span = Math.max(1, daysBetween(earliest, todayStr()) + 1);
  return (done.length / span).toFixed(2);
}
function mostCompletedSubject(tree) {
  return tree.slice().sort((a, b) => subjectStats(b).completed - subjectStats(a).completed)[0];
}
function last8Weeks(topics) {
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const end = addDays(todayStr(), -7 * i);
    const start = addDays(end, -6);
    const count = topics.filter(t => t.completedDate && t.completedDate >= start && t.completedDate <= end).length;
    weeks.push({ label: niceDate(start).split(' ').slice(0, 2).join(' '), count });
  }
  return weeks;
}
function last90DaysHeat(topics) {
  let html = '';
  for (let i = 89; i >= 0; i--) {
    const d = addDays(todayStr(), -i);
    const count = topics.filter(t => t.completedDate === d).length;
    const shade = count === 0 ? 'rgba(255,255,255,0.04)' : count === 1 ? 'rgba(227,180,99,0.35)' : count === 2 ? 'rgba(227,180,99,0.65)' : '#E3B463';
    html += `<div title="${niceDate(d)}: ${count} topic(s)" style="aspect-ratio:1;border-radius:3px;background:${shade};"></div>`;
  }
  return html;
}

/* ================================================================
   HISTORY
   ================================================================ */
async function renderHistory() {
  const hist = (await idbAll('history')).sort((a, b) => (b.date + b.time) > (a.date + a.time) ? 1 : -1);
  const container = document.getElementById('historyTimeline');
  if (hist.length === 0) { container.innerHTML = emptyState('&#128337;', 'No history yet', 'Your actions will appear here permanently.'); return; }
  container.innerHTML = hist.map(h => `<div class="tl-item"><div class="tl-date">${niceDate(h.date)}<br>${h.time}</div><div class="tl-line"></div>
    <div class="tl-content"><div class="ttl">${h.title}</div><div class="desc">${h.description || ''}</div></div></div>`).join('');
}

/* ================================================================
   SETTINGS
   ================================================================ */
async function renderSettings() {
  const s = await ensureSettings();
  document.getElementById('setPrepStart').value = s.prepStart;
  document.getElementById('setSyllabusDate').value = s.syllabusTarget;
  document.getElementById('setExamDate').value = s.examDate;
  document.getElementById('setAnimations').checked = s.animations;
  document.getElementById('setSound').checked = s.sound;
  document.getElementById('setDailyGoal').value = s.dailyGoal;
}
['setPrepStart', 'setSyllabusDate', 'setExamDate', 'setDailyGoal'].forEach(id => {
  document.getElementById(id).addEventListener('change', async (e) => {
    const s = await ensureSettings();
    const map = { setPrepStart: 'prepStart', setSyllabusDate: 'syllabusTarget', setExamDate: 'examDate', setDailyGoal: 'dailyGoal' };
    s[map[id]] = id === 'setDailyGoal' ? Number(e.target.value) : e.target.value;
    await idbPut('settings', s);
    showToast('Saved', 'Setting updated.');
  });
});
document.getElementById('setAnimations').addEventListener('change', async (e) => {
  const s = await ensureSettings(); s.animations = e.target.checked; await idbPut('settings', s);
  document.body.classList.toggle('reduce-motion', !e.target.checked);
});
document.getElementById('setSound').addEventListener('change', async (e) => {
  const s = await ensureSettings(); s.sound = e.target.checked; await idbPut('settings', s);
});
document.getElementById('resetDataBtn').addEventListener('click', async () => {
  if (!confirm('This will permanently delete ALL subjects, revisions, discipline logs and history. Continue?')) return;
  if (!confirm('Are you absolutely sure? This cannot be undone.')) return;
  await idbClear('nodes'); await idbClear('revisions'); await idbClear('history'); await idbClear('discipline'); await idbClear('settings');
  await ensureSettings(); await seedIfEmpty();
  showToast('Reset complete', 'GATE OS has been restored to a fresh state.');
  goToPage('dashboard');
});

/* ---------------- Export / Import ---------------- */
async function exportAllData() {
  return {
    exportedAt: new Date().toISOString(),
    nodes: await idbAll('nodes'),
    revisions: await idbAll('revisions'),
    history: await idbAll('history'),
    discipline: await idbAll('discipline'),
    settings: await ensureSettings()
  };
}
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
document.getElementById('exportJsonBtn').addEventListener('click', async () => {
  const data = await exportAllData();
  downloadFile(`gateos-backup-${todayStr()}.json`, JSON.stringify(data, null, 2), 'application/json');
});
document.getElementById('exportCsvBtn').addEventListener('click', async () => {
  const tree = await getTree();
  let rows = [['Subject', 'Unit', 'Topic', 'Lecture', 'Notes', 'DPP', 'PYQ', 'Abhyas', 'Status', 'Difficulty', 'Completed Date']];
  tree.forEach(s => s.units.forEach(u => u.topics.forEach(t => {
    rows.push([s.name, u.name, t.name, t.lecture, t.notes, t.dpp, t.pyq, t.abhyas, t.status, t.difficulty, t.completedDate || '']);
  })));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile(`gateos-progress-${todayStr()}.csv`, csv, 'text/csv');
});
document.getElementById('exportPdfBtn').addEventListener('click', async () => {
  const tree = await getTree();
  const win = window.open('', '_blank');
  const s = await ensureSettings();
  let body = `<h1 style="font-family:sans-serif;">GATE OS — Progress Report</h1><p>Generated ${niceDate(todayStr())}</p>`;
  tree.forEach(sub => {
    const st = subjectStats(sub);
    body += `<h2 style="font-family:sans-serif;">${sub.name} — ${st.pct}% (${st.completed}/${st.total})</h2><ul>`;
    sub.units.forEach(u => { body += `<li><strong>${u.name}</strong><ul>` + u.topics.map(t => `<li>${t.name} — ${t.status}</li>`).join('') + `</ul></li>`; });
    body += `</ul>`;
  });
  win.document.write(`<html><head><title>GATE OS Report</title></head><body style="font-family:sans-serif;color:#111;">${body}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 400);
});
document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
document.getElementById('importFile').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!confirm('Import will replace all current data. Continue?')) return;
      await idbClear('nodes'); await idbClear('revisions'); await idbClear('history'); await idbClear('discipline'); await idbClear('settings');
      for (const n of data.nodes || []) await idbPut('nodes', n);
      for (const r of data.revisions || []) await idbPut('revisions', r);
      for (const h of data.history || []) await idbPut('history', h);
      for (const d of data.discipline || []) await idbPut('discipline', d);
      if (data.settings) await idbPut('settings', data.settings);
      showToast('Import complete', 'Your backup has been restored.');
      goToPage('dashboard');
    } catch (err) { showToast('Import failed', 'The file was not a valid GATE OS backup.', 'overdue'); }
  };
  reader.readAsText(file);
});

/* ================================================================
   GLOBAL SEARCH
   ================================================================ */
const searchInput = document.getElementById('globalSearch');
const searchResults = document.getElementById('searchResults');
searchInput.addEventListener('input', async () => {
  const q = searchInput.value.trim().toLowerCase();
  if (q.length < 2) { searchResults.classList.remove('show'); return; }
  const nodes = await idbAll('nodes');
  const revisions = await idbAll('revisions');
  const matches = [];
  nodes.forEach(n => { if (n.name.toLowerCase().includes(q)) matches.push({ kind: n.level, id: n.id, label: n.name }); });
  revisions.forEach(r => { if (r.topicName.toLowerCase().includes(q)) matches.push({ kind: 'revision', id: r.topicId, label: `Revision ${r.revisionNumber}: ${r.topicName}` }); });
  if (matches.length === 0) { searchResults.innerHTML = `<div class="sr-item">No matches found.</div>`; searchResults.classList.add('show'); return; }
  searchResults.innerHTML = matches.slice(0, 20).map(m => `<div class="sr-item" data-kind="${m.kind}" data-id="${m.id}">${m.label}<small>${m.kind}</small></div>`).join('');
  searchResults.classList.add('show');
  searchResults.querySelectorAll('.sr-item[data-id]').forEach(el => {
    el.addEventListener('click', async () => {
      searchResults.classList.remove('show'); searchInput.value = '';
      if (el.dataset.kind === 'revision') { goToPage('revision'); return; }
      goToPage('subjects');
      await renderSubjects();
      setTimeout(() => reopenTrail(document.getElementById('subjectsTree'), el.dataset.id), 100);
    });
  });
});
document.addEventListener('click', (e) => { if (!e.target.closest('.searchbar')) searchResults.classList.remove('show'); });

/* ================================================================
   BOOT
   ================================================================ */
async function boot() {
  await openDB();
  await ensureSettings();
  await seedIfEmpty();
  const s = await ensureSettings();
  document.body.classList.toggle('reduce-motion', !s.animations);
  document.getElementById('soundBtn').style.color = s.sound ? '' : 'var(--text-dim)';
  await renderDashboard();
  setInterval(() => { if (currentPage() === 'dashboard') renderDashboard(); }, 60000);
}
window.completeRevision = completeRevision;
boot();
