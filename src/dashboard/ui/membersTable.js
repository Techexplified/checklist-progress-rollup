import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { renderAvatar } from './avatar.js';
import {
  formatCount,
  formatPercent,
  formatRatio,
  formatTemplate,
  pluralWord
} from './format.js';
import { renderProgressBar } from './progressBar.js';

export function renderMembersTable({ rows, onSelectMember }) {
  const columns = CONFIG.tableColumns.byMember;

  const wrap = document.createElement('div');
  wrap.className = 'table-panel-wrap';

  const table = document.createElement('table');
  table.className = 'data-table members-table';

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

  for (const member of rows) {
    const hasRemaining = member.remaining > 0;
    const tr = document.createElement('tr');
    tr.className = hasRemaining
      ? 'member-table-row'
      : 'member-table-row is-row-disabled';
    if (hasRemaining) {
      tr.addEventListener('click', (event) => {
        if (event.target.closest('button')) return;
        onSelectMember(member.id);
      });
    }

    for (const col of columns) {
      const td = document.createElement('td');
      const classes = [`cell-${col.key}`];
      if (col.priority > 1) {
        classes.push('col-priority-low');
      }
      td.className = classes.join(' ');

      if (col.key === 'member') {
        const cellMain = document.createElement('div');
        cellMain.className = 'member-table-identity';
        cellMain.appendChild(
          renderAvatar({
            id: member.id,
            fullName: member.fullName,
            initials: member.initials
          })
        );

        const infoWrap = document.createElement('div');
        infoWrap.className = 'member-table-info';

        const nameEl = document.createElement('span');
        nameEl.className = 'member-table-name';
        nameEl.textContent = member.fullName;
        nameEl.title = member.fullName;
        infoWrap.appendChild(nameEl);

        const mobileMeta = document.createElement('span');
        mobileMeta.className = 'cell-mobile-meta';
        const cardWord = pluralWord(member.assignedCards, 'card', 'cards');
        mobileMeta.textContent = `${formatCount(member.assignedCards)} ${cardWord} · ${formatRatio(member.completed, member.total)}`;
        infoWrap.appendChild(mobileMeta);

        cellMain.appendChild(infoWrap);
        td.appendChild(cellMain);
      } else if (col.key === 'assignedCards') {
        td.textContent = formatCount(member.assignedCards);
      } else if (col.key === 'totalItems') {
        td.textContent = formatCount(member.total);
      } else if (col.key === 'completed') {
        td.textContent = formatCount(member.completed);
      } else if (col.key === 'remaining') {
        td.textContent = formatCount(member.remaining);
      } else if (col.key === 'progress') {
        const pctText = formatPercent(member.percent);
        const progressWrap = document.createElement('div');
        progressWrap.className = 'member-table-progress';

        const barWrap = document.createElement('div');
        barWrap.className = 'member-table-bar';
        barWrap.appendChild(
          renderProgressBar({
            percent: member.percent,
            label: `${member.fullName} progress: ${pctText}`
          })
        );
        progressWrap.appendChild(barWrap);

        const pctEl = document.createElement('span');
        pctEl.className = 'member-table-pct';
        pctEl.textContent = pctText;
        progressWrap.appendChild(pctEl);

        td.appendChild(progressWrap);
      } else if (col.key === 'action') {
        const btn = document.createElement('button');
        btn.type = 'button';
        const label = formatTemplate(CONFIG.copy.viewIncompleteForMemberLabel, {
          name: member.fullName
        });
        btn.setAttribute('aria-label', label);
        if (hasRemaining) {
          btn.className = 'row-chevron-btn';
          btn.title = label;
          btn.addEventListener('click', () => {
            onSelectMember(member.id);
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
