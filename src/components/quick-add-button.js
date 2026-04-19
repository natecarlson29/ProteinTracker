export function renderQuickAddButtons(container, presets, onAdd) {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'quick-add-grid';

  presets.forEach((preset) => {
    const btn = document.createElement('button');
    btn.className = 'quick-add-btn';
    btn.innerHTML = `
      <span class="quick-add-label">${escapeHtml(preset.label)}</span>
      <span class="quick-add-grams">${preset.grams}g</span>
    `;
    btn.onclick = () => {
      btn.classList.add('quick-add-pop');
      setTimeout(() => btn.classList.remove('quick-add-pop'), 200);
      if (navigator.vibrate) navigator.vibrate(10);
      onAdd(preset);
    };
    grid.appendChild(btn);
  });

  container.appendChild(grid);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const style = document.createElement('style');
style.textContent = `
  .quick-add-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .quick-add-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 14px 10px;
    background: var(--accent-light);
    border-radius: var(--radius-sm);
    transition: transform var(--transition), box-shadow var(--transition);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
  }

  .quick-add-btn:active {
    transform: scale(0.95);
  }

  .quick-add-pop {
    animation: pop 0.2s ease;
  }

  @keyframes pop {
    0% { transform: scale(1); }
    50% { transform: scale(1.08); }
    100% { transform: scale(1); }
  }

  .quick-add-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-primary);
    text-align: center;
    line-height: 1.2;
  }

  .quick-add-grams {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--accent);
  }
`;
document.head.appendChild(style);
