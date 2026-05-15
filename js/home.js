// ─────────────────────────────────────────────
// home.js — home view rendering
//
// Owns: currentCat, currentQuery, refreshHome,
//       renderStats, renderWeekCalendar, renderContinueBanner,
//       renderHeroMeta, renderTopicsGrid,
//       initSearch, initCategoryTabs
// Depends on: store.js, streak.js, topic.js (openTopicPage — call-time only)
// ─────────────────────────────────────────────

let currentCat   = 'all';
let currentQuery = '';

// ── Full home refresh ─────────────────────────
function refreshHome() {
  DATA = loadData();
  recalcStreak();
  renderStats();
  renderWeekCalendar();
  renderContinueBanner();
  renderTopicsGrid();
  renderPassagesGrid();
  renderHeroMeta();
  if (typeof renderVocabReviewCard === 'function') renderVocabReviewCard();
  if (typeof renderXPCard === 'function') renderXPCard();
  if (typeof renderDailyGoal === 'function') renderDailyGoal();
}

// ── Stats bar ─────────────────────────────────
function renderStats() {
  const started   = Object.keys(DATA.topics).length;
  const completed = Object.values(DATA.topics).filter(t => t.done).length;

  animateCount('sv-streak',    DATA.streak.count);
  animateCount('sv-sentences', DATA.totalSentences);
  animateCount('sv-started',   started);
  animateCount('sv-done',      completed);

  document.getElementById('chip-count').textContent = DATA.streak.count;
  document.getElementById('streak-num-main').textContent = DATA.streak.count;
  document.getElementById('streak-badge-main')
    .classList.toggle('invisible', DATA.streak.count === 0);
}

function animateCount(elId, target) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = parseInt(el.textContent) || 0;
  if (start === target) return;
  const steps = 600 / 16;
  let i = 0;
  const inc   = (target - start) / steps;
  const timer = setInterval(() => {
    i++;
    el.textContent = Math.round(start + inc * i);
    if (i >= steps) {
      el.textContent = target;
      el.classList.add('stat-popped');
      setTimeout(() => el.classList.remove('stat-popped'), 350);
      clearInterval(timer);
    }
  }, 16);
}

// ── 7-day streak calendar ─────────────────────
function renderWeekCalendar() {
  const row = document.getElementById('week-row');
  if (!row) return;
  row.innerHTML = '';

  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d       = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
    const isToday = i === 0;
    const isDone  = DATA.streak.activeDates.includes(dateStr);

    const cell = document.createElement('div');
    cell.className = 'day-cell' + (isToday ? ' today' : '') + (isDone ? ' done' : '');
    cell.innerHTML = `
      <div class="day-ring">${isDone ? '✓' : (isToday ? '●' : '')}</div>
      <div class="day-name">${dayName}</div>
    `;
    row.appendChild(cell);
  }

  const hintEl = document.getElementById('streak-hint');
  const s      = DATA.streak;
  if (!hintEl) return;
  const today2 = todayStr();
  if (s.activeDates.includes(today2)) {
    hintEl.textContent = 'You practiced today — great work! 🎉';
  } else if (s.count > 0) {
    hintEl.textContent = `Practice today to keep your ${s.count}-day streak alive! 🔥`;
  } else {
    hintEl.textContent = 'Complete any topic to start your streak!';
  }
}

// ── Continue banner ───────────────────────────
function renderContinueBanner() {
  const wrap = document.getElementById('continue-wrap');
  if (!wrap) return;

  let bestTopic = null;
  let bestEntry = null;
  for (const topic of TOPICS) {
    const entry = DATA.topics[topic.id];
    if (entry && !entry.done && entry.maxIdx > 0) {
      if (!bestEntry || entry.sessions > bestEntry.sessions) {
        bestTopic = topic;
        bestEntry = entry;
      }
    }
  }

  if (!bestTopic) { wrap.classList.add('hidden'); return; }

  wrap.classList.remove('hidden');
  const pct = Math.round(((bestEntry.maxIdx + 1) / bestTopic.sentences.length) * 100);
  document.getElementById('continue-name').textContent = `${bestTopic.emoji} ${bestTopic.title}`;
  document.getElementById('continue-sub-text').textContent =
    `${bestEntry.maxIdx + 1} of ${bestTopic.sentences.length} sentences — ${pct}% complete`;
  document.getElementById('continue-fill').style.width = pct + '%';
  document.getElementById('btn-continue').onclick = () => openTopicPage(bestTopic.id);
}

// ── Hero CTA ──────────────────────────────────
function renderHeroMeta() {
  const metaEl = document.getElementById('hero-meta-text');
  const ctaEl  = document.getElementById('hero-cta');
  if (!metaEl || !ctaEl) return;

  const s = DATA.streak;
  metaEl.textContent = s.count > 0
    ? `${s.count}-day streak — keep it going!`
    : 'Start your streak today!';

  let inProgress = null;
  for (const topic of TOPICS) {
    const e = DATA.topics[topic.id];
    if (e && !e.done && e.maxIdx > 0) { inProgress = topic; break; }
  }

  if (inProgress) {
    ctaEl.textContent = `Continue: ${inProgress.title} ›`;
    ctaEl.onclick     = () => openTopicPage(inProgress.id);
  } else {
    ctaEl.textContent = 'Start Learning ›';
    ctaEl.onclick     = () => {
      document.querySelector('.discover-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }
}

// ── Topics grid ───────────────────────────────
function renderTopicsGrid() {
  const grid  = document.getElementById('main-grid');
  const empty = document.getElementById('empty-state');
  const qEl   = document.getElementById('empty-query');
  if (!grid) return;

  const q        = currentQuery.toLowerCase().trim();
  const filtered = TOPICS.filter(t => {
    const matchCat  = currentCat === 'all' || t.category === currentCat;
    const matchText = !q
      || t.title.toLowerCase().includes(q)
      || (t.description && t.description.toLowerCase().includes(q))
      || t.sentences.some(s => s.korean.includes(q) || s.english.toLowerCase().includes(q));
    return matchCat && matchText;
  });

  grid.innerHTML = '';
  if (filtered.length === 0) {
    empty.classList.remove('hidden');
    if (qEl) qEl.textContent = currentQuery;
    return;
  }
  empty.classList.add('hidden');

  filtered.forEach((topic, i) => {
    const entry       = DATA.topics[topic.id] || null;
    const total       = topic.sentences.length;
    const max         = entry ? entry.maxIdx + 1 : 0;
    const done        = entry?.done || false;
    const pct         = done ? 100 : (max / total * 100);
    const statusClass = done ? 'status-done'   : (max > 0 ? 'status-progress' : 'status-new');
    const statusText  = done ? '✓ Done'        : (max > 0 ? 'In Progress'     : 'New');
    const fillClass   = done ? 'fill-done'     : (max > 0 ? 'fill-partial'    : 'fill-none');
    const diff        = topic.difficulty        || 'beginner';
    const readTime    = topic.readTime          || Math.ceil(total * 0.4);
    const desc        = topic.description       || topic.sentences[0].english;

    const card = document.createElement('div');
    card.className          = 'topic-card';
    card.style.animationDelay = `${i * 55}ms`;
    card.innerHTML = `
      <div class="card-row-top">
        <span class="card-emoji">${topic.emoji}</span>
        <span class="card-badge badge-${topic.type}">${topic.type}</span>
      </div>
      <div class="card-title">${topic.title}</div>
      <div class="card-desc">${desc}</div>
      <div class="card-meta">
        <span class="card-diff diff-${diff}">${diff}</span>
        <span class="card-time">⏱ ${readTime} min</span>
      </div>
      <div class="card-footer">
        <div class="card-prog-wrap">
          <div class="card-prog-bar">
            <div class="card-prog-fill ${fillClass}" style="width:${pct}%"></div>
          </div>
          <div class="card-prog-text">${done ? 'All ' + total : max} / ${total} sentences</div>
        </div>
        <span class="card-status ${statusClass}">${statusText}</span>
      </div>
    `;
    card.addEventListener('click', () => openTopicPage(topic.id));
    grid.appendChild(card);
  });
}

// ── Passages (Stories) grid ───────────────────
function renderPassagesGrid() {
  const grid = document.getElementById('passages-grid');
  if (!grid || typeof PASSAGES === 'undefined') return;
  grid.innerHTML = '';
  const quizzes = DATA.quizzes || {};
  PASSAGES.forEach((p, i) => {
    const qz   = quizzes[p.id];
    const card = document.createElement('div');
    card.className    = 'passage-card';
    card.dataset.id   = p.id;
    card.style.animationDelay = `${i * 55}ms`;
    card.innerHTML = `
      <div class="passage-card-top">
        <span class="passage-card-emoji">${p.emoji}</span>
        <span class="passage-card-diff diff-${p.difficulty}">${p.difficulty}</span>
      </div>
      <div class="passage-card-title">${p.title}</div>
      <div class="passage-card-title-en">${p.titleEn}</div>
      <div class="passage-card-meta">
        <span class="passage-card-count">${p.sentences.length} sentences</span>
        ${qz
          ? `<span class="passage-quiz-badge ${qz.score === qz.total ? 'perfect' : ''}">📝 ${qz.score}/${qz.total}</span>`
          : `<span class="passage-quiz-badge quiz-none">📝 Quiz</span>`}
      </div>
    `;
    card.addEventListener('click', () => openReader(p.id));
    grid.appendChild(card);
  });
}

// ── Search & category filter ──────────────────
function initSearch() {
  const input    = document.getElementById('search-input');
  const clearBtn = document.getElementById('search-clear');
  if (!input) return;

  input.addEventListener('input', () => {
    currentQuery = input.value;
    clearBtn.classList.toggle('hidden', !currentQuery);
    renderTopicsGrid();
  });

  clearBtn.addEventListener('click', () => {
    input.value  = '';
    currentQuery = '';
    clearBtn.classList.add('hidden');
    input.focus();
    renderTopicsGrid();
  });
}

function initCategoryTabs() {
  const row = document.getElementById('cat-row');
  if (!row) return;
  row.addEventListener('click', e => {
    const pill = e.target.closest('.cat-pill');
    if (!pill) return;
    row.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    currentCat = pill.dataset.cat;
    renderTopicsGrid();
  });
}
