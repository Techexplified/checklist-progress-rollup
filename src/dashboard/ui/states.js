import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';

export function renderLoadingState(view = 'overview') {
  const container = document.createElement('div');
  container.className = 'skeleton-dashboard';
  container.setAttribute('aria-busy', 'true');
  container.setAttribute('aria-label', 'Loading checklist progress');

  if (view === 'settings') {
    const settingsSk = document.createElement('div');
    settingsSk.className = 'skeleton-panel skeleton-panel--settings';
    container.appendChild(settingsSk);
    return container;
  }

  const statsGrid = document.createElement('div');
  statsGrid.className =
    view === 'overview' || view === 'by-list' || view === 'by-member'
      ? 'stats-grid'
      : 'stats-grid stats-grid--equal';
  for (let i = 0; i < 4; i += 1) {
    const sk = document.createElement('div');
    sk.className = 'skeleton-card';
    statsGrid.appendChild(sk);
  }
  container.appendChild(statsGrid);

  if (view === 'by-list') {
    const tableSk = document.createElement('div');
    tableSk.className = 'skeleton-panel skeleton-panel--table';
    container.appendChild(tableSk);

    const insightsSk = document.createElement('div');
    insightsSk.className = 'skeleton-panel skeleton-panel--insights';
    container.appendChild(insightsSk);
    return container;
  }

  if (view === 'by-member' || view === 'incomplete-work') {
    const toolbarSk = document.createElement('div');
    toolbarSk.className = 'skeleton-toolbar';
    container.appendChild(toolbarSk);

    const tableSk = document.createElement('div');
    tableSk.className = 'skeleton-panel skeleton-panel--table';
    container.appendChild(tableSk);

    const insightsSk = document.createElement('div');
    insightsSk.className = 'skeleton-panel skeleton-panel--insights';
    container.appendChild(insightsSk);
    return container;
  }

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

export function renderEmptyState({
  icon = 'clipboardCheck',
  title = CONFIG.copy.emptyTitle,
  description = CONFIG.copy.emptyDescription
} = {}) {
  const box = document.createElement('section');
  box.className = 'state-panel';

  box.appendChild(createIcon(icon, 'state-icon state-icon--muted'));

  const titleEl = document.createElement('h2');
  titleEl.className = 'state-title';
  titleEl.textContent = title;
  box.appendChild(titleEl);

  const desc = document.createElement('p');
  desc.className = 'state-desc';
  desc.textContent = description;
  box.appendChild(desc);

  return box;
}

export function renderNoListsState() {
  return renderEmptyState({
    icon: 'list',
    title: CONFIG.copy.noListsTitle,
    description: CONFIG.copy.noListsDescription
  });
}

export function renderNoMembersState() {
  return renderEmptyState({
    icon: 'users',
    title: CONFIG.copy.noMembersTitle,
    description: CONFIG.copy.noMembersDescription
  });
}

export function renderAllCompleteState() {
  return renderEmptyState({
    icon: 'checkCircle',
    title: CONFIG.copy.allCompleteTitle,
    description: CONFIG.copy.allCompleteDescription
  });
}

export function renderFilteredEmptyState({ onClear }) {
  const box = document.createElement('section');
  box.className = 'state-panel';

  box.appendChild(createIcon('search', 'state-icon state-icon--muted'));

  const titleEl = document.createElement('h2');
  titleEl.className = 'state-title';
  titleEl.textContent = CONFIG.copy.filteredEmptyTitle;
  box.appendChild(titleEl);

  const desc = document.createElement('p');
  desc.className = 'state-desc';
  desc.textContent = CONFIG.copy.filteredEmptyDescription;
  box.appendChild(desc);

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'clear-filters-btn';
  clearBtn.textContent = CONFIG.copy.clearFiltersLabel;
  clearBtn.addEventListener('click', () => {
    onClear();
  });
  box.appendChild(clearBtn);

  return box;
}

export function renderMetaNotice({ truncated, skippedCards } = {}) {
  const messages = [];
  if (skippedCards > 0) {
    messages.push(CONFIG.copy.notices.skippedCards);
  }
  if (truncated) {
    messages.push(CONFIG.copy.notices.truncated);
  }
  if (messages.length === 0) return null;

  const box = document.createElement('div');
  box.className = 'data-notice';
  box.setAttribute('role', 'status');

  for (const msg of messages) {
    const p = document.createElement('p');
    p.className = 'data-notice-text';
    p.textContent = msg;
    box.appendChild(p);
  }

  return box;
}

export function renderErrorState({ message, showRetry = true, onRetry }) {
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

  if (showRetry) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'retry-btn';
    retryBtn.textContent = CONFIG.copy.retryLabel;
    retryBtn.addEventListener('click', () => {
      onRetry();
    });
    box.appendChild(retryBtn);
  }

  return box;
}
