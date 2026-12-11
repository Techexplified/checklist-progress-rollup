import { clampPercent, formatPercent } from './format.js';

export function renderProgressBar({ percent, label }) {
  const clamped = clampPercent(percent);
  const safeLabel = label || `Progress: ${formatPercent(clamped)}`;

  const track = document.createElement('div');
  track.className = 'progress-track';
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  track.setAttribute('aria-valuenow', String(clamped));
  track.setAttribute('aria-label', safeLabel);

  const fill = document.createElement('div');
  fill.className = `progress-fill pb-w-${clamped}`;
  track.appendChild(fill);

  return track;
}
