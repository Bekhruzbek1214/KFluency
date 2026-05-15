// ─────────────────────────────────────────────
// topic.js — topic detail page
//
// Owns: openTopicPage, openPracticeMode,
//       activateTopicTab, renderTopicPage,
//       renderPracticeTab, renderVocabTab,
//       renderDialogueTab, initTopicPage
// Depends on: store.js, speech.js, router.js,
//             practice.js (startTopic),
//             reading.js (renderReadingTab, initReadingLevelBar)
// ─────────────────────────────────────────────

// ── Navigation ────────────────────────────────
function openTopicPage(topicId) {
  currentTopicId      = topicId;
  currentReadingLevel = 'easy';
  const topic         = TOPICS.find(t => t.id === topicId);
  if (!topic) return;
  renderTopicPage(topic);
  showView('topic');
  window.scrollTo(0, 0);
  activateTopicTab('practice');
  initReadingLevelBar(topicId);
}

function openPracticeMode(topicId) {
  fromView = 'topic';
  startTopic(topicId);
}

// ── Tab switching ─────────────────────────────
function activateTopicTab(tabName) {
  document.querySelectorAll('.tp-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tp-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tp-pane-${tabName}`);
    pane.classList.toggle('hidden', pane.id !== `tp-pane-${tabName}`);
  });
}

// ── Full page render ──────────────────────────
function renderTopicPage(topic) {
  const total = topic.sentences.length;
  const diff  = topic.difficulty || 'beginner';

  // Topbar
  document.getElementById('tp-topbar-emoji').textContent = topic.emoji;
  document.getElementById('tp-topbar-title').textContent = topic.title;

  // Hero
  document.getElementById('tp-hero-emoji').textContent  = topic.emoji;
  document.getElementById('tp-hero-title').textContent  = topic.title;
  document.getElementById('tp-hero-desc').textContent   = topic.description || '';
  document.getElementById('tp-badge-cat').textContent   = topic.category || topic.type;
  document.getElementById('tp-badge-time').textContent  = `⏱ ${topic.readTime || Math.ceil(total * 0.4)} min`;
  document.getElementById('tp-badge-count').textContent = `${total} sentences`;

  const diffEl      = document.getElementById('tp-badge-diff');
  diffEl.textContent = diff;
  diffEl.className   = `tp-badge tp-badge-diff diff-${diff}`;

  renderPracticeTab(topic);
  renderVocabTab(topic);
  renderDialogueTab(topic);
  renderReadingTab(topic.id);
}

// ── Practice tab ──────────────────────────────
function renderPracticeTab(topic) {
  // Pronunciation tips
  const tipsWrap = document.getElementById('tp-tips-wrap');
  tipsWrap.innerHTML = '';
  (topic.tips || []).forEach(tip => {
    const el      = document.createElement('div');
    el.className  = 'tp-tip-card';
    el.textContent = '💡 ' + tip;
    tipsWrap.appendChild(el);
  });

  // Shadowing sentence list
  const sentList = document.getElementById('tp-sentence-list');
  sentList.innerHTML = '';
  topic.sentences.forEach((s, i) => {
    const item       = document.createElement('div');
    item.className   = 'tp-sentence-item';
    item.innerHTML = `
      <div class="tsi-num">${i + 1}</div>
      <div class="tsi-body">
        <div class="tsi-korean">${s.korean}</div>
        <div class="tsi-roman">${s.roman}</div>
        <div class="tsi-english tsi-hidden">${s.english}</div>
        <div class="tsi-controls">
          <button class="btn-tsi-play">▶ Play</button>
          <button class="btn-tsi-slow">🐢 Slow</button>
          <button class="btn-tsi-trans">Show EN</button>
        </div>
      </div>
    `;
    item.querySelector('.btn-tsi-play').addEventListener('click', function () {
      speakInline(s.korean, this, 1);
    });
    item.querySelector('.btn-tsi-slow').addEventListener('click', function () {
      speakInline(s.korean, this, 0.6);
    });
    item.querySelector('.btn-tsi-trans').addEventListener('click', function () {
      const enEl    = item.querySelector('.tsi-english');
      const hidden  = enEl.classList.toggle('tsi-hidden');
      this.textContent = hidden ? 'Show EN' : 'Hide EN';
    });
    sentList.appendChild(item);
  });
}

// ── Vocabulary tab ────────────────────────────
function renderVocabTab(topic) {
  const vocabGrid = document.getElementById('tp-vocab-grid');
  vocabGrid.innerHTML = '';
  (topic.vocab || []).forEach(v => {
    const card      = document.createElement('div');
    card.className  = 'vocab-card';
    card.innerHTML  = `
      <div class="vocab-kr">${v.korean}</div>
      <div class="vocab-roman">${v.roman}</div>
      <div class="vocab-en">${v.english}</div>
      <div class="vocab-pos">${v.pos || ''}</div>
    `;
    card.addEventListener('click', () => speakInline(v.korean, null, 1));
    vocabGrid.appendChild(card);
  });

  const exprList = document.getElementById('tp-expr-list');
  exprList.innerHTML = '';
  (topic.expressions || []).forEach(ex => {
    const el      = document.createElement('div');
    el.className  = 'expr-item';
    el.innerHTML  = `
      <div class="expr-kr">${ex.korean}</div>
      <div class="expr-en">${ex.english}</div>
      ${ex.note ? `<div class="expr-note">${ex.note}</div>` : ''}
    `;
    el.addEventListener('click', () => speakInline(ex.korean, null, 1));
    exprList.appendChild(el);
  });
}

// ── Dialogue tab ──────────────────────────────
function renderDialogueTab(topic) {
  const sceneBox = document.getElementById('tp-scene-box');
  const chat     = document.getElementById('tp-chat');
  sceneBox.innerHTML = '';
  chat.innerHTML     = '';
  if (!topic.dialogue) return;

  sceneBox.textContent = topic.dialogue.scene || '';
  (topic.dialogue.lines || []).forEach(line => {
    const isB  = line.speaker === 'B';
    const row  = document.createElement('div');
    row.className = 'chat-row' + (isB ? ' row-b' : '');
    row.innerHTML = `
      <div class="chat-avatar">${line.speaker}</div>
      <div class="chat-bubble">
        <div class="chat-kr">${line.korean}</div>
        <div class="chat-en">${line.english}</div>
        <button class="chat-play-btn" aria-label="Play">▶</button>
      </div>
    `;
    row.querySelector('.chat-play-btn').addEventListener('click', function () {
      speakInline(line.korean, this, 1);
    });
    chat.appendChild(row);
  });
}

// ── One-time event binding ────────────────────
function initTopicPage() {
  document.getElementById('tp-tabbar').addEventListener('click', e => {
    const tab = e.target.closest('.tp-tab');
    if (!tab) return;
    activateTopicTab(tab.dataset.tab);
  });

  document.getElementById('tp-btn-back').addEventListener('click', () => {
    if (window.speechSynthesis) speechSynthesis.cancel();
    goHome();
  });

  document.getElementById('tp-btn-practice').addEventListener('click', () => {
    if (currentTopicId) openPracticeMode(currentTopicId);
  });
}
