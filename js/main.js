// ─────────────────────────────────────────────
// main.js — application entry point
//
// Boots the app by calling every module's init
// function in the correct order.
//
// Load order in index.html:
//   data.js → readings.js →
//   store.js → streak.js → theme.js →
//   speech.js → router.js → practice.js →
//   home.js → reading.js → topic.js → main.js
// ─────────────────────────────────────────────

function initScrollAnimations() {
  if (!window.IntersectionObserver) {
    document.querySelectorAll('.fade-in-section').forEach(el => el.classList.add('visible'));
    return;
  }
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.08 });

  document.querySelectorAll('.fade-in-section').forEach(el => obs.observe(el));
}

function init() {
  loadTheme();
  document.getElementById('theme-btn').addEventListener('click', toggleTheme);

  bindPracticeEvents();
  initTopicPage();
  initReader();
  initVocab();
  initXP();
  initQuiz();
  initDailyGoal();
  initSearch();
  initCategoryTabs();
  initScrollAnimations();

  initAuth(); // shows auth screen or home depending on session

  // Pre-load voices so the first TTS call isn't delayed
  if (window.speechSynthesis) {
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => {};
  }
}

init();
