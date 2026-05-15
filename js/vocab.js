// ─────────────────────────────────────────────
// vocab.js — tap-to-save vocabulary + SRS flashcard review
//
// Owns: vocabSaveWord, vocabRemoveWord, vocabRateWord,
//       showWordPopup, hideWordPopup, openVocab,
//       renderVocabReviewCard, initVocab
// Depends on: router.js (showView), reader.js (readerPassage, readerPlayFrom)
// ─────────────────────────────────────────────

const VOCAB_KEY_PREFIX = 'kfluency_vocab';

function _vocabKey() {
  try {
    const s = localStorage.getItem('kf_session');
    if (s) return `${VOCAB_KEY_PREFIX}_${JSON.parse(s).username}`;
  } catch (e) {}
  return VOCAB_KEY_PREFIX;
}

function loadVocab() {
  try {
    const raw = localStorage.getItem(_vocabKey());
    return raw ? JSON.parse(raw) : [];
  } catch (_) { return []; }
}

function _saveVocab(words) {
  localStorage.setItem(_vocabKey(), JSON.stringify(words));
}

// ── SRS scheduling ────────────────────────────
function _nowMs()    { return Date.now(); }
function _daysMs(d)  { return d * 86400000; }

function _scheduleWord(w, rating) {
  const now = _nowMs();
  if (rating === 'hard') {
    w.interval   = 1;
    w.nextReview = now + _daysMs(1);
  } else if (rating === 'good') {
    w.interval   = Math.max(Math.round(w.interval * 2), 2);
    w.nextReview = now + _daysMs(w.interval);
  } else {
    w.interval   = Math.max(Math.round(w.interval * 3), 7);
    w.nextReview = now + _daysMs(w.interval);
  }
}

function getDueWords() {
  const now = _nowMs();
  return loadVocab().filter(w => w.nextReview <= now);
}

// ── CRUD ──────────────────────────────────────
function vocabSaveWord(wordText, sentIdx, passage) {
  const words = loadVocab();
  const id    = `${passage.id}_${sentIdx}_${wordText}`;
  if (words.find(w => w.id === id)) return false;
  words.unshift({
    id,
    word:         wordText,
    sentenceKo:   passage.sentences[sentIdx].korean,
    sentenceEn:   passage.sentences[sentIdx].english,
    passageTitle: passage.title,
    savedAt:      _nowMs(),
    interval:     1,
    nextReview:   0,
  });
  _saveVocab(words);
  return true;
}

function vocabRemoveWord(id) {
  _saveVocab(loadVocab().filter(w => w.id !== id));
}

function vocabRateWord(id, rating) {
  const words = loadVocab();
  const w     = words.find(w => w.id === id);
  if (w) _scheduleWord(w, rating);
  _saveVocab(words);
}

// ── Word popup (bottom sheet) ─────────────────
let _popupSentIdx  = -1;
let _popupWordText = '';

function showWordPopup(wordText, sentIdx) {
  _popupSentIdx  = sentIdx;
  _popupWordText = wordText;

  const sentence = readerPassage && readerPassage.sentences[sentIdx];
  if (!sentence) return;

  document.getElementById('wp-word').textContent       = wordText;
  document.getElementById('wp-sentence-ko').textContent = sentence.korean;
  document.getElementById('wp-sentence-en').textContent = sentence.english;

  const isSaved = !!loadVocab().find(
    w => w.id === `${readerPassage.id}_${sentIdx}_${wordText}`
  );
  _setSaveBtn(isSaved);

  document.getElementById('word-popup').classList.add('open');
  document.getElementById('word-popup-backdrop').classList.add('open');
}

function hideWordPopup() {
  document.getElementById('word-popup').classList.remove('open');
  document.getElementById('word-popup-backdrop').classList.remove('open');
}

function _setSaveBtn(saved) {
  const btn = document.getElementById('wp-btn-save');
  btn.textContent = saved ? '✓ Saved' : '＋ Save word';
  btn.classList.toggle('saved', saved);
}

function initWordPopup() {
  document.getElementById('wp-btn-close').addEventListener('click', hideWordPopup);
  document.getElementById('word-popup-backdrop').addEventListener('click', hideWordPopup);

  document.getElementById('wp-btn-play').addEventListener('click', () => {
    hideWordPopup();
    readerPlayFrom(_popupSentIdx);
  });

  document.getElementById('wp-btn-save').addEventListener('click', () => {
    if (!readerPassage) return;
    const btn     = document.getElementById('wp-btn-save');
    const isSaved = btn.classList.contains('saved');
    if (isSaved) return; // already saved — don't toggle off here
    const added = vocabSaveWord(_popupWordText, _popupSentIdx, readerPassage);
    if (added) {
      _setSaveBtn(true);
      renderVocabReviewCard();
      // brief pulse feedback
      btn.style.transform = 'scale(1.06)';
      setTimeout(() => { btn.style.transform = ''; }, 180);
    }
  });
}

// ── Vocab view ────────────────────────────────
let _reviewQueue  = [];
let _reviewIdx    = 0;
let _cardRevealed = false;

function openVocab() {
  _showSubview('list');
  renderVocabList();
  showView('vocab');
  window.scrollTo(0, 0);
}

function _showSubview(name) {
  document.getElementById('vocab-list-view').classList.toggle('hidden',   name !== 'list');
  document.getElementById('vocab-review-view').classList.toggle('hidden', name !== 'review');
  document.getElementById('vocab-done-view').classList.toggle('hidden',   name !== 'done');
}

function renderVocabList() {
  const words = loadVocab();
  const due   = getDueWords().length;

  document.getElementById('vocab-total-count').textContent =
    words.length === 0 ? 'No saved words yet' :
    `${words.length} word${words.length === 1 ? '' : 's'} saved`;

  const dueBadge = document.getElementById('vocab-due-count');
  dueBadge.textContent = due > 0 ? `${due} due` : '';
  dueBadge.classList.toggle('hidden', due === 0);

  const reviewBtn = document.getElementById('vocab-btn-review');
  reviewBtn.classList.toggle('hidden', due === 0);

  const list = document.getElementById('vocab-cards-list');
  list.innerHTML = '';

  if (words.length === 0) {
    list.innerHTML = `
      <div class="vocab-empty">
        <div class="vocab-empty-emoji">📝</div>
        <p>Tap any Korean word while reading a story<br>to save it here.</p>
      </div>`;
    return;
  }

  words.forEach(w => {
    const isDue = w.nextReview <= _nowMs();
    const card  = document.createElement('div');
    card.className = 'vocab-list-card';
    card.innerHTML = `
      <div class="vlc-main">
        <span class="vlc-word">${w.word}</span>
        ${isDue ? '<span class="vlc-due-badge">due</span>' : ''}
      </div>
      <div class="vlc-sentence-ko">${w.sentenceKo}</div>
      <div class="vlc-sentence-en">${w.sentenceEn}</div>
      <div class="vlc-meta">
        <span class="vlc-source">${w.passageTitle}</span>
        <button class="vlc-delete" data-id="${w.id}">Remove</button>
      </div>`;
    list.appendChild(card);
  });

  list.querySelectorAll('.vlc-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      vocabRemoveWord(btn.dataset.id);
      renderVocabList();
      renderVocabReviewCard();
    });
  });
}

// ── Flashcard review ──────────────────────────
function startReview() {
  _reviewQueue  = getDueWords();
  _reviewIdx    = 0;
  _cardRevealed = false;

  if (_reviewQueue.length === 0) { _showSubview('done'); return; }

  _showSubview('review');
  _showCard();
}

function _showCard() {
  if (_reviewIdx >= _reviewQueue.length) {
    _showSubview('done');
    renderVocabReviewCard();
    return;
  }

  _cardRevealed = false;
  const w     = _reviewQueue[_reviewIdx];
  const total = _reviewQueue.length;

  document.getElementById('fc-progress-text').textContent = `${_reviewIdx + 1} / ${total}`;
  document.getElementById('fc-progress-fill').style.width = `${(_reviewIdx / total) * 100}%`;

  document.getElementById('fc-word').textContent       = w.word;
  document.getElementById('fc-word-back').textContent  = w.word;
  document.getElementById('fc-sentence-ko').textContent = w.sentenceKo;
  document.getElementById('fc-sentence-en').textContent = w.sentenceEn;

  document.getElementById('fc-front').classList.remove('hidden');
  document.getElementById('fc-back').classList.add('hidden');
  document.getElementById('fc-rate-btns').classList.add('hidden');
  document.getElementById('fc-tap-hint').classList.remove('hidden');
}

function _revealCard() {
  if (_cardRevealed) return;
  _cardRevealed = true;
  document.getElementById('fc-front').classList.add('hidden');
  document.getElementById('fc-back').classList.remove('hidden');
  document.getElementById('fc-rate-btns').classList.remove('hidden');
  document.getElementById('fc-tap-hint').classList.add('hidden');
}

function _rateAndNext(rating) {
  vocabRateWord(_reviewQueue[_reviewIdx].id, rating);
  _reviewIdx++;
  if (typeof awardXP === 'function') awardXP(5);
  _showCard();
}

// ── Home review card ──────────────────────────
function renderVocabReviewCard() {
  const section = document.getElementById('vocab-review-section');
  if (!section) return;
  const words = loadVocab();
  const due   = getDueWords().length;

  if (words.length === 0) { section.classList.add('hidden'); return; }
  section.classList.remove('hidden');

  document.getElementById('vrc-sub-text').textContent = due > 0
    ? `${due} word${due === 1 ? '' : 's'} ready to review`
    : `${words.length} words saved · all reviewed`;
  document.getElementById('vrc-btn').textContent = due > 0 ? 'Review →' : 'Browse →';
}

// ── Init ──────────────────────────────────────
function initVocab() {
  initWordPopup();

  document.getElementById('vocab-btn-back').addEventListener('click', () => {
    showView('home');
    window.scrollTo(0, 0);
  });

  document.getElementById('vocab-btn-review').addEventListener('click', startReview);

  document.getElementById('vrc-btn').addEventListener('click', () => {
    openVocab();
    if (getDueWords().length > 0) startReview();
  });

  // Flashcard interactions
  document.getElementById('flashcard').addEventListener('click', _revealCard);
  document.getElementById('fc-btn-hard').addEventListener('click', () => _rateAndNext('hard'));
  document.getElementById('fc-btn-good').addEventListener('click', () => _rateAndNext('good'));
  document.getElementById('fc-btn-easy').addEventListener('click', () => _rateAndNext('easy'));

  // Done screen
  document.getElementById('vocab-done-browse').addEventListener('click', () => {
    _showSubview('list');
    renderVocabList();
  });
  document.getElementById('vocab-done-back').addEventListener('click', () => {
    showView('home');
    window.scrollTo(0, 0);
  });

  renderVocabReviewCard();
}
