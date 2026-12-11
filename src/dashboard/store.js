import { CONFIG } from './config.js';

export function createStore(initialState = {}) {
  let state = {
    view: CONFIG.defaultView,
    status: 'loading', // 'loading' | 'ready' | 'empty' | 'error'
    isRefreshing: false,
    data: null,
    errorMessage: '',
    announcement: '',
    requestId: 0,
    ...initialState
  };

  const listeners = new Set();

  function getState() {
    return state;
  }

  function setState(patch) {
    state = { ...state, ...patch };
    for (const listener of listeners) {
      listener(state);
    }
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function setView(viewId) {
    if (state.view === viewId) return;
    setState({ view: viewId });
  }

  function nextRequestId() {
    const nextId = state.requestId + 1;
    setState({ requestId: nextId });
    return nextId;
  }

  return {
    getState,
    setState,
    subscribe,
    setView,
    nextRequestId
  };
}
