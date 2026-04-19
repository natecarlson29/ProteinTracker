const toastRoot = document.getElementById('toast-root');

const style = document.createElement('style');
style.textContent = `
  #toast-root {
    position: fixed;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
    display: flex;
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
    max-width: 480px;
    width: calc(100% - 32px);
  }

  .toast {
    background: var(--bg-card);
    color: var(--text-primary);
    padding: 12px 16px;
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-lg);
    font-size: 0.875rem;
    font-weight: 500;
    animation: toastIn 0.25s ease, toastOut 0.25s ease forwards;
    animation-delay: 0s, var(--dismiss-delay, 2s);
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    border-left: 3px solid var(--accent);
  }

  .toast--undo {
    border-left-color: var(--warning);
  }

  .toast--undo .toast-undo-btn {
    margin-left: auto;
    color: var(--accent);
    font-weight: 700;
    cursor: pointer;
    background: none;
    border: none;
    font-size: 0.875rem;
    padding: 4px 8px;
  }

  @keyframes toastIn {
    from { opacity: 0; transform: translateY(-12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes toastOut {
    from { opacity: 1; }
    to { opacity: 0; }
  }
`;
document.head.appendChild(style);

export function showToast(message, duration = 2000) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.setProperty('--dismiss-delay', `${duration}ms`);
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), duration + 300);
}

export function showUndoToast(message, onUndo, duration = 5000) {
  const el = document.createElement('div');
  el.className = 'toast toast--undo';
  el.style.setProperty('--dismiss-delay', `${duration}ms`);

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const undoBtn = document.createElement('button');
  undoBtn.className = 'toast-undo-btn';
  undoBtn.textContent = 'UNDO';
  undoBtn.onclick = () => {
    onUndo();
    el.remove();
  };

  el.appendChild(textSpan);
  el.appendChild(undoBtn);
  toastRoot.appendChild(el);

  const timeout = setTimeout(() => el.remove(), duration + 300);
  return () => {
    clearTimeout(timeout);
    el.remove();
  };
}
