// ─────────────────────────────────────────────
// reader.js — article-style passage reader
//
// Owns: openReader, renderReader, readerPlayFrom,
//       readerSpeakCurrent, readerStop, initReader
// Depends on: router.js (showView), passages.js (PASSAGES)
// ─────────────────────────────────────────────

let readerPassage = null;
let rState = {
  playing: false,
  paused:  false,
  sentIdx: 0,
  rate:    0.9,
};

// ── Open ──────────────────────────────────────
function openReader(passageId) {
  const passage = PASSAGES.find(p => p.id === passageId);
  if (!passage) return;
  if (window.speechSynthesis) speechSynthesis.cancel();
  readerPassage = passage;
  rState = { playing: false, paused: false, sentIdx: 0, rate: rState.rate || 0.9 };
  renderReader(passage);
  if (typeof refreshQuizBtn === 'function') refreshQuizBtn(passageId);
  showView('reader');
  window.scrollTo(0, 0);
}

// ── Render article ────────────────────────────
function renderReader(passage) {
  document.getElementById('reader-topbar-emoji').textContent = passage.emoji;
  document.getElementById('reader-topbar-title').textContent = passage.title;
  document.getElementById('reader-article-title').textContent = passage.title;

  // Reset translation toggle
  document.getElementById('reader-btn-trans-toggle').classList.remove('active');
  document.getElementById('reader-translation').classList.add('hidden');

  // Build paragraphs — group every 4 sentences
  const body = document.getElementById('reader-article-body');
  body.innerHTML = '';
  const groupSize = 4;

  for (let g = 0; g * groupSize < passage.sentences.length; g++) {
    const para = document.createElement('p');
    para.className = 'reader-paragraph';
    const start = g * groupSize;
    const end   = Math.min(start + groupSize, passage.sentences.length);

    for (let si = start; si < end; si++) {
      const sentEl = document.createElement('span');
      sentEl.className  = 'reader-sentence';
      sentEl.dataset.sent = si;

      // Wrap each word in a span, tracking char offset within sentence
      let charPos = 0;
      passage.sentences[si].korean.split(/(\s+)/).forEach(token => {
        if (/^\s+$/.test(token)) {
          sentEl.appendChild(document.createTextNode(token));
          charPos += token.length;
        } else {
          const w = document.createElement('span');
          w.className      = 'reader-word';
          w.dataset.sent   = si;
          w.dataset.char   = charPos;
          w.textContent    = token;
          w.addEventListener('click', () => showWordPopup(token, si));
          sentEl.appendChild(w);
          charPos += token.length;
        }
      });

      para.appendChild(sentEl);
      // Space between sentences within same paragraph
      if (si < end - 1) para.appendChild(document.createTextNode(' '));
    }
    body.appendChild(para);
  }

  // English translation block
  const transBody = document.getElementById('reader-trans-body');
  transBody.innerHTML = '';
  passage.sentences.forEach((s, i) => {
    const p = document.createElement('p');
    p.className = 'reader-trans-sent';
    p.innerHTML = `<span class="reader-trans-num">${i + 1}.</span>${s.english}`;
    transBody.appendChild(p);
  });

  // Reset player UI
  rState.sentIdx = 0;
  updatePlayerUI();
}

// ── Playback ──────────────────────────────────
function readerPlayFrom(idx) {
  if (window.speechSynthesis) speechSynthesis.cancel();
  rState.sentIdx = idx;
  rState.playing = true;
  rState.paused  = false;
  readerSpeakCurrent();
}

function readerSpeakCurrent() {
  if (!readerPassage || rState.sentIdx >= readerPassage.sentences.length) {
    readerStop();
    return;
  }

  _clearWordHighlights();
  _highlightSentence(rState.sentIdx);
  updatePlayerUI();
  if (typeof awardXP === 'function') awardXP(2);

  const text = readerPassage.sentences[rState.sentIdx].korean;
  const utt  = new SpeechSynthesisUtterance(text);
  utt.lang   = 'ko-KR';
  utt.rate   = rState.rate;
  // Voices load async on mobile — try to find Korean voice but don't block on it
  const voices  = speechSynthesis.getVoices();
  const koVoice = voices.find(v => v.lang === 'ko-KR') || voices.find(v => v.lang.startsWith('ko'));
  if (koVoice) utt.voice = koVoice;

  // Word-level highlight via boundary event
  utt.addEventListener('boundary', e => {
    if (e.name !== 'word') return;
    _clearWordHighlights();
    // Find the word span in this sentence closest to charIndex
    const spans = document.querySelectorAll(`.reader-word[data-sent="${rState.sentIdx}"]`);
    let best = null, bestDiff = Infinity;
    spans.forEach(span => {
      const diff = Math.abs(parseInt(span.dataset.char) - e.charIndex);
      if (diff < bestDiff) { bestDiff = diff; best = span; }
    });
    if (best) {
      best.classList.add('word-active');
      best.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    updatePlayerUI();
  });

  utt.onend = () => {
    _clearWordHighlights();
    if (rState.playing && !rState.paused) {
      rState.sentIdx++;
      if (rState.sentIdx < readerPassage.sentences.length) {
        readerSpeakCurrent();
      } else {
        if (typeof awardXP === 'function') awardXP(25);
        readerStop(true);
      }
    }
  };

  utt.onerror = e => {
    if (e.error !== 'interrupted') readerStop();
  };

  speechSynthesis.speak(utt);
}

function readerStop(resetIdx) {
  rState.playing = false;
  rState.paused  = false;
  if (resetIdx) rState.sentIdx = 0;
  if (window.speechSynthesis) speechSynthesis.cancel();
  _clearWordHighlights();
  _clearSentenceHighlights();
  updatePlayerUI();
}

// ── Player UI helpers ─────────────────────────
function updatePlayerUI() {
  const total    = readerPassage ? readerPassage.sentences.length : 1;
  const idx      = rState.sentIdx;
  const display  = Math.min(idx + 1, total);

  document.getElementById('reader-sent-info').textContent = `${display} / ${total}`;

  const pct = (idx / total) * 100;
  document.getElementById('reader-progress-fill').style.width = pct + '%';

  const playBtn = document.getElementById('reader-btn-play');
  playBtn.classList.toggle('playing', rState.playing && !rState.paused);
}

function _highlightSentence(idx) {
  document.querySelectorAll('.reader-sentence').forEach(el => {
    el.classList.toggle('sent-active', parseInt(el.dataset.sent) === idx);
  });
}
function _clearSentenceHighlights() {
  document.querySelectorAll('.reader-sentence').forEach(el => el.classList.remove('sent-active'));
}
function _clearWordHighlights() {
  document.querySelectorAll('.word-active').forEach(el => el.classList.remove('word-active'));
}

// ── Init ──────────────────────────────────────
function initReader() {
  document.getElementById('reader-btn-back').addEventListener('click', () => {
    readerStop(true);
    showView('home');
    window.scrollTo(0, 0);
  });

  document.getElementById('reader-btn-play').addEventListener('click', () => {
    if (!readerPassage) return;
    if (rState.playing) {
      const savedIdx = rState.sentIdx;
      readerStop();
      rState.sentIdx = savedIdx;
      updatePlayerUI();
    } else {
      readerPlayFrom(rState.sentIdx);
    }
  });

  document.getElementById('reader-btn-prev').addEventListener('click', () => {
    if (!readerPassage) return;
    const prev = Math.max(0, rState.sentIdx - 1);
    readerPlayFrom(prev);
  });

  document.getElementById('reader-btn-next').addEventListener('click', () => {
    if (!readerPassage) return;
    const next = rState.sentIdx + 1;
    if (next < readerPassage.sentences.length) readerPlayFrom(next);
  });

  document.getElementById('reader-speed-select').addEventListener('change', function () {
    rState.rate = parseFloat(this.value);
    if (rState.playing) {
      speechSynthesis.cancel();
      readerSpeakCurrent();
    }
  });

  document.getElementById('reader-btn-trans-toggle').addEventListener('click', function () {
    const transEl = document.getElementById('reader-translation');
    const hidden  = transEl.classList.toggle('hidden');
    this.classList.toggle('active', !hidden);
    this.textContent = hidden ? 'EN' : 'EN ✓';
  });
}
