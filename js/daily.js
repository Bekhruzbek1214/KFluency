// ─────────────────────────────────────────────
// daily.js — daily XP goal tracking + progress ring
//
// Owns: updateDailyXP, renderDailyGoal, initDailyGoal
// Depends on: store.js (DATA, loadData, saveData)
//             streak.js (todayStr)
// ─────────────────────────────────────────────

// r=44 → circumference = 2π×44 ≈ 276.46
const _RING_CIRC = 276.46;
const _GOAL_OPTIONS = [20, 50, 100, 200];

// ── Daily XP counter ──────────────────────────
// Called by awardXP in xp.js after every XP award
function updateDailyXP(amount) {
  DATA = loadData();
  const today = todayStr();

  if (!DATA.dailyXP || DATA.dailyXP.date !== today) {
    DATA.dailyXP = { date: today, xp: 0 };
  }

  const goal      = DATA.dailyGoal || 50;
  const wasUnder  = DATA.dailyXP.xp < goal;
  DATA.dailyXP.xp += amount;
  saveData(DATA);

  renderDailyGoal();

  // Celebrate the first time the goal is crossed today
  if (wasUnder && DATA.dailyXP.xp >= goal) {
    _celebrateGoal();
  }
}

function _celebrateGoal() {
  const banner = document.getElementById('dg-goal-reached');
  if (!banner) return;
  banner.classList.add('show');
  setTimeout(() => banner.classList.remove('show'), 3200);
}

// ── Render ────────────────────────────────────
function renderDailyGoal() {
  DATA = loadData();
  const today    = todayStr();
  const goal     = DATA.dailyGoal || 50;
  const todayXP  = (DATA.dailyXP && DATA.dailyXP.date === today) ? DATA.dailyXP.xp : 0;
  const pct      = Math.min(100, Math.round((todayXP / goal) * 100));
  const done     = todayXP >= goal;

  // Ring fill
  const ringFill = document.getElementById('daily-ring-fill');
  if (ringFill) {
    ringFill.style.strokeDashoffset = (_RING_CIRC * (1 - pct / 100)).toFixed(2);
    ringFill.classList.toggle('done', done);
  }

  // Centre number
  const xpNum = document.getElementById('daily-ring-xp');
  if (xpNum) xpNum.textContent = todayXP;

  // Text row
  const progEl = document.getElementById('dg-progress-text');
  if (progEl) progEl.textContent = `${todayXP} / ${goal} XP`;

  const statusEl = document.getElementById('dg-status');
  if (statusEl) {
    if (done) {
      statusEl.textContent = '🎉 Goal reached!';
      statusEl.className   = 'dg-status done';
    } else {
      const left = goal - todayXP;
      statusEl.textContent = `${left} XP to go today`;
      statusEl.className   = 'dg-status';
    }
  }

  // Highlight active pill
  document.querySelectorAll('.goal-pill').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.goal) === goal);
  });
}

// ── Goal selection ────────────────────────────
function _setGoal(xp) {
  DATA = loadData();
  DATA.dailyGoal = xp;
  saveData(DATA);
  renderDailyGoal();
}

// ── Init ──────────────────────────────────────
function initDailyGoal() {
  document.querySelectorAll('.goal-pill').forEach(btn => {
    btn.addEventListener('click', () => _setGoal(parseInt(btn.dataset.goal)));
  });

  renderDailyGoal();
}
