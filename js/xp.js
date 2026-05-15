// ─────────────────────────────────────────────
// xp.js — XP awards and level progression
//
// Owns: awardXP, getXPState, renderXPBar,
//       renderXPCard, showXPToast, showLevelUp, initXP
// Depends on: store.js (DATA, loadData, saveData)
// ─────────────────────────────────────────────

const LEVEL_NAMES = [
  '', 'Beginner', 'Elementary', 'Pre-Intermediate', 'Intermediate',
  'Upper-Intermediate', 'Advanced', 'Proficient', 'Expert', 'Master', '한국어 고수',
];
const MAX_LEVEL = 10;

// XP needed to REACH level n (cumulative total)
function _xpForLevel(n) { return n <= 1 ? 0 : 50 * n * (n - 1); }

function getLevelFromXP(xp) {
  let lv = 1;
  while (lv < MAX_LEVEL && _xpForLevel(lv + 1) <= xp) lv++;
  return lv;
}

function getXPState() {
  const xp    = DATA.xp || 0;
  const level = getLevelFromXP(xp);
  const name  = LEVEL_NAMES[level] || `Level ${level}`;
  const lvXP  = _xpForLevel(level);
  const nxXP  = _xpForLevel(level + 1);
  const inLv  = xp - lvXP;
  const need  = nxXP - lvXP;
  const pct   = level >= MAX_LEVEL ? 100 : Math.min(100, Math.round((inLv / need) * 100));
  return { xp, level, name, inLv, need, pct };
}

// ── XP award ─────────────────────────────────
function awardXP(amount) {
  if (!amount || amount <= 0) return;
  DATA = loadData();
  const oldLv = getLevelFromXP(DATA.xp || 0);
  DATA.xp = (DATA.xp || 0) + amount;
  saveData(DATA);
  const newLv = getLevelFromXP(DATA.xp);
  _queueToast(amount);
  renderXPBar();
  renderXPCard();
  if (typeof updateDailyXP === 'function') updateDailyXP(amount);
  if (newLv > oldLv) setTimeout(() => showLevelUp(newLv), 900);
}

// ── Toast ─────────────────────────────────────
let _toastPending  = 0;
let _toastActive   = false;
let _toastTimer    = null;

function _queueToast(amount) {
  _toastPending += amount;
  if (!_toastActive) _fireToast();
}

function _fireToast() {
  const el = document.getElementById('xp-toast');
  if (!el || _toastPending === 0) { _toastActive = false; return; }
  _toastActive = true;
  el.textContent = `+${_toastPending} XP`;
  _toastPending  = 0;
  el.classList.remove('toast-out');
  el.classList.add('toast-in');
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    el.classList.remove('toast-in');
    el.classList.add('toast-out');
    setTimeout(() => {
      _toastActive = false;
      if (_toastPending > 0) _fireToast();
    }, 280);
  }, 1500);
}

// ── Level-up banner ───────────────────────────
let _lvBannerTimer = null;
function showLevelUp(level) {
  const banner = document.getElementById('levelup-banner');
  if (!banner) return;
  document.getElementById('lu-level').textContent = `Level ${level}`;
  document.getElementById('lu-name').textContent  = LEVEL_NAMES[level] || '';
  banner.classList.add('show');
  if (_lvBannerTimer) clearTimeout(_lvBannerTimer);
  _lvBannerTimer = setTimeout(() => banner.classList.remove('show'), 3800);
  banner.onclick = () => banner.classList.remove('show');
}

// ── Render helpers ────────────────────────────
function renderXPBar() {
  const s = getXPState();
  const fill = document.getElementById('nav-xp-fill');
  const lv   = document.getElementById('nav-level-num');
  if (fill) fill.style.width     = s.pct + '%';
  if (lv)   lv.textContent       = s.level;
}

function renderXPCard() {
  const card = document.getElementById('xp-progress-section');
  if (!card) return;
  const s = getXPState();
  document.getElementById('xpc-level-num').textContent  = s.level;
  document.getElementById('xpc-level-name').textContent = s.name;
  document.getElementById('xpc-xp-text').textContent    =
    s.level >= MAX_LEVEL
      ? `${s.xp} XP · Max Level reached!`
      : `${s.inLv} / ${s.need} XP to Level ${s.level + 1}`;
  document.getElementById('xpc-bar-fill').style.width   = s.pct + '%';
}

// ── Init ──────────────────────────────────────
function initXP() {
  renderXPBar();
  renderXPCard();
}
