import { renderAvatar } from './avatar.js';
import { formatPercent, formatRatio } from './format.js';
import { renderProgressBar } from './progressBar.js';

export function renderMemberRow(member) {
  const row = document.createElement('li');
  row.className = 'member-row';

  const identity = document.createElement('div');
  identity.className = 'member-identity';
  identity.appendChild(
    renderAvatar({
      id: member.id,
      fullName: member.fullName,
      initials: member.initials
    })
  );

  const nameEl = document.createElement('span');
  nameEl.className = 'member-name';
  nameEl.textContent = member.fullName;
  nameEl.title = member.fullName;
  identity.appendChild(nameEl);

  row.appendChild(identity);

  const pctText = formatPercent(member.percent);
  const pctEl = document.createElement('span');
  pctEl.className = 'member-pct';
  pctEl.textContent = pctText;
  row.appendChild(pctEl);

  const barWrap = document.createElement('div');
  barWrap.className = 'member-bar';
  barWrap.appendChild(
    renderProgressBar({
      percent: member.percent,
      label: `${member.fullName} progress: ${pctText}`
    })
  );
  row.appendChild(barWrap);

  const countEl = document.createElement('span');
  countEl.className = 'member-count';
  countEl.textContent = formatRatio(member.completed, member.total);
  row.appendChild(countEl);

  return row;
}
