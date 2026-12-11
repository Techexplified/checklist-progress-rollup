import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { renderChip } from './chip.js';
import { formatPercent, formatRatioWithPercent } from './format.js';
import { renderProgressBar } from './progressBar.js';

export function renderCardsTable({ rows, onOpenCard }) {
  if (rows.length === 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'panel-empty-note';
    emptyNote.textContent = 'All checklist items across open cards are complete.';
    return emptyNote;
  }

  const wrap = document.createElement('div');
  wrap.className = 'cards-table-wrap';

  const table = document.createElement('table');
  table.className = 'cards-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');

  const thCard = document.createElement('th');
  thCard.scope = 'col';
  thCard.textContent = CONFIG.copy.tableColCard;
  headRow.appendChild(thCard);

  const thList = document.createElement('th');
  thList.scope = 'col';
  thList.className = 'col-list-desktop';
  thList.textContent = CONFIG.copy.tableColList;
  headRow.appendChild(thList);

  const thProgress = document.createElement('th');
  thProgress.scope = 'col';
  thProgress.textContent = CONFIG.copy.tableColProgress;
  headRow.appendChild(thProgress);

  const thAction = document.createElement('th');
  thAction.scope = 'col';
  const srAction = document.createElement('span');
  srAction.className = 'sr-only';
  srAction.textContent = CONFIG.copy.tableColAction;
  thAction.appendChild(srAction);
  headRow.appendChild(thAction);

  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');

  for (const card of rows) {
    const tr = document.createElement('tr');

    // Card cell (includes mobile list chip underneath)
    const tdCard = document.createElement('td');
    tdCard.className = 'cell-card';

    const cardMain = document.createElement('div');
    cardMain.className = 'card-cell-main';
    cardMain.appendChild(createIcon('card', 'card-row-icon'));

    const cardInfo = document.createElement('div');
    cardInfo.className = 'card-cell-info';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'card-name';
    nameSpan.textContent = card.name;
    nameSpan.title = card.name;
    cardInfo.appendChild(nameSpan);

    const mobileChipWrap = document.createElement('div');
    mobileChipWrap.className = 'card-mobile-chip';
    mobileChipWrap.appendChild(
      renderChip({
        text: card.listName,
        listIndex: card.listIndex
      })
    );
    cardInfo.appendChild(mobileChipWrap);

    cardMain.appendChild(cardInfo);
    tdCard.appendChild(cardMain);
    tr.appendChild(tdCard);

    // Desktop List column
    const tdList = document.createElement('td');
    tdList.className = 'cell-list col-list-desktop';
    tdList.appendChild(
      renderChip({
        text: card.listName,
        listIndex: card.listIndex
      })
    );
    tr.appendChild(tdList);

    // Checklist Progress column
    const tdProgress = document.createElement('td');
    tdProgress.className = 'cell-progress';

    const progressWrap = document.createElement('div');
    progressWrap.className = 'table-progress-wrap';

    const progressText = document.createElement('span');
    progressText.className = 'table-progress-text';
    progressText.textContent = formatRatioWithPercent(
      card.completed,
      card.total,
      card.percent
    );
    progressWrap.appendChild(progressText);

    const barWrap = document.createElement('div');
    barWrap.className = 'table-progress-bar';
    barWrap.appendChild(
      renderProgressBar({
        percent: card.percent,
        label: `${card.name} checklist progress: ${formatPercent(card.percent)}`
      })
    );
    progressWrap.appendChild(barWrap);

    tdProgress.appendChild(progressWrap);
    tr.appendChild(tdProgress);

    // Action column
    const tdAction = document.createElement('td');
    tdAction.className = 'cell-action';

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'open-trello-btn';
    openBtn.setAttribute('aria-label', `${CONFIG.copy.openInTrelloLabel}: ${card.name}`);
    openBtn.title = CONFIG.copy.openInTrelloLabel;
    openBtn.appendChild(createIcon('externalLink', 'open-trello-icon'));

    const btnLabel = document.createElement('span');
    btnLabel.className = 'open-trello-label';
    btnLabel.textContent = CONFIG.copy.openInTrelloLabel;
    openBtn.appendChild(btnLabel);

    openBtn.addEventListener('click', () => {
      onOpenCard(card.id);
    });

    tdAction.appendChild(openBtn);
    tr.appendChild(tdAction);

    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}
