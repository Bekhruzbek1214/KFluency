// ─────────────────────────────────────────────
// practice.js — practice mode view
//
// Owns: pState, all practice DOM refs,
//       startTopic, renderSentence, navigation,
//       bindPracticeEvents
// Depends on: store.js, streak.js, speech.js, router.js
// ─────────────────────────────────────────────

// ── DOM refs ─────────────────────────────────
const btnBack       = document.getElementById('btn-back');
const pracEmoji     = document.getElementById('prac-emoji');
const pracTitle     = document.getElementById('prac-title');
const pracProgress  = document.getElementById('prac-progress');
const pbar          = document.getElementById('pbar');
const panelSentence = document.getElementById('panel-sentence');
const panelComplete = document.getElementById('panel-complete');
const elKorean      = document.getElementById('el-korean');
const elRoman       = document.getElementById('el-roman');
const elEnglish     = document.getElementById('el-english');
const btnTrans      = document.getElementById('btn-trans');
const btnPlay       = document.getElementById('btn-play');
const btnSlow       = document.getElementById('btn-slow');
const btnRepeat     = document.getElementById('btn-repeat');
const btnPrev       = document.getElementById('btn-prev');
const btnNext       = document.getElementById('btn-next');
const noVoice       = document.getElementById('no-voice-warn');
const completeSub   = document.getElementById('complete-sub');

// ── Practice state ────────────────────────────
const pState = {
  topic:     null,
  idx:       0,
  showTrans: false,
  repeating: false,
  speaking:  false,
};

// ── Panel switcher ────────────────────────────
function showPracticePanel(name) {
  panelSentence.classList.toggle('hidden', name !== 'sentence');
  panelComplete.classList.toggle('hidden', name !== 'complete');
}

// ── Core logic ────────────────────────────────
function startTopic(topicId) {
  pState.topic     = TOPICS.find(t => t.id === topicId);
  pState.idx       = 0;
  pState.showTrans = false;
  pState.repeating = false;

  // Resume from saved progress if partially done
  const saved = DATA.topics[topicId];
  if (saved && saved.maxIdx > 0 && !saved.done) {
    pState.idx = Math.min(saved.maxIdx, pState.topic.sentences.length - 1);
  }

  pracEmoji.textContent = pState.topic.emoji;
  pracTitle.textContent  = pState.topic.title;
  btnRepeat.classList.remove('active');
  btnRepeat.textContent = '↺ Repeat';

  showPracticePanel('sentence');
  showView('practice');
  renderSentence(false);
  checkVoice();
  window.scrollTo(0, 0);

  DATA.totalSessions++;
  if (!DATA.topics[topicId]) {
    DATA.topics[topicId] = { maxIdx: 0, done: false, sessions: 0 };
  }
  DATA.topics[topicId].sessions++;
  touchStreak();
  saveData(DATA);
}

function renderSentence(animate = false) {
  const { topic, idx, showTrans } = pState;
  const s     = topic.sentences[idx];
  const total = topic.sentences.length;

  elKorean.textContent  = s.korean;
  elRoman.textContent   = s.roman;
  elEnglish.textContent = s.english;

  elEnglish.classList.toggle('hidden', !showTrans);
  btnTrans.textContent = showTrans ? 'Hide English' : 'Show English';

  pracProgress.textContent = `${idx + 1} / ${total}`;
  pbar.style.width         = `${((idx + 1) / total) * 100}%`;
  btnPrev.disabled         = idx === 0;
  btnNext.textContent      = idx === total - 1 ? '✓ Done' : 'Next →';

  if (animate) {
    const card = document.querySelector('.sentence-card');
    card.classList.remove('slide-in');
    void card.offsetWidth; // force reflow
    card.classList.add('slide-in');
  }
}

function saveTopicProgress(done = false) {
  const id = pState.topic.id;
  if (!DATA.topics[id]) DATA.topics[id] = { maxIdx: 0, done: false, sessions: 0 };
  if (pState.idx > DATA.topics[id].maxIdx) DATA.topics[id].maxIdx = pState.idx;
  if (done) DATA.topics[id].done = true;
  DATA.totalSentences++;
  touchStreak();
  saveData(DATA);
  if (typeof awardXP === 'function') awardXP(done ? 33 : 3);
}

function goNext() {
  cancelSpeech();
  stopRepeat();
  saveTopicProgress(false);
  const total = pState.topic.sentences.length;
  if (pState.idx < total - 1) {
    pState.idx++;
    pState.showTrans = false;
    renderSentence(true);
  } else {
    finishTopic();
  }
}

function goPrev() {
  if (pState.idx === 0) return;
  cancelSpeech();
  stopRepeat();
  pState.idx--;
  pState.showTrans = false;
  renderSentence(true);
}

function finishTopic() {
  cancelSpeech();
  stopRepeat();
  saveTopicProgress(true);
  pbar.style.width      = '100%';
  completeSub.textContent =
    `Great work on "${pState.topic.title}"! Keep shadowing to build real fluency.`;
  showPracticePanel('complete');
}

function toggleTrans() {
  pState.showTrans = !pState.showTrans;
  renderSentence();
}

// ── Event binding ─────────────────────────────
function bindPracticeEvents() {
  btnBack.addEventListener('click', goBackFromPractice);
  btnTrans.addEventListener('click', toggleTrans);
  btnPlay.addEventListener('click',  () => speak(1));
  btnSlow.addEventListener('click',  () => speak(0.6));
  btnRepeat.addEventListener('click', toggleRepeat);
  btnPrev.addEventListener('click',  goPrev);
  btnNext.addEventListener('click',  goNext);

  document.getElementById('btn-restart').addEventListener('click', () => {
    pState.idx       = 0;
    pState.showTrans = false;
    showPracticePanel('sentence');
    renderSentence(true);
  });

  document.getElementById('btn-home-from-complete').addEventListener('click', () => {
    if (fromView === 'topic' && currentTopicId) {
      cancelSpeech();
      stopRepeat();
      showView('topic');
      window.scrollTo(0, 0);
    } else {
      goHome();
    }
  });

  // Keyboard shortcuts — active only when practice view is visible
  document.addEventListener('keydown', e => {
    if (!viewPractice.classList.contains('active')) return;
    if (panelSentence.classList.contains('hidden'))  return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown':  goNext();             break;
      case 'ArrowLeft':  case 'ArrowUp':    goPrev();             break;
      case ' ':    e.preventDefault();      speak(1);             break;
      case 'Escape':                        goBackFromPractice(); break;
      case 't': case 'T':                   toggleTrans();        break;
    }
  });
}
