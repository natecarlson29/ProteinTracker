import { getSetting, getEntriesByDate, addEntry } from '../db.js';
import { getLocalDateString } from '../utils/date.js';
import { createProgressRing } from '../components/progress-ring.js';
import { renderQuickAddButtons } from '../components/quick-add-button.js';
import { renderEntryList } from '../components/entry-list.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

let ring = null;
let currentDate = null;
let listeners = [];

async function loadData() {
  currentDate = getLocalDateString();
  const [goal, presets, entries] = await Promise.all([
    getSetting('dailyGoal'),
    getSetting('presets'),
    getEntriesByDate(currentDate),
  ]);
  return { goal: goal || 150, presets: presets || [], entries };
}

function getTotal(entries) {
  return entries.reduce((sum, e) => sum + e.grams, 0);
}

export const homeView = {
  async mount(container) {
    const { goal, presets, entries } = await loadData();
    const total = getTotal(entries);

    const header = document.createElement('div');
    header.className = 'home-header';
    header.innerHTML = `<h1 class="home-title">Today's Protein</h1>`;
    container.appendChild(header);

    const ringContainer = document.createElement('div');
    container.appendChild(ringContainer);
    ring = createProgressRing(ringContainer, { current: total, goal });

    const quickAddSection = document.createElement('div');
    quickAddSection.className = 'home-section';
    container.appendChild(quickAddSection);

    renderQuickAddButtons(quickAddSection, presets, async (preset) => {
      await addEntry(currentDate, preset.label, preset.grams);
      showToast(`+${preset.grams}g ${preset.label}`);
    });

    const customBtn = document.createElement('button');
    customBtn.className = 'btn btn-secondary home-custom-btn';
    customBtn.textContent = '+ Add Custom';
    customBtn.onclick = () => {
      openModal({
        title: 'Add Protein',
        fields: [
          { name: 'label', label: 'Label', placeholder: 'e.g. Chicken Breast', type: 'text' },
          { name: 'grams', label: 'Protein (g)', placeholder: '0', type: 'number', min: 1 },
        ],
        submitLabel: 'Add',
        onSubmit: async (values) => {
          if (!values.grams || values.grams <= 0) return false;
          const label = values.label.trim() || 'Protein';
          await addEntry(currentDate, label, Math.round(values.grams));
          showToast(`+${Math.round(values.grams)}g ${label}`);
        },
      });
    };
    container.appendChild(customBtn);

    const entrySection = document.createElement('div');
    entrySection.className = 'home-section card';
    const entryHeader = document.createElement('h2');
    entryHeader.className = 'home-section-title';
    entryHeader.textContent = "Today's Log";
    entrySection.appendChild(entryHeader);

    const entryContainer = document.createElement('div');
    entrySection.appendChild(entryContainer);
    renderEntryList(entryContainer, entries);
    container.appendChild(entrySection);

    const onEntriesChanged = async () => {
      const newDate = getLocalDateString();
      const newEntries = await getEntriesByDate(newDate);
      const newTotal = getTotal(newEntries);
      const latestGoal = await getSetting('dailyGoal');
      ring.update(newTotal, latestGoal || 150);
      renderEntryList(entryContainer, newEntries);
      currentDate = newDate;
    };

    const onSettingsChanged = async (e) => {
      if (e.detail.key === 'presets') {
        const newPresets = await getSetting('presets');
        renderQuickAddButtons(quickAddSection, newPresets || [], async (preset) => {
          await addEntry(currentDate, preset.label, preset.grams);
          showToast(`+${preset.grams}g ${preset.label}`);
        });
      }
      if (e.detail.key === 'dailyGoal') {
        const newGoal = await getSetting('dailyGoal');
        const newEntries = await getEntriesByDate(currentDate);
        ring.update(getTotal(newEntries), newGoal || 150);
      }
    };

    const onVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        const newDate = getLocalDateString();
        if (newDate !== currentDate) {
          await onEntriesChanged();
        }
      }
    };

    window.addEventListener('db:entries-changed', onEntriesChanged);
    window.addEventListener('db:settings-changed', onSettingsChanged);
    document.addEventListener('visibilitychange', onVisibilityChange);

    listeners = [
      () => window.removeEventListener('db:entries-changed', onEntriesChanged),
      () => window.removeEventListener('db:settings-changed', onSettingsChanged),
      () => document.removeEventListener('visibilitychange', onVisibilityChange),
    ];
  },

  unmount() {
    listeners.forEach((fn) => fn());
    listeners = [];
    ring = null;
  },
};

const style = document.createElement('style');
style.textContent = `
  .home-header {
    text-align: center;
    margin-bottom: 4px;
  }

  .home-title {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--text-primary);
  }

  .home-section {
    margin-top: 20px;
  }

  .home-section-title {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 10px;
  }

  .home-custom-btn {
    width: 100%;
    margin-top: 10px;
    padding: 12px;
    font-size: 0.9375rem;
  }
`;
document.head.appendChild(style);
