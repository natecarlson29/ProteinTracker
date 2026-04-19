import './styles/global.css';
import { openDB } from './db.js';
import { initTheme } from './theme.js';
import { registerRoute, initRouter } from './router.js';
import { renderNavBar } from './components/nav-bar.js';
import { showToast } from './components/toast.js';
import { homeView } from './views/home.js';
import { calendarView } from './views/calendar.js';
import { settingsView } from './views/settings.js';

async function boot() {
  await openDB();
  await initTheme();

  renderNavBar();

  registerRoute('/', homeView);
  registerRoute('/calendar', calendarView);
  registerRoute('/settings', settingsView);

  initRouter(document.getElementById('app'));

  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js');
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'activated' && navigator.serviceWorker.controller) {
            showToast('App updated — refresh for latest version');
          }
        });
      });
    } catch (e) {
      // SW registration failed - app works fine without it
    }
  }
}

boot();
