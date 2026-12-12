import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';
import { formatCount, formatTemplate } from './format.js';

export function renderPager({
  page,
  totalPages,
  startIndex,
  endIndex,
  totalRows,
  pageSize = CONFIG.pageSize,
  onPageChange
}) {
  if (totalRows <= pageSize) {
    return null;
  }

  const nav = document.createElement('nav');
  nav.className = 'pager';
  nav.setAttribute('aria-label', 'Table pagination');

  const summary = document.createElement('span');
  summary.className = 'pager-summary';
  summary.textContent = formatTemplate(CONFIG.copy.pagerSummary, {
    start: formatCount(startIndex),
    end: formatCount(endIndex),
    total: formatCount(totalRows)
  });
  nav.appendChild(summary);

  const buttons = document.createElement('div');
  buttons.className = 'pager-buttons';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'pager-btn';
  prevBtn.disabled = page <= 1;
  prevBtn.appendChild(createIcon('chevronLeft', 'pager-btn-icon'));
  const prevLabel = document.createElement('span');
  prevLabel.textContent = CONFIG.copy.pagerPrevious;
  prevBtn.appendChild(prevLabel);
  prevBtn.addEventListener('click', () => {
    if (page > 1) {
      onPageChange(page - 1);
    }
  });
  buttons.appendChild(prevBtn);

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'pager-btn';
  nextBtn.disabled = page >= totalPages;
  const nextLabel = document.createElement('span');
  nextLabel.textContent = CONFIG.copy.pagerNext;
  nextBtn.appendChild(nextLabel);
  nextBtn.appendChild(createIcon('chevronRight', 'pager-btn-icon'));
  nextBtn.addEventListener('click', () => {
    if (page < totalPages) {
      onPageChange(page + 1);
    }
  });
  buttons.appendChild(nextBtn);

  nav.appendChild(buttons);
  return nav;
}
