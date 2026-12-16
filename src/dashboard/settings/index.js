import { getTrello } from '../../trello/client.js';
import { CONFIG } from '../config.js';
import { createMemorySettingsAdapter } from './memoryAdapter.js';
import { getDefaultSettings, sanitizeSettings } from './sanitize.js';
import { createTrelloSettingsAdapter } from './trelloAdapter.js';

export { getDefaultSettings, sanitizeSettings };

export class SettingsSaveError extends Error {
  constructor(message = "Couldn't save. Try again.") {
    super(message);
    this.name = 'SettingsSaveError';
    this.code = 'SETTINGS_SAVE_FAILED';
  }
}

function isTrelloSignedOut(t) {
  if (!t || typeof t.isMemberSignedIn !== 'function') {
    return false;
  }
  try {
    return t.isMemberSignedIn() === false;
  } catch {
    return false;
  }
}

function withSaveTimeout(promise, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timerId = globalThis.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new SettingsSaveError());
    }, timeoutMs);

    Promise.resolve(promise)
      .then((val) => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timerId);
        resolve(val);
      })
      .catch(() => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timerId);
        reject(new SettingsSaveError());
      });
  });
}

export function createSettingsStore({
  getTrelloFn = getTrello,
  createTrelloAdapterFn = createTrelloSettingsAdapter,
  createMemoryAdapterFn = createMemorySettingsAdapter,
  loadTimeoutMs = CONFIG.settingsLoadTimeoutMs,
  saveTimeoutMs = CONFIG.settingsSaveTimeoutMs
} = {}) {
  let memoryAdapter = null;
  let cachedTrelloRef = null;
  let cachedTrelloAdapter = null;
  let inFlight = false;
  let pendingPatch = null;
  let pendingWaiters = [];

  function getMemoryAdapter() {
    if (!memoryAdapter) {
      memoryAdapter = createMemoryAdapterFn();
    }
    return memoryAdapter;
  }

  function resolveAdapter() {
    const t = getTrelloFn();
    if (!t || isTrelloSignedOut(t)) {
      return getMemoryAdapter();
    }
    if (cachedTrelloRef !== t || !cachedTrelloAdapter) {
      cachedTrelloRef = t;
      cachedTrelloAdapter = createTrelloAdapterFn(t);
    }
    return cachedTrelloAdapter;
  }

  function isSignedOut() {
    const t = getTrelloFn();
    return Boolean(t && isTrelloSignedOut(t));
  }

  function load() {
    const adapter = resolveAdapter();

    return new Promise((resolve) => {
      let settled = false;
      const timerId = globalThis.setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(getDefaultSettings());
      }, loadTimeoutMs);

      Promise.resolve()
        .then(() => adapter.load())
        .then((settings) => {
          if (settled) return;
          settled = true;
          globalThis.clearTimeout(timerId);
          resolve(sanitizeSettings(settings));
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          globalThis.clearTimeout(timerId);
          resolve(getDefaultSettings());
        });
    });
  }

  function runWrite(patch, waiters) {
    inFlight = true;
    const adapter = resolveAdapter();

    withSaveTimeout(adapter.save(patch), saveTimeoutMs)
      .then((saved) => {
        const clean = sanitizeSettings(saved);
        for (const w of waiters) {
          w.resolve(clean);
        }
      })
      .catch((err) => {
        const typedErr =
          err instanceof SettingsSaveError ? err : new SettingsSaveError();
        for (const w of waiters) {
          w.reject(typedErr);
        }
      })
      .finally(() => {
        if (pendingPatch !== null) {
          const nextPatch = pendingPatch;
          const nextWaiters = pendingWaiters;
          pendingPatch = null;
          pendingWaiters = [];
          runWrite(nextPatch, nextWaiters);
        } else {
          inFlight = false;
        }
      });
  }

  function save(partial) {
    const safePatch =
      partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {};

    return new Promise((resolve, reject) => {
      if (inFlight) {
        pendingPatch = pendingPatch ? { ...pendingPatch, ...safePatch } : { ...safePatch };
        pendingWaiters.push({ resolve, reject });
        return;
      }

      runWrite(safePatch, [{ resolve, reject }]);
    });
  }

  return {
    load,
    save,
    isSignedOut
  };
}
