import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';

export function renderLoadingState() {
  const container = document.createElement('div');
  container.className = 'skeleton-dashboard';
  container.setAttribute('aria-busy', 'true');
  container.setAttribute('aria-label', 'Loading checklist progress');

  const statsGrid = document.createElement('div');
  statsGrid.className = 'stats-grid';
  for (let i = 0; i < 4; i += 1) {
    const sk = document.createElement('div');
    sk.className = 'skeleton-card';
    statsGrid.appendChild(sk);
  }
  container.appendChild(statsGrid);

  const midGrid = document.createElement('div');
  midGrid.className = 'mid-panels-grid';
  for (let i = 0; i < 2; i += 1) {
    const skPanel = document.createElement('div');
    skPanel.className = 'skeleton-panel';
    midGrid.appendChild(skPanel);
  }
  container.appendChild(midGrid);

  const bottomPanel = document.createElement('div');
  bottomPanel.className = 'skeleton-panel skeleton-panel--wide';
  container.appendChild(bottomPanel);

  return container;
}

export function renderEmptyState() {
  const box = document.createElement('section');
  box.className = 'state-panel';

  box.appendChild(createIcon('clipboardCheck', 'state-icon state-icon--muted'));

  const title = document.createElement('h2');
  title.className = 'state-title';
  title.textContent = CONFIG.copy.emptyTitle;
  box.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'state-desc';
  desc.textContent = CONFIG.copy.emptyDescription;
  box.appendChild(desc);

  return box;
}

export function renderErrorState({ message, onRetry }) {
  const box = document.createElement('section');
  box.className = 'state-panel state-panel--error';
  box.setAttribute('role', 'alert');

  box.appendChild(createIcon('alertTriangle', 'state-icon state-icon--error'));

  const title = document.createElement('h2');
  title.className = 'state-title';
  title.textContent = CONFIG.copy.errorTitle;
  box.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'state-desc';
  desc.textContent = message || CONFIG.copy.errorFallback;
  box.appendChild(desc);

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'retry-btn';
  retryBtn.textContent = CONFIG.copy.retryLabel;
  retryBtn.addEventListener('click', () => {
    onRetry();
  });
  box.appendChild(retryBtn);

  return box;
}

export function renderComingSoonState({ viewLabel }) {
  const box = document.createElement('section');
  box.className = 'state-panel';

  box.appendChild(createIcon('settings', 'state-icon state-icon--muted'));

  const title = document.createElement('h2');
  title.className = 'state-title';
  title.textContent = viewLabel ? `${viewLabel}: ${CONFIG.copy.comingSoonTitle}` : CONFIG.copy.comingSoonTitle;
  box.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'state-desc';
  desc.textContent = CONFIG.copy.comingSoonDescription;
  box.appendChild(desc);

  return box;
}
