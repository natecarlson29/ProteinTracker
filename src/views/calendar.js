import { getSetting, getEntriesByDateRange } from '../db.js';
import { getMonthName, getDaysInMonth, getFirstDayOfMonth, getLocalDateString, isFutureDate } from '../utils/date.js';

let listeners = [];

export const calendarView = {
  async mount(container) {
    const today = new Date();
    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();

    container.innerHTML = `
      <div class="cal-header">
        <button class="btn btn-icon cal-prev" aria-label="Previous month">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <button class="cal-month-label" aria-label="Return to current month"></button>
        <button class="btn btn-icon cal-next" aria-label="Next month">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
      <div class="cal-weekdays">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div class="cal-grid"></div>
      <div class="cal-popover"></div>
    `;

    const monthLabel = container.querySelector('.cal-month-label');
    const grid = container.querySelector('.cal-grid');
    const popover = container.querySelector('.cal-popover');

    container.querySelector('.cal-prev').onclick = () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderMonth();
    };

    container.querySelector('.cal-next').onclick = () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderMonth();
    };

    monthLabel.onclick = () => {
      viewYear = today.getFullYear();
      viewMonth = today.getMonth();
      renderMonth();
    };

    async function renderMonth() {
      popover.innerHTML = '';
      popover.classList.remove('visible');

      monthLabel.textContent = `${getMonthName(viewMonth)} ${viewYear}`;

      const daysInMonth = getDaysInMonth(viewYear, viewMonth);
      const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
      const goal = (await getSetting('dailyGoal')) || 150;

      const startDate = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
      const endDate = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
      const entries = await getEntriesByDateRange(startDate, endDate);

      const dailyTotals = {};
      const dailyEntries = {};
      entries.forEach((entry) => {
        dailyTotals[entry.date] = (dailyTotals[entry.date] || 0) + entry.grams;
        if (!dailyEntries[entry.date]) dailyEntries[entry.date] = [];
        dailyEntries[entry.date].push(entry);
      });

      const todayStr = getLocalDateString();
      grid.innerHTML = '';

      for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-day cal-day-empty';
        grid.appendChild(empty);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const total = dailyTotals[dateStr] || 0;
        const pct = goal > 0 ? total / goal : 0;
        const future = isFutureDate(dateStr);
        const isToday = dateStr === todayStr;

        const dayEl = document.createElement('button');
        dayEl.className = 'cal-day';
        if (isToday) dayEl.classList.add('cal-day-today');
        if (future) dayEl.classList.add('cal-day-future');

        let indicator = '';
        if (!future && total > 0) {
          if (pct >= 1) {
            indicator = `<span class="cal-indicator cal-green" aria-label="Goal met">&#10003;</span>`;
          } else if (pct >= 0.8) {
            indicator = `<span class="cal-indicator cal-yellow" aria-label="Close to goal">&#10003;</span>`;
          } else {
            indicator = `<span class="cal-indicator cal-red" aria-label="Below goal">&#10007;</span>`;
          }
        } else if (!future && !isToday && dateStr <= todayStr) {
          indicator = `<span class="cal-indicator cal-empty">-</span>`;
        }

        dayEl.innerHTML = `<span class="cal-day-num">${d}</span>${indicator}`;

        if (!future && (total > 0 || (!future && dateStr <= todayStr))) {
          dayEl.onclick = () => {
            const dayEntries = dailyEntries[dateStr] || [];
            showPopover(popover, dateStr, total, goal, dayEntries, dayEl);
          };
        }

        grid.appendChild(dayEl);
      }
    }

    function showPopover(popover, dateStr, total, goal, entries, anchor) {
      const pct = goal > 0 ? Math.round((total / goal) * 100) : 0;
      let entryHtml = '';
      if (entries.length > 0) {
        entryHtml = entries.map((e) =>
          `<div class="cal-pop-entry"><span>${escapeHtml(e.label)}</span><span>${e.grams}g</span></div>`
        ).join('');
      } else {
        entryHtml = '<div class="cal-pop-empty">No entries</div>';
      }

      popover.innerHTML = `
        <div class="cal-pop-header">
          <span class="cal-pop-date">${formatDisplayDate(dateStr)}</span>
          <span class="cal-pop-total">${total}g / ${goal}g (${pct}%)</span>
        </div>
        <div class="cal-pop-entries">${entryHtml}</div>
      `;
      popover.classList.add('visible');
    }

    const onEntriesChanged = () => renderMonth();
    const onSettingsChanged = (e) => {
      if (e.detail.key === 'dailyGoal') renderMonth();
    };

    window.addEventListener('db:entries-changed', onEntriesChanged);
    window.addEventListener('db:settings-changed', onSettingsChanged);
    listeners = [
      () => window.removeEventListener('db:entries-changed', onEntriesChanged),
      () => window.removeEventListener('db:settings-changed', onSettingsChanged),
    ];

    renderMonth();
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

function formatDisplayDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

const style = document.createElement('style');
style.textContent = `
  .cal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .cal-month-label {
    font-size: 1.125rem;
    font-weight: 800;
    color: var(--text-primary);
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px 12px;
    border-radius: var(--radius-sm);
    transition: background var(--transition);
  }

  .cal-month-label:hover {
    background: var(--bg-secondary);
  }

  .cal-weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }

  .cal-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 4px;
  }

  .cal-day {
    aspect-ratio: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    border-radius: var(--radius-sm);
    background: var(--bg-card);
    border: none;
    cursor: pointer;
    transition: background var(--transition);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    padding: 2px;
  }

  .cal-day:hover:not(.cal-day-empty):not(.cal-day-future) {
    background: var(--bg-secondary);
  }

  .cal-day-empty {
    background: transparent;
    cursor: default;
  }

  .cal-day-future {
    opacity: 0.35;
    cursor: default;
  }

  .cal-day-today {
    border: 2px solid var(--accent);
  }

  .cal-day-num {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 1;
  }

  .cal-indicator {
    font-size: 0.75rem;
    font-weight: 800;
    line-height: 1;
  }

  .cal-green { color: var(--success); }
  .cal-yellow { color: var(--warning); }
  .cal-red { color: var(--danger); }
  .cal-empty { color: var(--text-muted); font-size: 0.625rem; }

  .cal-popover {
    margin-top: 16px;
    background: var(--bg-card);
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);
    padding: 0;
    overflow: hidden;
    display: none;
  }

  .cal-popover.visible {
    display: block;
    animation: fadeIn 0.2s ease;
  }

  .cal-pop-header {
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .cal-pop-date {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .cal-pop-total {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .cal-pop-entries {
    padding: 8px 14px;
  }

  .cal-pop-entry {
    display: flex;
    justify-content: space-between;
    padding: 6px 0;
    font-size: 0.8125rem;
    color: var(--text-primary);
    border-bottom: 1px solid var(--border);
  }

  .cal-pop-entry:last-child {
    border-bottom: none;
  }

  .cal-pop-empty {
    text-align: center;
    color: var(--text-muted);
    font-size: 0.8125rem;
    padding: 8px 0;
  }
`;
document.head.appendChild(style);
