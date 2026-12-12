import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { renderChip } from './chip.js';
import {
  formatCount,
  formatPercent,
  formatRatioWithPercent,
  pluralWord
} from './format.js';
import { renderProgressBar } from './progressBar.js';

export function renderCardsTable({
  rows,
  columns = CONFIG.tableColumns.overviewCards,
  onOpenCard
}) {
  if (rows.length === 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'panel-empty-note';
    emptyNote.textContent = CONFIG.copy.allCompleteTitle;
    return emptyNote;
  }

  const wrap = document.createElement('div');
  wrap.className = 'cards-table-wrap';

  const table = document.createElement('table');
  table.className = 'cards-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');

  for (const col of columns) {
    const th = document.createElement('th');
    th.scope = 'col';
    const classes = [`col-${col.key}`];
    if (col.priority > 1) {
      classes.push('col-priority-low');
    }
    th.className = classes.join(' ');

    if (col.srOnly) {
      const srSpan = document.createElement('span');
      srSpan.className = 'sr-only';
      srSpan.textContent = col.label;
      th.appendChild(srSpan);
    } else {
      th.textContent = col.label;
    }
    headRow.appendChild(th);
  }

  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');

  for (const card of rows) {
    const tr = document.createElement('tr');

    for (const col of columns) {
      const td = document.createElement('td');
      const classes = [`cell-${col.key}`];
      if (col.priority > 1) {
        classes.push('col-priority-low');
      }
      td.className = classes.join(' ');

      if (col.key === 'card') {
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
        td.appendChild(cardMain);
      } else if (col.key === 'list') {
        td.appendChild(
          renderChip({
            text: card.listName,
            listIndex: card.listIndex
          })
        );
      } else if (col.key === 'progress') {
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

        td.appendChild(progressWrap);
      } else if (col.key === 'remaining') {
        const remainingCount = card.remaining ?? card.incomplete ?? 0;
        const pill = document.createElement('span');
        pill.className = 'remaining-pill';
        pill.textContent = formatCount(remainingCount);
        const itemWord = pluralWord(remainingCount, 'item', 'items');
        pill.setAttribute('aria-label', `${formatCount(remainingCount)} ${itemWord} remaining`);
        pill.title = `${formatCount(remainingCount)} ${itemWord} remaining`;
        td.appendChild(pill);
      } else if (col.key === 'action') {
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

        td.appendChild(openBtn);
      }

      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}
