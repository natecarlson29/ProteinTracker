import { deleteEntry, addEntry } from '../db.js';
import { formatTime } from '../utils/date.js';
import { showUndoToast } from './toast.js';

export function renderEntryList(container, entries) {
  container.innerHTML = '';

  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'entry-list-empty';
    empty.textContent = 'No protein logged yet today';
    container.appendChild(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'entry-list';

  entries.forEach((entry) => {
    const li = document.createElement('li');
    li.className = 'entry-item';
    li.innerHTML = `
      <div class="entry-info">
        <span class="entry-label">${escapeHtml(entry.label)}</span>
        <span class="entry-time">${formatTime(entry.createdAt)}</span>
      </div>
      <div class="entry-right">
        <span class="entry-grams">${entry.grams}g</span>
        <button class="entry-delete btn-icon" aria-label="Delete entry">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    `;

    li.querySelector('.entry-delete').onclick = async () => {
      li.style.opacity = '0';
      li.style.transform = 'translateX(60px)';
      setTimeout(() => li.remove(), 200);

      await deleteEntry(entry.id);

      showUndoToast(`Deleted ${entry.label} (${entry.grams}g)`, async () => {
        await addEntry(entry.date, entry.label, entry.grams);
      });
    };

    list.appendChild(li);
  });

  container.appendChild(list);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const style = document.createElement('style');
style.textContent = `
  .entry-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .entry-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    background: var(--bg-primary);
    border-radius: var(--radius-sm);
    transition: opacity 0.2s, transform 0.2s;
  }

  .entry-info {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .entry-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .entry-time {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .entry-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .entry-grams {
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--accent);
  }

  .entry-delete {
    color: var(--text-muted);
    transition: color var(--transition);
  }

  .entry-delete:hover {
    color: var(--danger);
  }

  .entry-list-empty {
    text-align: center;
    color: var(--text-muted);
    font-size: 0.875rem;
    padding: 20px;
  }
`;
document.head.appendChild(style);
