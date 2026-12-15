import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { formatTemplate } from './format.js';

function formatUpdatedTime(timestamp) {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit'
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function renderHeader({
  title,
  subtitle,
  titleIcon,
  boardName,
  isRefreshing,
  isLoading,
  lastUpdated,
  autoRefreshError,
  onRefresh
}) {
  const header = document.createElement('header');
  header.className = 'dashboard-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'header-title-group';

  const titleRow = document.createElement('div');
  titleRow.className = 'header-title-row';
  if (titleIcon) {
    titleRow.appendChild(createIcon(titleIcon, 'header-title-icon'));
  }

  const h1 = document.createElement('h1');
  h1.className = 'header-title';
  h1.textContent = title;
  titleRow.appendChild(h1);
  titleGroup.appendChild(titleRow);

  const sub = document.createElement('p');
  sub.className = 'header-subtitle';
  sub.textContent = subtitle;
  titleGroup.appendChild(sub);

  header.appendChild(titleGroup);

  const actions = document.createElement('div');
  actions.className = 'header-actions';

  if (import.meta.env.VITE_ENABLE_STUBS === 'true') {
    const stubChip = document.createElement('span');
    stubChip.className = 'stub-chip';
    stubChip.textContent = 'Sample data';
    actions.appendChild(stubChip);
  }

  if (boardName) {
    const boardBadge = document.createElement('div');
    boardBadge.className = 'board-badge';
    boardBadge.title = boardName;
    boardBadge.appendChild(createIcon('board', 'board-badge-icon'));

    const boardLabel = document.createElement('span');
    boardLabel.className = 'board-badge-name';
    boardLabel.textContent = boardName;
    boardLabel.title = boardName;
    boardBadge.appendChild(boardLabel);

    actions.appendChild(boardBadge);
  }

  if (autoRefreshError) {
    const errSpan = document.createElement('span');
    errSpan.className = 'header-refresh-error';
    errSpan.setAttribute('role', 'status');
    errSpan.textContent = autoRefreshError;
    actions.appendChild(errSpan);
  } else if (lastUpdated) {
    const timeText = formatUpdatedTime(lastUpdated);
    if (timeText) {
      const updatedSpan = document.createElement('span');
      updatedSpan.className = 'header-updated-at';
      updatedSpan.textContent = formatTemplate(CONFIG.copy.updatedAtLabel, {
        time: timeText
      });
      actions.appendChild(updatedSpan);
    }
  }

  const busy = Boolean(isRefreshing || isLoading);
  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.className = busy ? 'refresh-btn is-spinning' : 'refresh-btn';
  refreshBtn.setAttribute('aria-label', CONFIG.copy.refreshLabel);
  refreshBtn.title = CONFIG.copy.refreshLabel;
  refreshBtn.disabled = busy;
  if (busy) {
    refreshBtn.setAttribute('aria-busy', 'true');
  }
  refreshBtn.appendChild(createIcon('refresh', 'refresh-icon'));
  refreshBtn.addEventListener('click', () => {
    onRefresh();
  });

  actions.appendChild(refreshBtn);
  header.appendChild(actions);

  return header;
}
