// ─────────────────────────────────────────────
// auth.js — username / password authentication
//
// Users stored in localStorage under kf_users.
// Active session stored under kf_session.
// Per-user app data is namespaced in store.js.
// Depends on: router.js (showView), home.js (refreshHome)
// ─────────────────────────────────────────────

const _USERS_KEY   = 'kf_users';
const _SESSION_KEY = 'kf_session';

// ── Storage helpers ───────────────────────────
function _getUsers() {
  return JSON.parse(localStorage.getItem(_USERS_KEY) || '{}');
}

function getCurrentUser() {
  try {
    const s = localStorage.getItem(_SESSION_KEY);
    return s ? JSON.parse(s).username : null;
  } catch (e) { return null; }
}

function _hashPwd(pwd) {
  let h = 5381;
  for (let i = 0; i < pwd.length; i++) {
    h = (Math.imul(h, 31) + pwd.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

// ── Auth actions ──────────────────────────────
function authSignUp(username, password) {
  username = username.trim().toLowerCase();
  if (!username || !password)   return { ok: false, error: 'Please fill in all fields.' };
  if (username.length < 3)      return { ok: false, error: 'Username must be at least 3 characters.' };
  if (password.length < 4)      return { ok: false, error: 'Password must be at least 4 characters.' };
  if (/\s/.test(username))      return { ok: false, error: 'Username cannot contain spaces.' };

  const users = _getUsers();
  if (users[username]) return { ok: false, error: 'Username already taken.' };

  users[username] = { hash: _hashPwd(password), createdAt: Date.now() };
  localStorage.setItem(_USERS_KEY, JSON.stringify(users));
  localStorage.setItem(_SESSION_KEY, JSON.stringify({ username }));
  return { ok: true };
}

function authLogIn(username, password) {
  username = username.trim().toLowerCase();
  if (!username || !password) return { ok: false, error: 'Please fill in all fields.' };

  const users = _getUsers();
  const user  = users[username];
  if (!user)                          return { ok: false, error: 'Username not found.' };
  if (user.hash !== _hashPwd(password)) return { ok: false, error: 'Wrong password.' };

  localStorage.setItem(_SESSION_KEY, JSON.stringify({ username }));
  return { ok: true };
}

function authLogOut() {
  localStorage.removeItem(_SESSION_KEY);
  if (window.speechSynthesis) speechSynthesis.cancel();
  document.getElementById('nav-user-chip').classList.add('hidden');
  _renderMode(Object.keys(_getUsers()).length > 0 ? 'login' : 'signup');
  showView('auth');
}

// Ask the browser to offer saving the credential (HTTPS only)
async function _storeCredential(username, password) {
  if (!window.PasswordCredential) return;
  try {
    await navigator.credentials.store(new PasswordCredential({ id: username, password }));
  } catch (e) { /* browser denied or not supported */ }
}

// ── UI helpers ────────────────────────────────
let _authMode = 'signup';

function _renderMode(mode) {
  _authMode = mode;
  const isSignup = mode === 'signup';

  document.getElementById('auth-title').textContent       = isSignup ? 'Create your account'            : 'Welcome back!';
  document.getElementById('auth-sub').textContent         = isSignup ? 'Start your Korean journey'       : 'Log in to continue your streak';
  document.getElementById('auth-submit').textContent      = isSignup ? 'Create Account'                  : 'Log In';
  document.getElementById('auth-toggle-text').textContent = isSignup ? 'Already have an account?'        : 'New here?';
  document.getElementById('auth-toggle-btn').textContent  = isSignup ? 'Log in'                          : 'Sign up';
  document.getElementById('auth-password').autocomplete   = isSignup ? 'new-password'                    : 'current-password';
  document.getElementById('auth-error').classList.add('hidden');
}

function _showApp(username) {
  document.getElementById('nav-username').textContent = username;
  document.getElementById('nav-user-chip').classList.remove('hidden');
  showView('home');
  refreshHome();
}

// ── Init ──────────────────────────────────────
function initAuth() {
  // Always attach logout — user may already be logged in on load
  document.getElementById('btn-logout').addEventListener('click', authLogOut);

  const user = getCurrentUser();
  if (user) { _showApp(user); return; }

  const hasUsers = Object.keys(_getUsers()).length > 0;
  _renderMode(hasUsers ? 'login' : 'signup');
  showView('auth');

  // Form submit
  document.getElementById('auth-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const username = document.getElementById('auth-username').value;
    const password = document.getElementById('auth-password').value;
    const errEl    = document.getElementById('auth-error');

    const result = _authMode === 'signup'
      ? authSignUp(username, password)
      : authLogIn(username, password);

    if (!result.ok) {
      errEl.textContent = result.error;
      errEl.classList.remove('hidden');
      return;
    }

    errEl.classList.add('hidden');
    _storeCredential(username.trim().toLowerCase(), password);
    _showApp(getCurrentUser());
  });

  // Toggle signup ↔ login
  document.getElementById('auth-toggle-btn').addEventListener('click', () => {
    _renderMode(_authMode === 'signup' ? 'login' : 'signup');
  });
}
