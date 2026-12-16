import { CONFIG } from '../config.js';
import { sanitizeSettings } from './sanitize.js';

const STORAGE_VERSION = 1;

export function createTrelloSettingsAdapter(t) {
  const storageKey = CONFIG.settingsStorage.storageKey;

  return {
    load() {
      return Promise.resolve()
        .then(() => t.get('member', 'private', storageKey))
        .then((raw) => sanitizeSettings(raw));
    },
    save(partial) {
      const safePatch =
        partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {};

      return Promise.resolve()
        .then(() => t.get('member', 'private', storageKey))
        .then((existingRaw) => {
          const existingSanitized = sanitizeSettings(existingRaw);
          const merged = sanitizeSettings({
            ...existingSanitized,
            ...safePatch,
            v: STORAGE_VERSION
          });

          const payload = {
            v: STORAGE_VERSION,
            defaultView: merged.defaultView,
            autoRefresh: merged.autoRefresh
          };

          const jsonString = JSON.stringify(payload);
          return Promise.resolve()
            .then(() => t.set('member', 'private', storageKey, jsonString))
            .then(() => merged);
        });
    }
  };
}
