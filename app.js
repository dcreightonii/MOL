/**
 * app.js — The Maintenance of Life
 * Features: auth guard, daily tasks, weekly tasks, calendar with crossed-off days,
 *           recurring reset, notes panel, photo/video attachments per task.
 */

// ── AUTH GUARD ───────────────────────────────────────────────────────────────
const currentUser = sessionStorage.getItem('mol_user');
if (!currentUser) { window.location.href = 'login.html'; }

document.getElementById('userLabel').textContent = currentUser;

document.getElementById('logoutBtn').addEventListener('click', () => {
  sessionStorage.removeItem('mol_user');
  window.location.href = 'login.html';
});

document.getElementById('userBtn').addEventListener('click', () => {
  const dd = document.getElementById('userDropdown');
  dd.style.display = dd.style.display === 'none' ? '' : 'none';
});

document.addEventListener('click', e => {
  if (!e.target.closest('.user-menu')) {
    document.getElementById('userDropdown').style.display = 'none';
  }
});

// ── STORAGE HELPERS ──────────────────────────────────────────────────────────
function uKey(key) { return `mol_${currentUser}_${key}`; }

function load(key, def = null) {
  const raw = localStorage.getItem(uKey(key));
  return raw ? JSON.parse(raw) : def;
}

function save(key, value) {
  localStorage.setItem(uKey(key), JSON.stringify(value));
}

// ── STATE ────────────────────────────────────────────────────────────────────
let state = {
  daily:            load('daily', []),
  weekly:           load('weekly', []),
  recurringDaily:   load('recurringDaily', []),
  recurringWeekly:  load('recurringWeekly', []),
  calHistory:       load('calHistory', {}),   // { "YYYY-MM-DD": { tasks:[{text,done}] } }
  lastDailyDate:    load('lastDailyDate', null),
  lastWeeklyDate:   load('lastWeeklyDate', null),
};

function saveAll() {
  save('daily',           state.daily);
  save('weekly',          state.weekly);
  save('recurringDaily',  state.recurringDaily);
  save('recurringWeekly', state.recurringWeekly);
  save('calHistory',      state.calHistory);
  save('lastDailyDate',   state.lastDailyDate);
  save('lastWeeklyDate',  state.lastWeeklyDate);
}

// ── DATE HELPERS ─────────────────────────────────────────────────────────────
function todayStr()  { return new Date().toISOString().slice(0,10); }
function weekStr()   {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day;
  const mon = new Date(d.setDate(diff));
  return mon.toISOString().slice(0,10);
}

function friendlyDate(dateStr) {
  const [y,m,d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return `${days[dt.getDay()]}, ${months[m-1]} ${d}, ${y}`;
}

// ── DAILY RESET ───────────────────────────────────────────────────────────────
function checkDailyReset() {
  const today = todayStr();
  if (state.lastDailyDate !== today) {
    // Save yesterday's snapshot to calendar history before reset
    if (state.lastDailyDate && state.daily.length > 0) {
      state.calHistory[state.lastDailyDate] = {
        tasks: state.daily.map(t => ({ text: t.text, done: t.done }))
      };
    }
    // Carry over unfinished one-time tasks; rebuild recurring
    const carry = state.daily.filter(t => !t.recurring && !t.done);
    const fresh = state.recurringDaily.map(r => makeTask(r.text, true, r.defaultNotes));
    state.daily = [...fresh, ...carry];
    state.lastDailyDate = today;
    saveAll();
  }
}

// Also snapshot today on page load so calendar always has today
function snapshotToday() {
  const today = todayStr();
  if (state.daily.length > 0) {
    state.calHistory[today] = {
      tasks: state.daily.map(t => ({ text: t.text, done: t.done }))
    };
    save('calHistory', state.calHistory);
  }
}

// ── WEEKLY RESET ──────────────────────────────────────────────────────────────
function checkWeeklyReset() {
  const week = weekStr();
  if (state.lastWeeklyDate !== week) {
    const carry = state.weekly.filter(t => !t.recurring && !t.done);
    const fresh = state.recurringWeekly.map(r => makeTask(r.text, true, r.defaultNotes));
    state.weekly = [...fresh, ...carry];
    state.lastWeeklyDate = week;
    saveAll();
  }
}

function getWeekRange() {
  const d = new Date();
  const day = d.getDay();
  const sun = new Date(d); sun.setDate(d.getDate() - day);
  const sat = new Date(d); sat.setDate(d.getDate() + (6 - day));
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[sun.getMonth()]} ${sun.getDate()} – ${months[sat.getMonth()]} ${sat.getDate()}`;
}

// ── TASK FACTORY ──────────────────────────────────────────────────────────────
function makeTask(text, recurring = false, notes = '') {
  return { id: uid(), text, done: false, recurring, notes, notesOpen: false, media: [] };
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── DATE LABEL ────────────────────────────────────────────────────────────────
function updateDateLabel() {
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now = new Date();
  document.getElementById('dateLabel').textContent =
    `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
}

// ── NAV TABS ──────────────────────────────────────────────────────────────────
let activeTab = 'daily';
document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    document.getElementById(`tab-${activeTab}`).classList.add('active');
    if (activeTab === 'calendar') renderCalendar();
  });
});

// ── BIND EVENTS ───────────────────────────────────────────────────────────────
function bindEvents() {
  // Daily
  document.getElementById('dailyAddBtn').addEventListener('click', () => addTask('daily'));
  document.getElementById('dailyInput').addEventListener('keydown', e => { if(e.key==='Enter') addTask('daily'); });
  document.getElementById('clearDailyDone').addEventListener('click', () => clearDone('daily'));

  // Weekly
  document.getElementById('weeklyAddBtn').addEventListener('click', () => addTask('weekly'));
  document.getElementById('weeklyInput').addEventListener('keydown', e => { if(e.key==='Enter') addTask('weekly'); });
  document.getElementById('clearWeeklyDone').addEventListener('click', () => clearDone('weekly'));
  document.getElementById('weekRange').textContent = getWeekRange();

  // Manage modal
  document.getElementById('manageBtn').addEventListener('click', openModal);
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalDone').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  // Calendar
  document.getElementById('calPrev').addEventListener('click', () => { calOffset--; renderCalendar(); });
  document.getElementById('calNext').addEventListener('click', () => { calOffset++; renderCalendar(); });
  document.getElementById('calDetailClose').addEventListener('click', () => {
    document.getElementById('calDetail').style.display = 'none';
  });

  // Media modal
  document.getElementById('mediaClose').addEventListener('click', () => {
    document.getElementById('mediaOverlay').style.display = 'none';
  });
  document.getElementById('mediaOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('mediaOverlay')) document.getElementById('mediaOverlay').style.display = 'none';
  });
  document.getElementById('mediaBack').addEventListener('click', () => {
    document.getElementById('mediaFull').style.display = 'none';
    document.getElementById('mediaGrid').style.display = '';
    document.getElementById('mediaBack').style.display = 'none';
  });
}

// ── ADD TASK ──────────────────────────────────────────────────────────────────
function addTask(type) {
  const inputId  = type === 'daily' ? 'dailyInput' : 'weeklyInput';
  const recId    = type === 'daily' ? 'dailyRecurring' : 'weeklyRecurring';
  const input    = document.getElementById(inputId);
  const isRec    = document.getElementById(recId).checked;
  const text     = input.value.trim();
  if (!text) return;

  const task = makeTask(text, isRec);
  state[type].unshift(task);

  if (isRec) {
    const lib = type === 'daily' ? 'recurringDaily' : 'recurringWeekly';
    state[lib].push({ id: uid(), text, defaultNotes: '' });
  }

  saveAll();
  renderTasks(type);
  renderModal();
  input.value = '';
  document.getElementById(recId).checked = false;
  input.focus();
}

// ── TOGGLE DONE ───────────────────────────────────────────────────────────────
function toggleTask(type, id) {
  const task = state[type].find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  snapshotToday();
  saveAll();
  renderTasks(type);
  updateProgress();
}

// ── DELETE TASK ───────────────────────────────────────────────────────────────
function deleteTask(type, id) {
  state[type] = state[type].filter(t => t.id !== id);
  saveAll();
  renderTasks(type);
  updateProgress();
}

function clearDone(type) {
  state[type] = state[type].filter(t => !t.done);
  saveAll();
  renderTasks(type);
  updateProgress();
}

// ── NOTES ─────────────────────────────────────────────────────────────────────
function toggleNotes(type, id) {
  const task = state[type].find(t => t.id === id);
  if (!task) return;
  task.notesOpen = !task.notesOpen;
  saveAll();
  renderTasks(type);
}

function saveNotes(type, id) {
  const task = state[type].find(t => t.id === id);
  if (!task) return;
  const ta = document.getElementById(`notes-${id}`);
  if (!ta) return;
  task.notes = ta.value;
  if (task.recurring) {
    const lib = type === 'daily' ? 'recurringDaily' : 'recurringWeekly';
    const rec = state[lib].find(r => r.text === task.text);
    if (rec) rec.defaultNotes = task.notes;
  }
  saveAll();
  const btn = ta.closest('.notes-panel').querySelector('.notes-save-btn');
  if (btn) { btn.textContent = 'Saved ✓'; setTimeout(() => btn.textContent = 'Save notes', 1200); }
}

// ── MEDIA ─────────────────────────────────────────────────────────────────────
function handleMediaUpload(type, id, files) {
  const task = state[type].find(t => t.id === id);
  if (!task) return;
  if (!task.media) task.media = [];

  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      task.media.push({ id: uid(), dataUrl: e.target.result, mimeType: file.type, name: file.name });
      saveAll();
      renderTasks(type);
    };
    reader.readAsDataURL(file);
  });
}

function openMediaViewer(type, taskId) {
  const task = state[type].find(t => t.id === taskId);
  if (!task) return;

  document.getElementById('mediaModalTitle').textContent = task.text;
  document.getElementById('mediaFull').style.display = 'none';
  document.getElementById('mediaGrid').style.display = '';
  document.getElementById('mediaBack').style.display = 'none';

  const grid = document.getElementById('mediaGrid');
  grid.innerHTML = '';

  if (!task.media || task.media.length === 0) {
    grid.innerHTML = '<p style="color:var(--ink3);font-size:13px;padding:16px 0;">No media attached yet.</p>';
  } else {
    task.media.forEach(m => {
      const div = document.createElement('div');
      div.className = 'media-grid-item';
      if (m.mimeType.startsWith('image/')) {
        div.innerHTML = `<img src="${m.dataUrl}" alt="${esc(m.name)}"/>`;
      } else {
        div.className += ' media-grid-video';
        div.innerHTML = `🎬`;
      }
      div.addEventListener('click', () => openMediaFull(m));
      grid.appendChild(div);
    });
  }

  document.getElementById('mediaOverlay').style.display = 'flex';
}

function openMediaFull(m) {
  document.getElementById('mediaGrid').style.display = 'none';
  document.getElementById('mediaFull').style.display = '';
  document.getElementById('mediaBack').style.display = 'inline-flex';

  const img = document.getElementById('mediaFullImg');
  const vid = document.getElementById('mediaFullVid');

  if (m.mimeType.startsWith('image/')) {
    img.src = m.dataUrl;
    img.style.display = '';
    vid.style.display = 'none';
  } else {
    vid.src = m.dataUrl;
    vid.style.display = '';
    img.style.display = 'none';
  }
}

// ── RENDER TASKS ──────────────────────────────────────────────────────────────
function renderTasks(type) {
  const pending = state[type].filter(t => !t.done);
  const done    = state[type].filter(t => t.done);

  const listId     = type === 'daily' ? 'dailyList'     : 'weeklyList';
  const doneListId = type === 'daily' ? 'dailyDoneList' : 'weeklyDoneList';
  const doneSec    = type === 'daily' ? 'dailyDoneSection' : 'weeklyDoneSection';
  const bannerEl   = type === 'daily' ? 'dailyAllDone'  : 'weeklyAllDone';

  const tl = document.getElementById(listId);
  const dl = document.getElementById(doneListId);
  tl.innerHTML = '';
  dl.innerHTML = '';

  if (pending.length === 0 && done.length === 0) {
    tl.innerHTML = `<li class="empty-state"><div class="empty-icon">◈</div><p>Your ${type} list is empty.</p></li>`;
  } else {
    pending.forEach((t, i) => tl.appendChild(buildTaskEl(type, t, i)));
  }

  document.getElementById(doneSec).style.display = done.length > 0 ? '' : 'none';
  done.forEach((t, i) => dl.appendChild(buildTaskEl(type, t, i)));

  const total = state[type].length;
  const doneN = done.length;
  document.getElementById(bannerEl).style.display = (total > 0 && doneN === total) ? '' : 'none';

  updateProgress();
}

function buildTaskEl(type, task, idx) {
  const li = document.createElement('li');
  li.className = 'task-item' + (task.done ? ' done' : '');
  li.style.animationDelay = (idx * 25) + 'ms';

  const badges = [];
  if (task.recurring) badges.push(`<span class="badge badge-recurring">↻ ${type === 'daily' ? 'daily' : 'weekly'}</span>`);
  const mediaCount = (task.media || []).length;
  if (mediaCount > 0) badges.push(`<span class="badge badge-media">📎 ${mediaCount}</span>`);
  const badgeHTML = badges.length ? `<div class="task-badges">${badges.join('')}</div>` : '';

  const notesActive = task.notesOpen ? ' active' : '';
  const hasNotes    = task.notes && task.notes.trim().length > 0;

  li.innerHTML = `
    <div class="task-main">
      <div class="checkbox"><span class="checkmark">✓</span></div>
      <div class="task-content">
        <div class="task-text">${esc(task.text)}</div>
        ${badgeHTML}
      </div>
      <div class="task-actions">
        <button class="action-btn notes-btn${notesActive}" title="Notes" data-id="${task.id}">
          ${hasNotes ? '📝' : '🗒'}
        </button>
        <button class="action-btn media-btn" title="Photos / Videos" data-id="${task.id}">📷</button>
        <button class="action-btn danger del-btn" title="Delete" data-id="${task.id}">✕</button>
      </div>
    </div>
    <div class="notes-panel${task.notesOpen ? ' open' : ''}" id="notesPanel-${task.id}">
      <div class="notes-label">Notes</div>
      <textarea class="notes-textarea" id="notes-${task.id}" placeholder="Add details, sub-tasks, or anything useful…" rows="3">${esc(task.notes || '')}</textarea>
      <div class="media-panel">
        <div class="notes-label" style="margin-bottom:6px;">Photos & Videos</div>
        <div class="media-upload-row">
          <label class="media-upload-btn" for="mediaInput-${task.id}">+ Add Photo / Video</label>
          <input class="media-upload-input" type="file" id="mediaInput-${task.id}" accept="image/*,video/*" multiple/>
        </div>
        <div class="media-thumbs" id="thumbs-${task.id}"></div>
      </div>
      <div class="notes-save-row">
        <button class="notes-save-btn" data-type="${type}" data-id="${task.id}">Save notes</button>
      </div>
    </div>
  `;

  // Populate thumbs
  const thumbsEl = li.querySelector(`#thumbs-${task.id}`);
  (task.media || []).forEach(m => {
    if (m.mimeType.startsWith('image/')) {
      const img = document.createElement('img');
      img.src = m.dataUrl;
      img.className = 'media-thumb';
      img.title = m.name;
      img.addEventListener('click', e => { e.stopPropagation(); openMediaViewer(type, task.id); });
      thumbsEl.appendChild(img);
    } else {
      const div = document.createElement('div');
      div.className = 'media-thumb-vid';
      div.title = m.name;
      div.innerHTML = '🎬';
      div.addEventListener('click', e => { e.stopPropagation(); openMediaViewer(type, task.id); });
      thumbsEl.appendChild(div);
    }
  });

  // Events
  li.querySelector('.task-main').addEventListener('click', e => {
    if (e.target.closest('.task-actions')) return;
    toggleTask(type, task.id);
  });

  li.querySelector('.notes-btn').addEventListener('click', e => {
    e.stopPropagation();
    toggleNotes(type, task.id);
  });

  li.querySelector('.media-btn').addEventListener('click', e => {
    e.stopPropagation();
    openMediaViewer(type, task.id);
  });

  li.querySelector('.del-btn').addEventListener('click', e => {
    e.stopPropagation();
    deleteTask(type, task.id);
  });

  li.querySelector('.notes-save-btn').addEventListener('click', e => {
    e.stopPropagation();
    saveNotes(type, task.id);
  });

  const fileInput = li.querySelector(`#mediaInput-${task.id}`);
  fileInput.addEventListener('change', e => {
    e.stopPropagation();
    handleMediaUpload(type, task.id, e.target.files);
  });

  return li;
}

// ── PROGRESS RING ─────────────────────────────────────────────────────────────
function updateProgress() {
  // Ring tracks daily tasks only
  const tasks  = state.daily;
  const total  = tasks.length;
  const doneN  = tasks.filter(t => t.done).length;
  document.getElementById('doneCount').textContent  = doneN;
  document.getElementById('totalCount').textContent = `/ ${total}`;
  const pct    = total > 0 ? doneN / total : 0;
  document.getElementById('progressFill').style.width = (pct * 100) + '%';
  const offset = 163.4 * (1 - pct);
  document.getElementById('ringFill').style.strokeDashoffset = offset;
}

// ── MANAGE RECURRING MODAL ───────────────────────────────────────────────────
function openModal() {
  document.getElementById('modalOverlay').style.display = 'flex';
  renderModal();
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
}

function renderModal() {
  renderRecurringList('daily',  'modalDailyList');
  renderRecurringList('weekly', 'modalWeeklyList');
}

function renderRecurringList(type, elId) {
  const lib  = type === 'daily' ? 'recurringDaily' : 'recurringWeekly';
  const list = document.getElementById(elId);
  list.innerHTML = '';

  if (state[lib].length === 0) {
    list.innerHTML = `<li class="empty-modal">No ${type} recurring tasks yet.</li>`;
    return;
  }

  state[lib].forEach(rec => {
    const li = document.createElement('li');
    li.className = 'modal-item';
    li.innerHTML = `<span class="modal-item-text">${esc(rec.text)}</span>
      <button class="modal-item-del" data-id="${rec.id}" data-type="${type}">✕</button>`;
    li.querySelector('.modal-item-del').addEventListener('click', () => deleteRecurring(type, rec.id));
    list.appendChild(li);
  });
}

function deleteRecurring(type, id) {
  const lib = type === 'daily' ? 'recurringDaily' : 'recurringWeekly';
  const rec = state[lib].find(r => r.id === id);
  state[lib] = state[lib].filter(r => r.id !== id);
  if (rec) state[type] = state[type].filter(t => !(t.recurring && t.text === rec.text));
  saveAll();
  renderTasks(type);
  renderModal();
}

// ── CALENDAR ─────────────────────────────────────────────────────────────────
let calOffset = 0;

function renderCalendar() {
  const now    = new Date();
  const year   = now.getFullYear();
  const month  = now.getMonth() + calOffset;

  const target = new Date(year, month, 1);
  const y      = target.getFullYear();
  const m      = target.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstDay    = new Date(y, m, 1).getDay();
  const todayISO    = todayStr();

  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
  document.getElementById('calMonthLabel').textContent = `${months[m]} ${y}`;

  const grid = document.getElementById('calGrid');
  grid.innerHTML = '';

  // empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-day empty';
    grid.appendChild(blank);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const isoDate = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const history = state.calHistory[isoDate];
    const isToday = isoDate === todayISO;

    let status = '';
    if (history && history.tasks.length > 0) {
      const total = history.tasks.length;
      const done  = history.tasks.filter(t => t.done).length;
      if (done === total) status = 'complete';
      else if (done > 0)  status = 'partial';
    }
    // Special case: today uses live state
    if (isToday && state.daily.length > 0) {
      const total = state.daily.length;
      const done  = state.daily.filter(t => t.done).length;
      if (done === total) status = 'complete';
      else if (done > 0)  status = 'partial';
      else status = '';
    }

    const cell = document.createElement('div');
    cell.className = `cal-day${isToday ? ' today' : ''}${status ? ' ' + status : ''}`;

    cell.innerHTML = `<span class="cal-day-num">${d}</span>
      ${status ? '<div class="cal-day-dot"></div>' : ''}`;

    cell.addEventListener('click', () => showCalDetail(isoDate, isToday));
    grid.appendChild(cell);
  }
}

function showCalDetail(isoDate, isToday) {
  const detail   = document.getElementById('calDetail');
  const dateEl   = document.getElementById('calDetailDate');
  const listEl   = document.getElementById('calDetailList');

  dateEl.textContent = friendlyDate(isoDate);
  listEl.innerHTML   = '';

  const tasks = isToday
    ? state.daily.map(t => ({ text: t.text, done: t.done }))
    : (state.calHistory[isoDate]?.tasks || []);

  if (tasks.length === 0) {
    listEl.innerHTML = '<li class="cal-detail-item"><span style="color:var(--ink3);font-style:italic;">No tasks recorded for this day.</span></li>';
  } else {
    tasks.forEach(t => {
      const li = document.createElement('li');
      li.className = `cal-detail-item ${t.done ? 'done-item' : 'pending-item'}`;
      li.innerHTML = `<div class="dot"></div> ${esc(t.text)}`;
      listEl.appendChild(li);
    });
  }

  detail.style.display = '';
  detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── INIT ─────────────────────────────────────────────────────────────────────
function init() {
  checkDailyReset();
  checkWeeklyReset();
  updateDateLabel();
  bindEvents();
  renderTasks('daily');
  renderTasks('weekly');
  snapshotToday();
}

document.addEventListener('DOMContentLoaded', init);
