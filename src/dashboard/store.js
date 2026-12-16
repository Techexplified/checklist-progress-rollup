import { CONFIG } from './config.js';

function createDefaultMemberFilters() {
  return {
    search: '',
    sort: CONFIG.defaultMemberSort,
    page: 1
  };
}

function createDefaultIncompleteFilters() {
  return {
    search: '',
    listId: '',
    memberId: '',
    sort: CONFIG.defaultIncompleteSort,
    page: 1
  };
}

export function createStore(initialState = {}) {
  let state = {
    view: CONFIG.defaultView,
    status: 'loading', // 'loading' | 'ready' | 'empty' | 'error'
    isRefreshing: false,
    data: null,
    meta: { truncated: false, skippedCards: 0 },
    lastUpdated: null,
    errorCode: '',
    errorMessage: '',
    backgroundRefreshFailed: false,
    announcement: '',
    requestId: 0,
    settingsReady: false,
    settingsSignedOut: false,
    settings: {
      defaultView: CONFIG.settingsDefaults.defaultView,
      autoRefresh: CONFIG.settingsDefaults.autoRefresh
    },
    settingsSaveStatus: 'idle', // 'idle' | 'saving' | 'saved' | 'error'
    listPage: 1,
    memberFilters: createDefaultMemberFilters(),
    incompleteFilters: createDefaultIncompleteFilters(),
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

  function setListPage(page) {
    setState({ listPage: page });
  }

  function setMemberFilters(patch, { announcement = '' } = {}) {
    const hasExplicitPage = Object.prototype.hasOwnProperty.call(patch, 'page');
    setState({
      memberFilters: {
        ...state.memberFilters,
        ...patch,
        page: hasExplicitPage ? patch.page : 1
      },
      ...(announcement ? { announcement } : {})
    });
  }

  function resetMemberFilters() {
    setState({
      memberFilters: createDefaultMemberFilters()
    });
  }

  function setIncompleteFilters(patch, { announcement = '' } = {}) {
    const hasExplicitPage = Object.prototype.hasOwnProperty.call(patch, 'page');
    setState({
      incompleteFilters: {
        ...state.incompleteFilters,
        ...patch,
        page: hasExplicitPage ? patch.page : 1
      },
      ...(announcement ? { announcement } : {})
    });
  }

  function resetIncompleteFilters() {
    setState({
      incompleteFilters: createDefaultIncompleteFilters()
    });
  }

  function drillDownToMemberIncomplete(memberId) {
    setState({
      view: 'incomplete-work',
      incompleteFilters: {
        ...createDefaultIncompleteFilters(),
        memberId: memberId || ''
      }
    });
  }

  function drillDownToListIncomplete(listId) {
    setState({
      view: 'incomplete-work',
      incompleteFilters: {
        ...createDefaultIncompleteFilters(),
        listId: listId || ''
      }
    });
  }

  return {
    getState,
    setState,
    subscribe,
    setView,
    nextRequestId,
    setListPage,
    setMemberFilters,
    resetMemberFilters,
    setIncompleteFilters,
    resetIncompleteFilters,
    drillDownToMemberIncomplete,
    drillDownToListIncomplete
  };
}
