const modalRoot = document.getElementById('modal-root');

const style = document.createElement('style');
style.textContent = `
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 500;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    animation: backdropIn 0.2s ease;
  }

  @media (min-width: 481px) {
    .modal-backdrop {
      align-items: center;
    }
  }

  .modal-content {
    background: var(--bg-card);
    border-radius: var(--radius) var(--radius) 0 0;
    padding: 24px;
    width: 100%;
    max-width: 480px;
    max-height: 80vh;
    overflow-y: auto;
    animation: modalSlideUp 0.25s ease;
  }

  @media (min-width: 481px) {
    .modal-content {
      border-radius: var(--radius);
    }
  }

  .modal-title {
    font-size: 1.125rem;
    font-weight: 700;
    margin-bottom: 16px;
    color: var(--text-primary);
  }

  .modal-field {
    margin-bottom: 14px;
  }

  .modal-field label {
    display: block;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-secondary);
    margin-bottom: 6px;
  }

  .modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 20px;
  }

  .modal-actions .btn {
    flex: 1;
  }

  @keyframes backdropIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes modalSlideUp {
    from { transform: translateY(100px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
`;
document.head.appendChild(style);

export function openModal({ title, fields, onSubmit, submitLabel = 'Add' }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const content = document.createElement('div');
  content.className = 'modal-content';

  const titleEl = document.createElement('h2');
  titleEl.className = 'modal-title';
  titleEl.textContent = title;
  content.appendChild(titleEl);

  const inputs = {};

  fields.forEach((field) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'modal-field';

    const label = document.createElement('label');
    label.textContent = field.label;
    label.setAttribute('for', `modal-${field.name}`);
    wrapper.appendChild(label);

    const input = document.createElement('input');
    input.type = field.type || 'text';
    input.id = `modal-${field.name}`;
    input.placeholder = field.placeholder || '';
    if (field.value !== undefined) input.value = field.value;
    if (field.min !== undefined) input.min = field.min;
    if (field.step !== undefined) input.step = field.step;
    wrapper.appendChild(input);

    inputs[field.name] = input;
    content.appendChild(wrapper);
  });

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-secondary';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.onclick = close;

  const submitBtn = document.createElement('button');
  submitBtn.className = 'btn btn-primary';
  submitBtn.textContent = submitLabel;
  submitBtn.onclick = () => {
    const values = {};
    for (const [name, input] of Object.entries(inputs)) {
      values[name] = input.type === 'number' ? Number(input.value) : input.value;
    }
    if (onSubmit(values) !== false) {
      close();
    }
  };

  actions.appendChild(cancelBtn);
  actions.appendChild(submitBtn);
  content.appendChild(actions);

  backdrop.appendChild(content);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  modalRoot.appendChild(backdrop);

  const firstInput = content.querySelector('input');
  if (firstInput) setTimeout(() => firstInput.focus(), 50);

  function handleKeydown(e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter') submitBtn.click();
  }

  document.addEventListener('keydown', handleKeydown);

  function close() {
    document.removeEventListener('keydown', handleKeydown);
    backdrop.remove();
  }

  return close;
}
