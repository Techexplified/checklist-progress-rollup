import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';

export function renderSettingsPanel({
  settings,
  saveStatus,
  isSignedOut = false,
  onChangeDefaultView,
  onToggleAutoRefresh,
  onRetrySave
}) {
  const container = document.createElement('div');
  container.className = 'settings-container';

  const panel = document.createElement('section');
  panel.className = 'panel settings-panel';
  panel.setAttribute('aria-label', CONFIG.views.settings.title);

  // Row 1: Default View
  const rowDefault = document.createElement('div');
  rowDefault.className = 'settings-row';

  const leftDefault = document.createElement('div');
  leftDefault.className = 'settings-row-info';
  leftDefault.appendChild(createIcon('barChart', 'settings-row-icon'));

  const textDefault = document.createElement('div');
  textDefault.className = 'settings-row-text';

  const titleDefault = document.createElement('label');
  titleDefault.className = 'settings-row-title';
  titleDefault.setAttribute('for', 'settings-default-view');
  titleDefault.textContent = CONFIG.copy.settings.defaultViewTitle;
  textDefault.appendChild(titleDefault);

  const descDefault = document.createElement('p');
  descDefault.className = 'settings-row-desc';
  descDefault.textContent = CONFIG.copy.settings.defaultViewDescription;
  textDefault.appendChild(descDefault);

  leftDefault.appendChild(textDefault);
  rowDefault.appendChild(leftDefault);

  const controlDefault = document.createElement('div');
  controlDefault.className = 'settings-row-control';

  const selectWrap = document.createElement('div');
  selectWrap.className = 'toolbar-select-wrap settings-select-wrap';

  const select = document.createElement('select');
  select.id = 'settings-default-view';
  select.className = 'toolbar-select settings-select';
  select.setAttribute('aria-label', CONFIG.copy.settings.defaultViewLabel);
  select.setAttribute('data-control-id', 'settings-default-view');

  const defaultOptions = CONFIG.navItems.filter((item) => item.selectableAsDefault);
  for (const item of defaultOptions) {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = item.label;
    if (item.id === settings.defaultView) {
      opt.selected = true;
    }
    select.appendChild(opt);
  }

  select.addEventListener('change', () => {
    onChangeDefaultView(select.value);
  });

  selectWrap.appendChild(select);
  selectWrap.appendChild(createIcon('chevronDown', 'toolbar-select-chevron'));
  controlDefault.appendChild(selectWrap);
  rowDefault.appendChild(controlDefault);

  panel.appendChild(rowDefault);

  // Row 2: Auto Refresh
  const rowRefresh = document.createElement('div');
  rowRefresh.className = 'settings-row';

  const leftRefresh = document.createElement('div');
  leftRefresh.className = 'settings-row-info';
  leftRefresh.appendChild(createIcon('refresh', 'settings-row-icon'));

  const textRefresh = document.createElement('div');
  textRefresh.className = 'settings-row-text';

  const titleRefresh = document.createElement('span');
  titleRefresh.id = 'settings-auto-refresh-label';
  titleRefresh.className = 'settings-row-title';
  titleRefresh.textContent = CONFIG.copy.settings.autoRefreshTitle;
  textRefresh.appendChild(titleRefresh);

  const descRefresh = document.createElement('p');
  descRefresh.className = 'settings-row-desc';
  descRefresh.textContent = CONFIG.copy.settings.autoRefreshDescription;
  textRefresh.appendChild(descRefresh);

  if (!settings.autoRefresh) {
    const offHint = document.createElement('p');
    offHint.className = 'settings-row-hint';
    offHint.textContent = CONFIG.copy.settings.autoRefreshOffHint;
    textRefresh.appendChild(offHint);
  }

  leftRefresh.appendChild(textRefresh);
  rowRefresh.appendChild(leftRefresh);

  const controlRefresh = document.createElement('div');
  controlRefresh.className = 'settings-row-control';

  const isOn = Boolean(settings.autoRefresh);
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = isOn ? 'toggle-switch is-on' : 'toggle-switch';
  toggleBtn.setAttribute('role', 'switch');
  toggleBtn.setAttribute('aria-checked', isOn ? 'true' : 'false');
  toggleBtn.setAttribute('aria-labelledby', 'settings-auto-refresh-label');
  toggleBtn.setAttribute('data-control-id', 'settings-auto-refresh');

  const thumb = document.createElement('span');
  thumb.className = 'toggle-switch-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  toggleBtn.appendChild(thumb);

  toggleBtn.addEventListener('click', () => {
    onToggleAutoRefresh(!isOn);
  });

  controlRefresh.appendChild(toggleBtn);
  rowRefresh.appendChild(controlRefresh);

  panel.appendChild(rowRefresh);
  container.appendChild(panel);

  if (isSignedOut) {
    const signInNote = document.createElement('p');
    signInNote.className = 'settings-signin-note';
    signInNote.textContent = CONFIG.copy.settings.signInNotice;
    container.appendChild(signInNote);
  }

  // Inline save status next to/below panel (aria-live)
  const statusBar = document.createElement('div');
  statusBar.className = 'settings-save-status';
  statusBar.setAttribute('aria-live', 'polite');
  statusBar.setAttribute('aria-atomic', 'true');

  if (saveStatus === 'saved') {
    const savedMsg = document.createElement('span');
    savedMsg.className = 'settings-status-saved';
    savedMsg.textContent = CONFIG.copy.settings.saved;
    statusBar.appendChild(savedMsg);
  } else if (saveStatus === 'error') {
    const errMsg = document.createElement('span');
    errMsg.className = 'settings-status-error';
    errMsg.textContent = CONFIG.copy.settings.saveError;
    statusBar.appendChild(errMsg);

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'settings-retry-btn';
    retryBtn.textContent = CONFIG.copy.retryLabel;
    retryBtn.addEventListener('click', () => {
      onRetrySave();
    });
    statusBar.appendChild(retryBtn);
  }

  container.appendChild(statusBar);
  return container;
}
