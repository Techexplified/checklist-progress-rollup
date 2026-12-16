import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSettingsStore,
  getDefaultSettings,
  sanitizeSettings,
  SettingsSaveError
} from '../src/dashboard/settings/index.js';
import { createTrelloSettingsAdapter } from '../src/dashboard/settings/trelloAdapter.js';

test('sanitizeSettings handles hostile, malformed, unknown views, and version checks', () => {
  const defaults = getDefaultSettings();

  assert.deepEqual(sanitizeSettings(null), defaults);
  assert.deepEqual(sanitizeSettings(undefined), defaults);
  assert.deepEqual(sanitizeSettings(123), defaults);
  assert.deepEqual(sanitizeSettings([]), defaults);
  assert.deepEqual(sanitizeSettings(''), defaults);
  assert.deepEqual(sanitizeSettings('{bad json'), defaults);
  assert.deepEqual(sanitizeSettings('x'.repeat(4097)), defaults);

  // Unknown view (including 'settings') falls back to 'overview'
  assert.deepEqual(
    sanitizeSettings({ v: 1, defaultView: 'settings', autoRefresh: false }),
    { defaultView: 'overview', autoRefresh: false }
  );
  assert.deepEqual(
    sanitizeSettings({ v: 1, defaultView: 'does-not-exist', autoRefresh: true }),
    defaults
  );

  // Non-boolean autoRefresh falls back to true
  assert.deepEqual(
    sanitizeSettings({ v: 1, defaultView: 'by-list', autoRefresh: 'false' }),
    { defaultView: 'by-list', autoRefresh: true }
  );

  // Missing v still validates fields; v > 1 or invalid v resets to defaults
  assert.deepEqual(
    sanitizeSettings({ defaultView: 'by-member', autoRefresh: false }),
    { defaultView: 'by-member', autoRefresh: false }
  );
  assert.deepEqual(
    sanitizeSettings({ v: 2, defaultView: 'by-member', autoRefresh: false }),
    defaults
  );
  assert.deepEqual(
    sanitizeSettings({ v: 0, defaultView: 'by-member', autoRefresh: false }),
    defaults
  );
  assert.deepEqual(
    sanitizeSettings({ v: '1', defaultView: 'by-member', autoRefresh: false }),
    defaults
  );

  // __proto__, constructor, and extra keys
  const hostileJson =
    '{"v":1,"__proto__":{"polluted":true},"constructor":{"prototype":{"hack":1}},"defaultView":"incomplete-work","autoRefresh":false,"extra":"drop"}';
  assert.deepEqual(sanitizeSettings(hostileJson), {
    defaultView: 'incomplete-work',
    autoRefresh: false
  });
  assert.equal(({}).polluted, undefined);
  assert.equal(({}).hack, undefined);
});

test('trelloAdapter merges over stale stored value on write and keeps compact {v:1, defaultView, autoRefresh} only', async () => {
  let storedJson = JSON.stringify({
    v: 1,
    defaultView: 'by-list',
    autoRefresh: false,
    unexpectedSecret: 'should-not-persist'
  });
  const calls = [];

  const fakeT = {
    get(scope, vis, key) {
      calls.push(['get', scope, vis, key]);
      return Promise.resolve(storedJson);
    },
    set(scope, vis, key, val) {
      calls.push(['set', scope, vis, key, val]);
      storedJson = val;
      return Promise.resolve();
    }
  };

  const adapter = createTrelloSettingsAdapter(fakeT);

  // Simulate another tab updating defaultView before our partial autoRefresh write
  storedJson = JSON.stringify({ v: 1, defaultView: 'by-member', autoRefresh: false });

  const saved = await adapter.save({ autoRefresh: true });
  assert.deepEqual(saved, { defaultView: 'by-member', autoRefresh: true });
  assert.deepEqual(JSON.parse(storedJson), {
    v: 1,
    defaultView: 'by-member',
    autoRefresh: true
  });
  assert.equal(calls[0][0], 'get');
  assert.equal(calls[1][0], 'set');
});

test('save serializes writes and coalesces multiple pending partials into one trailing write', async () => {
  let inFlightCount = 0;
  let maxConcurrent = 0;
  const savedPayloads = [];
  let releaseFirst;

  const fakeAdapter = {
    load() {
      return Promise.resolve(getDefaultSettings());
    },
    save(partial) {
      inFlightCount += 1;
      maxConcurrent = Math.max(maxConcurrent, inFlightCount);
      savedPayloads.push(partial);

      if (savedPayloads.length === 1) {
        return new Promise((resolve) => {
          releaseFirst = () => {
            inFlightCount -= 1;
            resolve({ defaultView: partial.defaultView || 'overview', autoRefresh: true });
          };
        });
      }

      inFlightCount -= 1;
      return Promise.resolve({
        defaultView: partial.defaultView || 'overview',
        autoRefresh: partial.autoRefresh ?? true
      });
    }
  };

  const fakeT = { isMemberSignedIn: () => true };
  const store = createSettingsStore({
    getTrelloFn: () => fakeT,
    createTrelloAdapterFn: () => fakeAdapter
  });

  const p1 = store.save({ defaultView: 'by-list' });
  const p2 = store.save({ defaultView: 'by-member' });
  const p3 = store.save({ defaultView: 'incomplete-work', autoRefresh: false });

  assert.equal(savedPayloads.length, 1);
  releaseFirst();

  const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
  assert.equal(maxConcurrent, 1);
  assert.equal(savedPayloads.length, 2);
  assert.deepEqual(savedPayloads[1], {
    defaultView: 'incomplete-work',
    autoRefresh: false
  });
  assert.deepEqual(r1, { defaultView: 'by-list', autoRefresh: true });
  assert.deepEqual(r2, { defaultView: 'incomplete-work', autoRefresh: false });
  assert.deepEqual(r3, { defaultView: 'incomplete-work', autoRefresh: false });
});

test('save failure rejects with SETTINGS_SAVE_FAILED and retry re-sends latest settings', async () => {
  let shouldFail = true;
  const attempts = [];

  const fakeAdapter = {
    load() {
      return Promise.resolve(getDefaultSettings());
    },
    save(partial) {
      attempts.push(partial);
      if (shouldFail) {
        return Promise.reject(new Error('network error'));
      }
      return Promise.resolve(sanitizeSettings(partial));
    }
  };

  const store = createSettingsStore({
    getTrelloFn: () => ({ isMemberSignedIn: () => true }),
    createTrelloAdapterFn: () => fakeAdapter
  });

  await assert.rejects(
    () => store.save({ defaultView: 'by-list', autoRefresh: false }),
    (err) => err instanceof SettingsSaveError && err.code === 'SETTINGS_SAVE_FAILED'
  );

  shouldFail = false;
  const retried = await store.save({ defaultView: 'by-list', autoRefresh: false });
  assert.deepEqual(retried, { defaultView: 'by-list', autoRefresh: false });
  assert.equal(attempts.length, 2);
});

test('load timeout falls back to defaults and stored unknown view resets to overview', async () => {
  const hangingAdapter = {
    load() {
      return new Promise(() => {});
    },
    save() {
      return Promise.resolve(getDefaultSettings());
    }
  };

  const timeoutStore = createSettingsStore({
    getTrelloFn: () => ({ isMemberSignedIn: () => true }),
    createTrelloAdapterFn: () => hangingAdapter,
    loadTimeoutMs: 25
  });

  const loadedOnTimeout = await timeoutStore.load();
  assert.deepEqual(loadedOnTimeout, getDefaultSettings());

  const unknownViewAdapter = {
    load() {
      return Promise.resolve({ v: 1, defaultView: 'mystery-view', autoRefresh: false });
    },
    save() {
      return Promise.resolve(getDefaultSettings());
    }
  };

  const unknownViewStore = createSettingsStore({
    getTrelloFn: () => ({ isMemberSignedIn: () => true }),
    createTrelloAdapterFn: () => unknownViewAdapter
  });

  const loadedUnknown = await unknownViewStore.load();
  assert.deepEqual(loadedUnknown, { defaultView: 'overview', autoRefresh: false });
});

test('signed-out Trello session falls back to memory adapter and reports isSignedOut() === true', async () => {
  let trelloCalls = 0;
  const fakeT = {
    isMemberSignedIn: () => false,
    get() {
      trelloCalls += 1;
      return Promise.resolve(null);
    },
    set() {
      trelloCalls += 1;
      return Promise.resolve();
    }
  };

  const store = createSettingsStore({
    getTrelloFn: () => fakeT
  });

  assert.equal(store.isSignedOut(), true);
  const initial = await store.load();
  assert.deepEqual(initial, getDefaultSettings());

  const saved = await store.save({ defaultView: 'by-member', autoRefresh: false });
  assert.deepEqual(saved, { defaultView: 'by-member', autoRefresh: false });
  assert.deepEqual(await store.load(), { defaultView: 'by-member', autoRefresh: false });
  assert.equal(trelloCalls, 0);
});
