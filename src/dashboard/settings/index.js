import { getTrello } from '../../trello/client.js';
import { CONFIG } from '../config.js';
import { createMemorySettingsAdapter } from './memoryAdapter.js';
import { getDefaultSettings, sanitizeSettings } from './sanitize.js';
import { createTrelloSettingsAdapter } from './trelloAdapter.js';

export { getDefaultSettings, sanitizeSettings };

export function createSettingsStore() {
  let memoryAdapter = null;

  function resolveAdapter() {
    const t = getTrello();
    if (t) {
      return createTrelloSettingsAdapter(t);
    }
    if (!memoryAdapter) {
      memoryAdapter = createMemorySettingsAdapter();
    }
    return memoryAdapter;
  }

  function load() {
    const adapter = resolveAdapter();
    const timeoutMs = CONFIG.settingsStorage.loadTimeoutMs;

    return new Promise((resolve) => {
      let settled = false;
      const timerId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(getDefaultSettings());
      }, timeoutMs);

      adapter
        .load()
        .then((settings) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timerId);
          resolve(sanitizeSettings(settings));
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timerId);
          resolve(getDefaultSettings());
        });
    });
  }

  function save(partial) {
    const adapter = resolveAdapter();
    return adapter.save(partial).then((saved) => sanitizeSettings(saved));
  }

  return {
    load,
    save
  };
}
