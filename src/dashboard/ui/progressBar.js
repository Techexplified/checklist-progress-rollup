export function renderProgressBar({ percent, label }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));

  const track = document.createElement('div');
  track.className = 'progress-track';
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  track.setAttribute('aria-valuenow', String(clamped));
  track.setAttribute('aria-label', label);

  const fill = document.createElement('div');
  fill.className = `progress-fill pb-w-${clamped}`;
  track.appendChild(fill);

  return track;
}
