import { createIcon } from '../icons.js';
import { renderProgressBar } from './progressBar.js';

export function renderStatCard({ label, value, icon, variant, progressPercent }) {
  const card = document.createElement('article');
  card.className = `stat-card stat-card--${variant}`;

  const top = document.createElement('div');
  top.className = 'stat-card-top';

  const iconWrap = createIcon(icon, `stat-card-icon stat-card-icon--${variant}`);
  top.appendChild(iconWrap);

  const textWrap = document.createElement('div');
  textWrap.className = 'stat-card-text';

  const labelEl = document.createElement('span');
  labelEl.className = 'stat-card-label';
  labelEl.textContent = label;
  textWrap.appendChild(labelEl);

  const valueEl = document.createElement('span');
  valueEl.className = 'stat-card-value';
  valueEl.textContent = String(value);
  textWrap.appendChild(valueEl);

  top.appendChild(textWrap);
  card.appendChild(top);

  if (typeof progressPercent === 'number') {
    const barWrap = document.createElement('div');
    barWrap.className = 'stat-card-progress';
    barWrap.appendChild(
      renderProgressBar({
        percent: progressPercent,
        label: `${label}: ${progressPercent}%`
      })
    );
    card.appendChild(barWrap);
  }

  return card;
}
