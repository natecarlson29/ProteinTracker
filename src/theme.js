import { getSetting, setSetting } from './db.js';

let currentTheme = 'system';
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(theme) {
  const isDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    isDark ? '#121212' : '#4caf50'
  );
}

function onSystemChange() {
  if (currentTheme === 'system') {
    applyTheme('system');
  }
}

export async function initTheme() {
  const saved = await getSetting('theme');
  currentTheme = saved || 'system';
  applyTheme(currentTheme);
  mediaQuery.addEventListener('change', onSystemChange);
}

export async function setTheme(theme) {
  currentTheme = theme;
  applyTheme(theme);
  await setSetting('theme', theme);
}

export function getTheme() {
  return currentTheme;
}
