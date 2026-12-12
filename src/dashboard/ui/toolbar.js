import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';

export function renderToolbar({
  searchControlId,
  searchValue,
  searchPlaceholder,
  searchLabel,
  onSearchChange,
  selects = [],
  sortControl
}) {
  const bar = document.createElement('div');
  bar.className = 'toolbar';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'toolbar-search';
  searchWrap.appendChild(createIcon('search', 'toolbar-search-icon'));

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'toolbar-search-input';
  input.placeholder = searchPlaceholder;
  input.setAttribute('aria-label', searchLabel);
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('data-control-id', searchControlId);
  input.value = searchValue || '';

  let debounceTimer = null;
  input.addEventListener('input', () => {
    const nextVal = input.value;
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
    }
    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      onSearchChange(nextVal);
    }, CONFIG.searchDebounceMs);
  });

  searchWrap.appendChild(input);
  bar.appendChild(searchWrap);

  const controlsGroup = document.createElement('div');
  controlsGroup.className = 'toolbar-controls';

  for (const selCfg of selects) {
    const selectWrap = document.createElement('div');
    selectWrap.className = 'toolbar-select-wrap';

    const select = document.createElement('select');
    select.className = 'toolbar-select';
    select.setAttribute('aria-label', selCfg.ariaLabel);
    select.setAttribute('data-control-id', selCfg.controlId);

    for (const opt of selCfg.options) {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      if (opt.value === selCfg.value) {
        optionEl.selected = true;
      }
      select.appendChild(optionEl);
    }

    select.addEventListener('change', () => {
      selCfg.onChange(select.value);
    });

    selectWrap.appendChild(select);
    selectWrap.appendChild(createIcon('chevronDown', 'toolbar-select-chevron'));
    controlsGroup.appendChild(selectWrap);
  }

  if (sortControl) {
    const sortWrap = document.createElement('div');
    sortWrap.className = 'toolbar-sort-wrap';

    const labelEl = document.createElement('label');
    labelEl.className = 'toolbar-sort-label';
    labelEl.setAttribute('for', sortControl.selectId);
    labelEl.textContent = CONFIG.copy.sortByPrefix;
    sortWrap.appendChild(labelEl);

    const select = document.createElement('select');
    select.id = sortControl.selectId;
    select.className = 'toolbar-sort-select';
    select.setAttribute('aria-label', sortControl.ariaLabel);
    select.setAttribute('data-control-id', sortControl.controlId);

    for (const opt of sortControl.options) {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      if (opt.value === sortControl.value) {
        optionEl.selected = true;
      }
      select.appendChild(optionEl);
    }

    select.addEventListener('change', () => {
      sortControl.onChange(select.value);
    });

    sortWrap.appendChild(select);
    sortWrap.appendChild(createIcon('chevronDown', 'toolbar-select-chevron'));
    controlsGroup.appendChild(sortWrap);
  }

  if (controlsGroup.childNodes.length > 0) {
    bar.appendChild(controlsGroup);
  }

  return bar;
}
