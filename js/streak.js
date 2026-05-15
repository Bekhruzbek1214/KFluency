// ─────────────────────────────────────────────
// streak.js — daily streak business logic
//
// Owns: todayStr, touchStreak, recalcStreak
// Depends on: store.js (DATA, saveData)
// ─────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

// Call after any practice activity to extend or start the streak.
// Does NOT call saveData — the caller is responsible.
function touchStreak() {
  const today = todayStr();
  const s     = DATA.streak;
  if (s.lastDate === today) return; // already recorded today

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().slice(0, 10);

  if (s.lastDate === yStr) {
    s.count++; // extend streak
  } else {
    s.count = 1; // reset streak
  }

  s.lastDate = today;
  if (!s.activeDates.includes(today)) s.activeDates.push(today);
  if (s.activeDates.length > 60) s.activeDates = s.activeDates.slice(-60);
}

// Called on app load — zeroes streak if last practice was >1 day ago.
function recalcStreak() {
  const s     = DATA.streak;
  const today = todayStr();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().slice(0, 10);

  if (s.lastDate && s.lastDate !== today && s.lastDate !== yStr) {
    s.count = 0;
    saveData(DATA);
  }
}
