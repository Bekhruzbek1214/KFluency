// ─────────────────────────────────────────────
// speech.js — Web Speech API (Korean TTS)
//
// Owns: speak, speakInline, cancelSpeech,
//       toggleRepeat, stopRepeat, checkVoice
// Depends on: practice.js (pState, btnPlay, btnRepeat, noVoice)
//   — accessed at call-time only, never at parse-time
// ─────────────────────────────────────────────

function _getKoVoice() {
  const voices = speechSynthesis.getVoices();
  return voices.find(v => v.lang === 'ko-KR')
      || voices.find(v => v.lang.startsWith('ko'));
}

// Practice-mode TTS — tied to pState progress and the main Play button.
function speak(rate = 1) {
  if (!window.speechSynthesis) return;
  cancelSpeech();

  const s   = pState.topic.sentences[pState.idx];
  const utt = new SpeechSynthesisUtterance(s.korean);
  utt.lang  = 'ko-KR';
  utt.rate  = rate;

  const koVoice = _getKoVoice();
  if (koVoice) utt.voice = koVoice;

  utt.onstart = () => {
    pState.speaking     = true;
    btnPlay.textContent = '⏸ Playing…';
    btnPlay.classList.add('playing');
  };
  utt.onend = () => {
    pState.speaking     = false;
    btnPlay.textContent = '▶ Play';
    btnPlay.classList.remove('playing');
    if (pState.repeating) setTimeout(() => speak(rate), 1100);
  };
  utt.onerror = () => {
    pState.speaking     = false;
    btnPlay.textContent = '▶ Play';
    btnPlay.classList.remove('playing');
  };

  speechSynthesis.speak(utt);
}

// Inline TTS — for topic page sentence / vocab / dialogue / reading buttons.
// Manages button state without touching pState.
function speakInline(text, btn, rate = 1) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();

  const utt      = new SpeechSynthesisUtterance(text);
  utt.lang       = 'ko-KR';
  utt.rate       = rate;
  const koVoice  = _getKoVoice();
  if (koVoice) utt.voice = koVoice;

  const origText = btn ? btn.textContent : '';
  if (btn) { btn.textContent = '⏸'; btn.classList.add('playing'); }

  utt.onend = utt.onerror = () => {
    if (btn) { btn.textContent = origText; btn.classList.remove('playing'); }
  };

  speechSynthesis.speak(utt);
}

function cancelSpeech() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  pState.speaking     = false;
  btnPlay.textContent = '▶ Play';
  btnPlay.classList.remove('playing');
}

function toggleRepeat() {
  pState.repeating = !pState.repeating;
  if (pState.repeating) {
    btnRepeat.classList.add('active');
    btnRepeat.textContent = '↺ Repeating';
    speak(1);
  } else {
    stopRepeat();
  }
}

function stopRepeat() {
  pState.repeating      = false;
  btnRepeat.textContent = '↺ Repeat';
  btnRepeat.classList.remove('active');
}

// Shows the no-TTS warning if the browser has no Korean voice.
function checkVoice() {
  if (!window.speechSynthesis) { noVoice.classList.remove('hidden'); return; }
  const run = () => {
    const v  = speechSynthesis.getVoices();
    const ko = v.some(x => x.lang.startsWith('ko'));
    noVoice.classList.toggle('hidden', ko || v.length === 0);
  };
  run();
  speechSynthesis.onvoiceschanged = run;
}
