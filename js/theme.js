// ─────────────────────────────────────────────
// theme.js — dark / light mode
//
// Owns: THEME_KEY, loadTheme, syncThemeIcon, toggleTheme
// Depends on: nothing
// ─────────────────────────────────────────────

const THEME_KEY = 'kfluency_theme';

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  syncThemeIcon();
}

function syncThemeIcon() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.getElementById('icon-sun').classList.toggle('hidden',  dark);
  document.getElementById('icon-moon').classList.toggle('hidden', !dark);
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const next   = isDark ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
  syncThemeIcon();
}
