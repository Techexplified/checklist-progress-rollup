import { CONFIG } from '../config.js';
import { sanitizeSettings } from './sanitize.js';

const STORAGE_VERSION = 1;
const MAX_JSON_LENGTH = 4096;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function parseExistingRecord(raw) {
  if (typeof raw === 'string') {
    if (raw.length === 0 || raw.length > MAX_JSON_LENGTH) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw;
  }
  return {};
}

function copySafeOwnKeys(source) {
  const out = {};
  for (const key of Object.keys(source)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    out[key] = source[key];
  }
  return out;
}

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
          const existingObj = parseExistingRecord(existingRaw);
          const mergedSanitized = sanitizeSettings({
            ...sanitizeSettings(existingObj),
            ...safePatch
          });

          const compactPayload = {
            v: STORAGE_VERSION,
            defaultView: mergedSanitized.defaultView,
            autoRefresh: mergedSanitized.autoRefresh
          };

          const mergedPayload = {
            ...copySafeOwnKeys(existingObj),
            ...compactPayload
          };

          let jsonString = JSON.stringify(mergedPayload);
          if (jsonString.length >= MAX_JSON_LENGTH) {
            jsonString = JSON.stringify(compactPayload);
          }

          return Promise.resolve()
            .then(() => t.set('member', 'private', storageKey, jsonString))
            .then(() => mergedSanitized);
        });
    }
  };
}
