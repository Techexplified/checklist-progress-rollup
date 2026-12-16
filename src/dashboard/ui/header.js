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
  isBackgroundRefreshing,
  lastUpdated,
  backgroundRefreshFailed,
  onRetryRefresh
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

  // Status slot to the left of the board name
  if (isBackgroundRefreshing) {
    const updatingSpan = document.createElement('span');
    updatingSpan.className = 'header-status-muted';
    updatingSpan.textContent = CONFIG.copy.statusUpdating;
    actions.appendChild(updatingSpan);
  } else if (backgroundRefreshFailed) {
    const errWrap = document.createElement('div');
    errWrap.className = 'header-refresh-error';
    errWrap.setAttribute('role', 'status');
    errWrap.setAttribute('aria-live', 'polite');

    const errText = document.createElement('span');
    errText.textContent = CONFIG.copy.statusUpdateFailed;
    errWrap.appendChild(errText);

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'header-retry-btn';
    retryBtn.textContent = CONFIG.copy.retryLabel;
    retryBtn.addEventListener('click', () => {
      onRetryRefresh();
    });
    errWrap.appendChild(retryBtn);

    actions.appendChild(errWrap);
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

  header.appendChild(actions);
  return header;
}
