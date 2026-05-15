// ─────────────────────────────────────────────
// router.js — 3-view navigation
//
// Owns: view DOM refs, showView, goHome,
//       goBackFromPractice, currentTopicId, fromView
// Depends on: speech.js (cancelSpeech, stopRepeat)
//             home.js   (refreshHome)  — call-time only
// ─────────────────────────────────────────────

const viewAuth     = document.getElementById('view-auth');
const viewHome     = document.getElementById('view-home');
const viewPractice = document.getElementById('view-practice');
const viewTopic    = document.getElementById('view-topic');
const viewReader   = document.getElementById('view-reader');
const viewVocab    = document.getElementById('view-vocab');
const viewQuiz     = document.getElementById('view-quiz');

// Tracks which topic detail page is open and where practice was launched from.
let currentTopicId = null;
let fromView       = 'home'; // 'home' | 'topic'

function showView(name) {
  viewAuth.classList.toggle('active',     name === 'auth');
  viewHome.classList.toggle('active',     name === 'home');
  viewPractice.classList.toggle('active', name === 'practice');
  viewTopic.classList.toggle('active',    name === 'topic');
  viewReader.classList.toggle('active',   name === 'reader');
  viewVocab.classList.toggle('active',    name === 'vocab');
  viewQuiz.classList.toggle('active',     name === 'quiz');
}

function goHome() {
  cancelSpeech();
  stopRepeat();
  currentTopicId = null;
  showView('home');
  refreshHome();
  window.scrollTo(0, 0);
}

// Back button from practice — returns to topic page if launched from there,
// otherwise returns to home.
function goBackFromPractice() {
  cancelSpeech();
  stopRepeat();
  if (fromView === 'topic' && currentTopicId) {
    showView('topic');
    window.scrollTo(0, 0);
  } else {
    goHome();
  }
}
