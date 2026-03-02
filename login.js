/**
 * login.js — handles sign in / create account
 * Users are stored per-username in localStorage with hashed passwords (SHA-256).
 */

// Simple SHA-256 via SubtleCrypto
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function getUsers() {
  return JSON.parse(localStorage.getItem('mol_users') || '{}');
}

function saveUsers(users) {
  localStorage.setItem('mol_users', JSON.stringify(users));
}

// ── TAB SWITCHER ────────────────────────────────────────────────────────────

document.getElementById('signinTab').addEventListener('click', () => {
  document.getElementById('signinTab').classList.add('active');
  document.getElementById('signupTab').classList.remove('active');
  document.getElementById('signinForm').style.display = '';
  document.getElementById('signupForm').style.display = 'none';
  document.getElementById('siError').textContent = '';
});

document.getElementById('signupTab').addEventListener('click', () => {
  document.getElementById('signupTab').classList.add('active');
  document.getElementById('signinTab').classList.remove('active');
  document.getElementById('signupForm').style.display = '';
  document.getElementById('signinForm').style.display = 'none';
  document.getElementById('suError').textContent = '';
});

// ── SIGN IN ──────────────────────────────────────────────────────────────────

document.getElementById('siBtn').addEventListener('click', signIn);
document.getElementById('siPassword').addEventListener('keydown', e => { if (e.key === 'Enter') signIn(); });

async function signIn() {
  const username = document.getElementById('siUsername').value.trim().toLowerCase();
  const password = document.getElementById('siPassword').value;
  const errEl    = document.getElementById('siError');
  errEl.textContent = '';

  if (!username || !password) { errEl.textContent = 'Please enter username and password.'; return; }

  const users = getUsers();
  if (!users[username]) { errEl.textContent = 'Account not found. Please create one.'; return; }

  const hash = await sha256(password);
  if (users[username].passwordHash !== hash) { errEl.textContent = 'Incorrect password.'; return; }

  // Store session
  sessionStorage.setItem('mol_user', username);
  window.location.href = 'index.html';
}

// ── CREATE ACCOUNT ───────────────────────────────────────────────────────────

document.getElementById('suBtn').addEventListener('click', createAccount);
document.getElementById('suConfirm').addEventListener('keydown', e => { if (e.key === 'Enter') createAccount(); });

async function createAccount() {
  const username = document.getElementById('suUsername').value.trim().toLowerCase();
  const password = document.getElementById('suPassword').value;
  const confirm  = document.getElementById('suConfirm').value;
  const errEl    = document.getElementById('suError');
  errEl.textContent = '';

  if (!username) { errEl.textContent = 'Please choose a username.'; return; }
  if (username.length < 3) { errEl.textContent = 'Username must be at least 3 characters.'; return; }
  if (!password) { errEl.textContent = 'Please enter a password.'; return; }
  if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }
  if (password !== confirm) { errEl.textContent = 'Passwords do not match.'; return; }

  const users = getUsers();
  if (users[username]) { errEl.textContent = 'Username already taken.'; return; }

  const hash = await sha256(password);
  users[username] = { passwordHash: hash, createdAt: Date.now() };
  saveUsers(users);

  sessionStorage.setItem('mol_user', username);
  window.location.href = 'index.html';
}

// If already logged in, skip login page
if (sessionStorage.getItem('mol_user')) {
  window.location.href = 'index.html';
}
