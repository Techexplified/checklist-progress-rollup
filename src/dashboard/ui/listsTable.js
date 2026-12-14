import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { renderChip } from './chip.js';
import {
  formatCount,
  formatPercent,
  formatTemplate,
  pluralWord
} from './format.js';
import { renderProgressBar } from './progressBar.js';

export function renderListsTable({ rows, onSelectList }) {
  const columns = CONFIG.tableColumns.byList;

  const wrap = document.createElement('div');
  wrap.className = 'table-panel-wrap';

  const table = document.createElement('table');
  table.className = 'data-table lists-table';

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

  for (const listRow of rows) {
    const hasRemaining = listRow.remaining > 0;
    const tr = document.createElement('tr');
    tr.className = hasRemaining
      ? 'list-table-row'
      : 'list-table-row is-row-disabled';

    if (hasRemaining) {
      tr.addEventListener('click', (event) => {
        if (event.target.closest('button')) return;
        onSelectList(listRow.id);
      });
    }

    for (const col of columns) {
      const td = document.createElement('td');
      const classes = [`cell-${col.key}`];
      if (col.priority > 1) {
        classes.push('col-priority-low');
      }
      td.className = classes.join(' ');

      if (col.key === 'list') {
        const cellMain = document.createElement('div');
        cellMain.className = 'list-table-cell';
        cellMain.appendChild(
          renderChip({
            text: listRow.name,
            listIndex: listRow.listIndex
          })
        );

        const mobileMeta = document.createElement('span');
        mobileMeta.className = 'cell-mobile-meta';
        const cardWord = pluralWord(listRow.cards, 'card', 'cards');
        mobileMeta.textContent = `${formatCount(listRow.done)} of ${formatCount(listRow.total)} items, ${formatCount(listRow.cards)} ${cardWord}`;
        cellMain.appendChild(mobileMeta);

        td.appendChild(cellMain);
      } else if (col.key === 'cards') {
        td.textContent = formatCount(listRow.cards);
      } else if (col.key === 'totalItems') {
        td.textContent = formatCount(listRow.total);
      } else if (col.key === 'completed') {
        td.textContent = formatCount(listRow.done);
      } else if (col.key === 'remaining') {
        td.textContent = formatCount(listRow.remaining);
      } else if (col.key === 'progress') {
        const hasItems = listRow.total > 0;
        const pctLabel = hasItems
          ? formatPercent(listRow.percent)
          : CONFIG.copy.naLabel;
        const progressWrap = document.createElement('div');
        progressWrap.className = 'list-table-progress';

        const barWrap = document.createElement('div');
        barWrap.className = 'list-table-bar';
        barWrap.appendChild(
          renderProgressBar({
            percent: hasItems ? listRow.percent : 0,
            label: hasItems
              ? `${listRow.name} progress: ${pctLabel}`
              : `${listRow.name}: ${CONFIG.copy.noChecklistItemsLabel}`,
            valueText: hasItems ? '' : CONFIG.copy.noChecklistItemsLabel
          })
        );
        progressWrap.appendChild(barWrap);

        const pctEl = document.createElement('span');
        pctEl.className = hasItems ? 'list-table-pct' : 'list-table-pct is-na';
        pctEl.textContent = pctLabel;
        progressWrap.appendChild(pctEl);

        td.appendChild(progressWrap);
      } else if (col.key === 'action') {
        const btn = document.createElement('button');
        btn.type = 'button';
        const label = formatTemplate(CONFIG.copy.viewIncompleteInListLabel, {
          list: listRow.name
        });
        btn.setAttribute('aria-label', label);
        if (hasRemaining) {
          btn.className = 'row-chevron-btn';
          btn.title = label;
          btn.addEventListener('click', () => {
            onSelectList(listRow.id);
          });
        } else {
          btn.className = 'row-chevron-btn is-disabled';
          btn.disabled = true;
          btn.setAttribute('aria-disabled', 'true');
          btn.title = CONFIG.copy.noIncompleteItemsTitle;
        }
        btn.appendChild(createIcon('chevronRight', 'row-chevron-icon'));
        td.appendChild(btn);
      }

      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}
