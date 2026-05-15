// ─────────────────────────────────────────────
// reading.js — reading tab (easy / medium / hard)
//
// Owns: currentReadingLevel, renderReadingTab,
//       initReadingLevelBar
// Depends on: speech.js (speakInline), readings.js (READINGS)
// ─────────────────────────────────────────────

let currentReadingLevel = 'easy';

function renderReadingTab(topicId) {
  const data     = READINGS && READINGS[topicId];
  const levelBar = document.getElementById('reading-level-bar');
  const passage  = document.getElementById('reading-passage');
  if (!levelBar || !passage) return;

  if (!data) {
    passage.innerHTML =
      '<p style="color:var(--fg-2);padding:24px 0;">No reading passages for this topic yet.</p>';
    return;
  }

  // Sync level button active state
  levelBar.querySelectorAll('.reading-level-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.level === currentReadingLevel);
  });

  const sentences = data[currentReadingLevel] || [];
  passage.innerHTML = '';

  sentences.forEach((s, i) => {
    const row = document.createElement('div');
    row.className = 'reading-row';
    row.innerHTML = `
      <div class="reading-num">${i + 1}</div>
      <div class="reading-body">
        <div class="reading-kr">${s.korean}</div>
        <div class="reading-en">${s.english}</div>
        <div class="reading-row-actions">
          <button class="btn-reading-play">▶ Play</button>
        </div>
      </div>
    `;
    row.querySelector('.btn-reading-play').addEventListener('click', function () {
      speakInline(s.korean, this, 1);
    });
    passage.appendChild(row);
  });
}

// Re-initialises the level bar on each topic open by replacing the node,
// which clears any previously stacked listeners.
function initReadingLevelBar(topicId) {
  const bar = document.getElementById('reading-level-bar');
  if (!bar) return;

  const fresh = bar.cloneNode(true);
  bar.parentNode.replaceChild(fresh, bar);

  fresh.addEventListener('click', e => {
    const btn = e.target.closest('.reading-level-btn');
    if (!btn) return;
    currentReadingLevel = btn.dataset.level;
    renderReadingTab(topicId);
  });
}
