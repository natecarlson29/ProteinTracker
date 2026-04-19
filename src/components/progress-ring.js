export function createProgressRing(container, { current = 0, goal = 150 } = {}) {
  const size = 180;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const wrapper = document.createElement('div');
  wrapper.className = 'progress-ring-wrapper';

  const pct = goal > 0 ? Math.min(current / goal, 1) : 0;
  const offset = circumference * (1 - pct);

  let color = 'var(--accent)';
  if (current >= goal) color = 'var(--success)';
  else if (current >= goal * 0.8) color = 'var(--warning)';

  wrapper.innerHTML = `
    <svg class="progress-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle
        class="progress-ring-bg"
        cx="${size / 2}" cy="${size / 2}" r="${radius}"
        fill="none" stroke="var(--border)" stroke-width="${strokeWidth}"
      />
      <circle
        class="progress-ring-fill"
        cx="${size / 2}" cy="${size / 2}" r="${radius}"
        fill="none" stroke="${color}" stroke-width="${strokeWidth}"
        stroke-linecap="round"
        stroke-dasharray="${circumference}"
        stroke-dashoffset="${offset}"
        transform="rotate(-90 ${size / 2} ${size / 2})"
      />
    </svg>
    <div class="progress-ring-text">
      <span class="progress-ring-value">${current}g</span>
      <span class="progress-ring-label">of ${goal}g</span>
    </div>
  `;

  container.appendChild(wrapper);

  return {
    update(newCurrent, newGoal) {
      const p = newGoal > 0 ? Math.min(newCurrent / newGoal, 1) : 0;
      const off = circumference * (1 - p);

      let c = 'var(--accent)';
      if (newCurrent >= newGoal) c = 'var(--success)';
      else if (newCurrent >= newGoal * 0.8) c = 'var(--warning)';

      const fill = wrapper.querySelector('.progress-ring-fill');
      fill.style.strokeDashoffset = off;
      fill.style.stroke = c;

      wrapper.querySelector('.progress-ring-value').textContent = `${newCurrent}g`;
      wrapper.querySelector('.progress-ring-label').textContent = `of ${newGoal}g`;
    },
  };
}

const style = document.createElement('style');
style.textContent = `
  .progress-ring-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 16px auto;
  }

  .progress-ring-fill {
    transition: stroke-dashoffset 0.6s ease, stroke 0.3s ease;
  }

  .progress-ring-text {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .progress-ring-value {
    font-size: 2rem;
    font-weight: 800;
    color: var(--text-primary);
    line-height: 1;
  }

  .progress-ring-label {
    font-size: 0.8125rem;
    color: var(--text-secondary);
  }
`;
document.head.appendChild(style);
