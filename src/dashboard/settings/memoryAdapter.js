import { getDefaultSettings, sanitizeSettings } from './sanitize.js';

export function createMemorySettingsAdapter() {
  let current = getDefaultSettings();

  return {
    load() {
      return Promise.resolve({ ...current });
    },
    save(partial) {
      const next = sanitizeSettings({
        ...current,
        ...(partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {})
      });
      current = next;
      return Promise.resolve({ ...current });
    }
  };
}
