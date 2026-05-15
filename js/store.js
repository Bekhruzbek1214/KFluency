// ─────────────────────────────────────────────
// store.js — localStorage persistence layer
//
// Owns: LS_KEY, DATA singleton, load/save helpers
// Used by: streak.js, practice.js, home.js, topic.js
// ─────────────────────────────────────────────

const LS_KEY_PREFIX = 'kfluency_v1';

function _dataKey() {
  try {
    const s = localStorage.getItem('kf_session');
    if (s) return `${LS_KEY_PREFIX}_${JSON.parse(s).username}`;
  } catch (e) {}
  return LS_KEY_PREFIX;
}

function defaultData() {
  return {
    streak:         { count: 0, lastDate: null, activeDates: [] },
    topics:         {},
    totalSentences: 0,
    totalSessions:  0,
    xp:             0,
    quizzes:        {},
    dailyGoal:      50,
    dailyXP:        { date: null, xp: 0 },
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(_dataKey());
    return raw ? JSON.parse(raw) : defaultData();
  } catch (_) {
    return defaultData();
  }
}

function saveData(d) {
  localStorage.setItem(_dataKey(), JSON.stringify(d));
}

// Global mutable data object — reassigned on every refreshHome()
let DATA = loadData();
