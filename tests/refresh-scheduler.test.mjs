import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createRefreshScheduler,
  nextDelay,
  shouldRefreshOnReturn
} from '../src/dashboard/refresh-scheduler.js';

test('shouldRefreshOnReturn handles all combinations of autoRefresh, hidden, loading, stale, and fresh', () => {
  const base = {
    autoRefresh: true,
    hidden: false,
    loading: false,
    lastLoadedAt: 10000,
    now: 30000,
    staleAfterMs: 15000
  };

  assert.equal(shouldRefreshOnReturn(base), true);
  assert.equal(shouldRefreshOnReturn({ ...base, autoRefresh: false }), false);
  assert.equal(shouldRefreshOnReturn({ ...base, hidden: true }), false);
  assert.equal(shouldRefreshOnReturn({ ...base, loading: true }), false);
  assert.equal(shouldRefreshOnReturn({ ...base, lastLoadedAt: null }), false);
  // Exactly equal to staleAfterMs is not older than staleAfterMs
  assert.equal(shouldRefreshOnReturn({ ...base, now: 25000 }), false);
  // Fresh data (elapsed < staleAfterMs)
  assert.equal(shouldRefreshOnReturn({ ...base, now: 20000 }), false);
});

test('nextDelay computes remaining interval and returns null when paused or disabled', () => {
  const base = {
    autoRefresh: true,
    hidden: false,
    loading: false,
    lastLoadedAt: 10000,
    now: 25000,
    intervalMs: 60000
  };

  assert.equal(nextDelay(base), 45000);
  assert.equal(nextDelay({ ...base, now: 80000 }), 0);
  assert.equal(nextDelay({ ...base, lastLoadedAt: null }), 60000);
  assert.equal(nextDelay({ ...base, autoRefresh: false }), null);
  assert.equal(nextDelay({ ...base, hidden: true }), null);
  assert.equal(nextDelay({ ...base, loading: true }), null);
});

test('createRefreshScheduler runs timeout chain, handles visibility/focus return, and toggles cleanly', () => {
  let now = 1000;
  let hidden = false;
  let state = {
    autoRefresh: true,
    loading: false,
    lastLoadedAt: 1000
  };
  let refreshCount = 0;

  let nextId = 1;
  const timers = new Map();
  const docListeners = new Map();
  const winListeners = new Map();

  const fakeDoc = {
    addEventListener(type, fn) {
      docListeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (docListeners.get(type) === fn) docListeners.delete(type);
    }
  };

  const fakeWin = {
    addEventListener(type, fn) {
      winListeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (winListeners.get(type) === fn) winListeners.delete(type);
    }
  };

  const scheduler = createRefreshScheduler({
    getState: () => state,
    onRefresh: () => {
      refreshCount += 1;
    },
    intervalMs: 60000,
    staleAfterMs: 15000,
    setTimer(fn, ms) {
      const id = nextId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimer(id) {
      timers.delete(id);
    },
    getNow: () => now,
    isHidden: () => hidden,
    doc: fakeDoc,
    win: fakeWin
  });

  // Schedule after load completes -> 60s timer
  scheduler.onLoadComplete();
  assert.equal(timers.size, 1);
  const [[firstId, firstTimer]] = [...timers.entries()];
  assert.equal(firstTimer.ms, 60000);

  // Firing timer removes it and calls onRefresh
  now = 61000;
  timers.delete(firstId);
  firstTimer.fn();
  assert.equal(refreshCount, 1);
  state = { ...state, lastLoadedAt: 61000 };

  // Turning autoRefresh off clears pending timer and stops focus/visibility refreshes
  scheduler.onLoadComplete();
  assert.equal(timers.size, 1);
  state = { ...state, autoRefresh: false };
  scheduler.onAutoRefreshChange(false);
  assert.equal(timers.size, 0);

  now = 100000;
  winListeners.get('focus')();
  assert.equal(refreshCount, 1);
  assert.equal(timers.size, 0);

  // Turning autoRefresh back on schedules timer without immediate refresh
  state = { ...state, autoRefresh: true, lastLoadedAt: 90000 };
  scheduler.onAutoRefreshChange(true);
  assert.equal(refreshCount, 1);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].ms, 50000);

  // Hiding tab clears timer; returning when stale (> 15s) refreshes once
  hidden = true;
  docListeners.get('visibilitychange')();
  assert.equal(timers.size, 0);

  hidden = false;
  now = 110000; // elapsed = 20000 > 15000
  docListeners.get('visibilitychange')();
  assert.equal(refreshCount, 2);

  // Returning when NOT stale reschedules remaining interval without refreshing
  state = { ...state, lastLoadedAt: 110000 };
  now = 115000; // elapsed = 5000 <= 15000
  winListeners.get('focus')();
  assert.equal(refreshCount, 2);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].ms, 55000);

  // Destroy removes listeners and clears timers
  scheduler.destroy();
  assert.equal(timers.size, 0);
  assert.equal(docListeners.size, 0);
  assert.equal(winListeners.size, 0);
});
