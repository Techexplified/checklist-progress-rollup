export function shouldRefreshOnReturn({
  autoRefresh,
  hidden,
  loading,
  lastLoadedAt,
  now,
  staleAfterMs
}) {
  if (!autoRefresh || hidden || loading) {
    return false;
  }
  if (typeof lastLoadedAt !== 'number' || !Number.isFinite(lastLoadedAt)) {
    return false;
  }
  return now - lastLoadedAt > staleAfterMs;
}

export function nextDelay({
  autoRefresh,
  hidden,
  loading,
  lastLoadedAt,
  now,
  intervalMs
}) {
  if (!autoRefresh || hidden || loading) {
    return null;
  }
  const safeInterval =
    typeof intervalMs === 'number' && Number.isFinite(intervalMs) && intervalMs >= 0
      ? intervalMs
      : 0;

  if (typeof lastLoadedAt !== 'number' || !Number.isFinite(lastLoadedAt)) {
    return safeInterval;
  }

  const elapsed = Math.max(0, now - lastLoadedAt);
  return Math.max(0, safeInterval - elapsed);
}

export function createRefreshScheduler({
  getState,
  onRefresh,
  intervalMs,
  staleAfterMs,
  setTimer = (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimer = (id) => globalThis.clearTimeout(id),
  getNow = () => Date.now(),
  isHidden = () => (typeof document !== 'undefined' ? Boolean(document.hidden) : false),
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null
}) {
  let timerId = null;
  let destroyed = false;

  function clear() {
    if (timerId !== null) {
      clearTimer(timerId);
      timerId = null;
    }
  }

  function schedule() {
    clear();
    if (destroyed) return;

    const current = getState();
    const delay = nextDelay({
      autoRefresh: Boolean(current.autoRefresh),
      hidden: isHidden(),
      loading: Boolean(current.loading),
      lastLoadedAt: current.lastLoadedAt,
      now: getNow(),
      intervalMs
    });

    if (delay === null) return;

    timerId = setTimer(() => {
      timerId = null;
      if (destroyed) return;
      const latest = getState();
      if (!latest.autoRefresh || isHidden() || latest.loading) {
        return;
      }
      onRefresh();
    }, delay);
  }

  function handleReturn() {
    if (destroyed) return;
    const current = getState();
    const hidden = isHidden();

    if (
      shouldRefreshOnReturn({
        autoRefresh: Boolean(current.autoRefresh),
        hidden,
        loading: Boolean(current.loading),
        lastLoadedAt: current.lastLoadedAt,
        now: getNow(),
        staleAfterMs
      })
    ) {
      clear();
      onRefresh();
      return;
    }

    schedule();
  }

  function handleVisibilityChange() {
    if (isHidden()) {
      clear();
      return;
    }
    handleReturn();
  }

  function onLoadComplete() {
    schedule();
  }

  function onAutoRefreshChange(enabled) {
    if (!enabled) {
      clear();
      return;
    }
    // Turning Auto Refresh on schedules the next timer without an immediate load.
    schedule();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clear();
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (win && typeof win.removeEventListener === 'function') {
      win.removeEventListener('focus', handleReturn);
      win.removeEventListener('pagehide', destroy);
      win.removeEventListener('unload', destroy);
    }
  }

  if (doc && typeof doc.addEventListener === 'function') {
    doc.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('focus', handleReturn);
    win.addEventListener('pagehide', destroy);
    win.addEventListener('unload', destroy);
  }

  return {
    schedule,
    clear,
    onLoadComplete,
    onAutoRefreshChange,
    handleReturn,
    handleVisibilityChange,
    destroy
  };
}
