import { getSetting, setSetting } from '../db.js';
import { getTheme, setTheme } from '../theme.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

let listeners = [];

export const settingsView = {
  async mount(container) {
    const [goal, presets] = await Promise.all([
      getSetting('dailyGoal'),
      getSetting('presets'),
    ]);

    container.innerHTML = `
      <h1 class="settings-title">Settings</h1>

      <div class="card settings-card">
        <h2 class="settings-section-title">Daily Protein Goal</h2>
        <div class="goal-stepper">
          <button class="btn btn-secondary btn-icon goal-minus" aria-label="Decrease goal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <div class="goal-display">
            <input type="number" class="goal-input" value="${goal || 150}" min="10" step="5">
            <span class="goal-unit">grams</span>
          </div>
          <button class="btn btn-secondary btn-icon goal-plus" aria-label="Increase goal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
      </div>

      <div class="card settings-card">
        <h2 class="settings-section-title">Theme</h2>
        <div class="theme-toggle" role="radiogroup" aria-label="Theme selection">
          <button class="theme-opt" data-theme="light">Light</button>
          <button class="theme-opt" data-theme="dark">Dark</button>
          <button class="theme-opt" data-theme="system">System</button>
        </div>
      </div>

      <div class="card settings-card">
        <h2 class="settings-section-title">Quick Add Presets</h2>
        <ul class="preset-list"></ul>
        <button class="btn btn-primary preset-add">+ Add Preset</button>
      </div>
    `;

    const goalInput = container.querySelector('.goal-input');
    const minusBtn = container.querySelector('.goal-minus');
    const plusBtn = container.querySelector('.goal-plus');

    let debounceTimer;
    const saveGoal = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const val = Math.max(10, Math.round(Number(goalInput.value)));
        goalInput.value = val;
        setSetting('dailyGoal', val);
      }, 400);
    };

    minusBtn.onclick = () => {
      goalInput.value = Math.max(10, Number(goalInput.value) - 5);
      saveGoal();
    };
    plusBtn.onclick = () => {
      goalInput.value = Number(goalInput.value) + 5;
      saveGoal();
    };
    goalInput.oninput = saveGoal;

    const currentTheme = getTheme();
    const themeButtons = container.querySelectorAll('.theme-opt');
    themeButtons.forEach((btn) => {
      if (btn.dataset.theme === currentTheme) btn.classList.add('active');
      btn.onclick = () => {
        themeButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        setTheme(btn.dataset.theme);
      };
    });

    let currentPresets = [...(presets || [])];
    const presetList = container.querySelector('.preset-list');

    function renderPresets() {
      presetList.innerHTML = '';
      currentPresets.forEach((preset, i) => {
        const li = document.createElement('li');
        li.className = 'preset-item';
        li.innerHTML = `
          <div class="preset-info">
            <span class="preset-label">${escapeHtml(preset.label)}</span>
            <span class="preset-grams">${preset.grams}g</span>
          </div>
          <div class="preset-actions">
            <button class="btn-icon preset-edit" aria-label="Edit preset">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon preset-delete" aria-label="Delete preset">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        `;

        li.querySelector('.preset-edit').onclick = () => {
          openModal({
            title: 'Edit Preset',
            fields: [
              { name: 'label', label: 'Label', type: 'text', value: preset.label },
              { name: 'grams', label: 'Protein (g)', type: 'number', value: preset.grams, min: 1 },
            ],
            submitLabel: 'Save',
            onSubmit: async (values) => {
              if (!values.grams || values.grams <= 0 || !values.label.trim()) return false;
              currentPresets[i] = { ...preset, label: values.label.trim(), grams: Math.round(values.grams) };
              await setSetting('presets', currentPresets);
              renderPresets();
              showToast('Preset updated');
            },
          });
        };

        li.querySelector('.preset-delete').onclick = async () => {
          currentPresets.splice(i, 1);
          await setSetting('presets', currentPresets);
          renderPresets();
          showToast('Preset removed');
        };

        presetList.appendChild(li);
      });
    }

    renderPresets();

    container.querySelector('.preset-add').onclick = () => {
      openModal({
        title: 'New Preset',
        fields: [
          { name: 'label', label: 'Label', placeholder: 'e.g. Protein Bar', type: 'text' },
          { name: 'grams', label: 'Protein (g)', placeholder: '20', type: 'number', min: 1 },
        ],
        submitLabel: 'Add',
        onSubmit: async (values) => {
          if (!values.grams || values.grams <= 0 || !values.label.trim()) return false;
          currentPresets.push({
            id: crypto.randomUUID(),
            label: values.label.trim(),
            grams: Math.round(values.grams),
          });
          await setSetting('presets', currentPresets);
          renderPresets();
          showToast('Preset added');
        },
      });
    };

    listeners = [() => clearTimeout(debounceTimer)];
  },

  unmount() {
    listeners.forEach((fn) => fn());
    listeners = [];
  },
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const style = document.createElement('style');
style.textContent = `
  .settings-title {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--text-primary);
    margin-bottom: 16px;
  }

  .settings-card {
    margin-bottom: 16px;
  }

  .settings-section-title {
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 12px;
  }

  .goal-stepper {
    display: flex;
    align-items: center;
    gap: 12px;
    justify-content: center;
  }

  .goal-display {
    display: flex;
    align-items: baseline;
    gap: 4px;
  }

  .goal-input {
    width: 80px;
    text-align: center;
    font-size: 1.5rem;
    font-weight: 800;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 6px;
    background: var(--bg-primary);
  }

  .goal-input::-webkit-inner-spin-button,
  .goal-input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .goal-unit {
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .theme-toggle {
    display: flex;
    gap: 0;
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
    padding: 3px;
  }

  .theme-opt {
    flex: 1;
    padding: 8px;
    border-radius: 6px;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-secondary);
    transition: all var(--transition);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .theme-opt.active {
    background: var(--bg-card);
    color: var(--text-primary);
    box-shadow: var(--shadow);
  }

  .preset-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 12px;
  }

  .preset-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
  }

  .preset-info {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .preset-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .preset-grams {
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--accent);
  }

  .preset-actions {
    display: flex;
    gap: 4px;
  }

  .preset-edit,
  .preset-delete {
    color: var(--text-muted);
    transition: color var(--transition);
  }

  .preset-edit:hover { color: var(--accent); }
  .preset-delete:hover { color: var(--danger); }

  .preset-add {
    width: 100%;
  }
`;
document.head.appendChild(style);
