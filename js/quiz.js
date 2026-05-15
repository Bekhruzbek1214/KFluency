// ─────────────────────────────────────────────
// quiz.js — comprehension quiz for story passages
//
// Owns: openQuiz, initQuiz
// Depends on: router.js (showView), reader.js (readerPassage),
//             store.js (DATA, loadData, saveData), xp.js (awardXP)
// ─────────────────────────────────────────────

let _qPassage  = null;
let _questions = [];
let _qIdx      = 0;
let _qScore    = 0;
let _qAnswered = false;

// ── Question generation ───────────────────────
function _shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function _generateQuestions(passage) {
  const sents  = passage.sentences;
  const total  = Math.min(5, sents.length);
  const chosen = _shuffle([...Array(sents.length).keys()]).slice(0, total);

  return chosen.map((sentIdx, qi) => {
    const correct   = sents[sentIdx];
    const wrongPool = _shuffle(sents.filter((_, i) => i !== sentIdx));
    const wrongs    = wrongPool.slice(0, 3);

    // Alternate: even questions = Korean prompt, odd = English prompt
    const isKoToEn = qi % 2 === 0;

    const correctOpt = isKoToEn ? correct.english : correct.korean;
    const wrongOpts  = wrongs.map(w => isKoToEn ? w.english : w.korean);
    const allOpts    = _shuffle([correctOpt, ...wrongOpts]);

    return {
      type:    isKoToEn ? 'ko_to_en' : 'en_to_ko',
      prompt:  isKoToEn ? correct.korean : correct.english,
      options: allOpts,
      correct: allOpts.indexOf(correctOpt),
    };
  });
}

// ── Open ──────────────────────────────────────
function openQuiz(passageId) {
  const passage = PASSAGES.find(p => p.id === passageId);
  if (!passage) return;

  _qPassage  = passage;
  _questions = _generateQuestions(passage);
  _qIdx      = 0;
  _qScore    = 0;
  _qAnswered = false;

  document.getElementById('quiz-topbar-title').textContent = passage.title;
  _showSubview('question');
  _renderQuestion();
  showView('quiz');
  window.scrollTo(0, 0);
}

function _showSubview(name) {
  document.getElementById('quiz-question-wrap').classList.toggle('hidden', name !== 'question');
  document.getElementById('quiz-result-wrap').classList.toggle('hidden',   name !== 'result');
}

// ── Render question ───────────────────────────
function _renderQuestion() {
  if (_qIdx >= _questions.length) { _showResult(); return; }

  _qAnswered = false;
  const q     = _questions[_qIdx];
  const total = _questions.length;

  document.getElementById('quiz-progress-fill').style.width = `${(_qIdx / total) * 100}%`;
  document.getElementById('quiz-counter').textContent       = `${_qIdx + 1} / ${total}`;
  document.getElementById('quiz-type-label').textContent    =
    q.type === 'ko_to_en' ? 'What does this sentence mean in English?'
                          : 'Which Korean sentence matches?';

  const promptEl   = document.getElementById('quiz-prompt');
  promptEl.textContent = q.prompt;
  promptEl.className   = 'quiz-prompt ' + (q.type === 'ko_to_en' ? 'quiz-prompt-ko' : 'quiz-prompt-en');

  const optWrap = document.getElementById('quiz-options');
  optWrap.innerHTML = '';
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className   = 'quiz-opt-btn' + (q.type === 'en_to_ko' ? ' quiz-opt-ko' : '');
    btn.textContent = opt;
    btn.addEventListener('click', () => _selectAnswer(i));
    optWrap.appendChild(btn);
  });
}

function _selectAnswer(selected) {
  if (_qAnswered) return;
  _qAnswered = true;

  const q         = _questions[_qIdx];
  const isCorrect = selected === q.correct;
  if (isCorrect) _qScore++;

  document.querySelectorAll('.quiz-opt-btn').forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correct)              btn.classList.add('quiz-opt-correct');
    if (i === selected && !isCorrect) btn.classList.add('quiz-opt-wrong');
  });

  // Brief pause so user sees the feedback, then advance
  setTimeout(() => { _qIdx++; _renderQuestion(); }, isCorrect ? 900 : 1500);
}

// ── Result screen ─────────────────────────────
function _showResult() {
  const total    = _questions.length;
  const pct      = Math.round((_qScore / total) * 100);
  const perfect  = _qScore === total;
  const xpEarned = _qScore * 10 + (perfect ? 20 : 0);

  document.getElementById('qr-emoji').textContent = perfect ? '🎉' : pct >= 80 ? '⭐' : pct >= 60 ? '👍' : '📖';
  document.getElementById('qr-msg').textContent   = perfect ? 'Perfect score!'
    : pct >= 80 ? 'Great job!' : pct >= 60 ? 'Good effort!' : 'Keep reading — you\'ll get it!';
  document.getElementById('qr-score').textContent = `${_qScore} / ${total}`;
  document.getElementById('qr-xp').textContent    = `+${xpEarned} XP earned`;
  document.getElementById('qr-pct-fill').style.width = pct + '%';

  if (typeof awardXP === 'function') awardXP(xpEarned);

  // Persist best score
  DATA = loadData();
  if (!DATA.quizzes) DATA.quizzes = {};
  const prev = DATA.quizzes[_qPassage.id];
  if (!prev || _qScore > prev.score) {
    DATA.quizzes[_qPassage.id] = {
      score: _qScore,
      total,
      date: new Date().toISOString().slice(0, 10),
    };
    saveData(DATA);
  }

  _showSubview('result');

  // Refresh reader quiz button state
  _updateReaderQuizBtn(_qPassage.id);
}

// ── Reader quiz button badge ──────────────────
function _updateReaderQuizBtn(passageId) {
  DATA = loadData();
  const q   = (DATA.quizzes || {})[passageId];
  const btn = document.getElementById('reader-btn-quiz');
  if (!btn) return;
  if (q) {
    btn.textContent = `📝 ${q.score}/${q.total}`;
    btn.classList.add('quiz-done');
  } else {
    btn.textContent = '📝 Quiz';
    btn.classList.remove('quiz-done');
  }
}

// Called by openReader to refresh badge for the new passage
function refreshQuizBtn(passageId) {
  _updateReaderQuizBtn(passageId);
}

// ── Init ──────────────────────────────────────
function initQuiz() {
  document.getElementById('quiz-btn-back').addEventListener('click', () => {
    showView('reader');
    window.scrollTo(0, 0);
  });

  document.getElementById('reader-btn-quiz').addEventListener('click', () => {
    if (readerPassage) openQuiz(readerPassage.id);
  });

  document.getElementById('qr-btn-retry').addEventListener('click', () => {
    if (_qPassage) openQuiz(_qPassage.id);
  });

  document.getElementById('qr-btn-story').addEventListener('click', () => {
    showView('reader');
    window.scrollTo(0, 0);
  });

  document.getElementById('qr-btn-home').addEventListener('click', () => {
    showView('home');
    window.scrollTo(0, 0);
  });
}
