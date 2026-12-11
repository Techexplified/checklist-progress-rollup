import { initTrello } from '../trello/client.js';
import { CONFIG } from './config.js';
import { getOverviewData, openCard } from './data/index.js';
import {
  cardsWithMostIncomplete,
  overallTotals,
  progressByList,
  progressByMember
} from './selectors.js';
import { createStore } from './store.js';
import { renderCardsTable } from './ui/cardsTable.js';
import { renderHeader } from './ui/header.js';
import { renderMemberRow } from './ui/memberRow.js';
import { renderPanel } from './ui/panel.js';
import { renderProgressBar } from './ui/progressBar.js';
import { renderSidebar } from './ui/sidebar.js';
import { renderStatCard } from './ui/statCard.js';
import {
  renderComingSoonState,
  renderEmptyState,
  renderErrorState,
  renderLoadingState
} from './ui/states.js';

function renderListProgressBody(listRows) {
  const ul = document.createElement('ul');
  ul.className = 'list-progress-rows';

  for (const row of listRows) {
    const li = document.createElement('li');
    li.className = 'list-progress-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'list-row-name';
    nameEl.textContent = row.name;
    nameEl.title = row.name;
    li.appendChild(nameEl);

    const barWrap = document.createElement('div');
    barWrap.className = 'list-row-bar';
    barWrap.appendChild(
      renderProgressBar({
        percent: row.percent,
        label: `${row.name} progress: ${row.percent}%`
      })
    );
    li.appendChild(barWrap);

    const countEl = document.createElement('span');
    countEl.className = 'list-row-count';
    countEl.textContent = `${row.completed} / ${row.total}`;
    li.appendChild(countEl);

    const pctEl = document.createElement('span');
    pctEl.className = 'list-row-pct';
    pctEl.textContent = `${row.percent}%`;
    li.appendChild(pctEl);

    ul.appendChild(li);
  }

  return ul;
}

function renderMemberProgressBody(memberRows) {
  const ul = document.createElement('ul');
  ul.className = 'member-rows';

  for (const member of memberRows) {
    ul.appendChild(renderMemberRow(member));
  }

  return ul;
}

function renderOverviewContent({ data, onViewAllIncomplete, onOpenCard }) {
  const fragment = document.createDocumentFragment();
  const totals = overallTotals(data);

  const statsGrid = document.createElement('section');
  statsGrid.className = 'stats-grid';
  statsGrid.setAttribute('aria-label', 'Summary statistics');

  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statTotalLabel,
      value: totals.total,
      icon: 'clipboardCheck',
      variant: 'lavender'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statCompletedLabel,
      value: totals.completed,
      icon: 'checkCircle',
      variant: 'mint'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statRemainingLabel,
      value: totals.remaining,
      icon: 'hourglass',
      variant: 'peach'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statOverallLabel,
      value: `${totals.percent}%`,
      icon: 'target',
      variant: 'lavender-progress',
      progressPercent: totals.percent
    })
  );

  fragment.appendChild(statsGrid);

  const midGrid = document.createElement('div');
  midGrid.className = 'mid-panels-grid';

  const listRows = progressByList(data).slice(0, CONFIG.rowCaps.maxListRows);
  midGrid.appendChild(
    renderPanel({
      title: CONFIG.copy.panelByListTitle,
      icon: 'list',
      body: renderListProgressBody(listRows)
    })
  );

  const memberRows = progressByMember(data).slice(0, CONFIG.rowCaps.maxMemberRows);
  midGrid.appendChild(
    renderPanel({
      title: CONFIG.copy.panelByMemberTitle,
      icon: 'users',
      body: renderMemberProgressBody(memberRows)
    })
  );

  fragment.appendChild(midGrid);

  const incompleteCards = cardsWithMostIncomplete(
    data,
    CONFIG.rowCaps.maxIncompleteCards
  );
  fragment.appendChild(
    renderPanel({
      title: CONFIG.copy.panelIncompleteTitle,
      icon: 'alertTriangle',
      actionButton: {
        label: CONFIG.copy.viewAllLabel,
        icon: 'arrowRight',
        onClick: onViewAllIncomplete
      },
      body: renderCardsTable({
        rows: incompleteCards,
        onOpenCard
      })
    })
  );

  return fragment;
}

function bootstrap() {
  initTrello();

  const root = document.getElementById('app');
  if (!root) return;

  const store = createStore();

  const shell = document.createElement('div');
  shell.className = 'dashboard-shell';

  const liveRegion = document.createElement('div');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');

  root.replaceChildren(shell, liveRegion);

  function handleOpenCard(cardId) {
    openCard(cardId).catch((err) => {
      store.setState({
        status: 'error',
        isRefreshing: false,
        errorMessage: err?.message || CONFIG.copy.errorFallback,
        announcement: CONFIG.copy.errorAnnouncement
      });
    });
  }

  function loadData({ isRefresh = false } = {}) {
    const current = store.getState();
    if (current.isRefreshing || (isRefresh && current.status === 'loading')) {
      return;
    }

    const reqId = store.nextRequestId();
    const keepVisibleData = isRefresh && Boolean(current.data);

    store.setState({
      status: keepVisibleData ? current.status : 'loading',
      isRefreshing: true,
      errorMessage: '',
      announcement: isRefresh ? CONFIG.copy.refreshingAnnouncement : ''
    });

    getOverviewData()
      .then((data) => {
        if (reqId !== store.getState().requestId) return;
        const totals = overallTotals(data);
        const nextStatus = totals.total === 0 ? 'empty' : 'ready';

        store.setState({
          status: nextStatus,
          isRefreshing: false,
          data,
          errorMessage: '',
          announcement: isRefresh ? CONFIG.copy.refreshedAnnouncement : ''
        });
      })
      .catch((err) => {
        if (reqId !== store.getState().requestId) return;
        store.setState({
          status: 'error',
          isRefreshing: false,
          errorMessage: err?.message || CONFIG.copy.errorFallback,
          announcement: CONFIG.copy.errorAnnouncement
        });
      });
  }

  function render(state) {
    const activeNav =
      CONFIG.navItems.find((item) => item.id === state.view) || CONFIG.navItems[0];

    const sidebar = renderSidebar({
      activeView: state.view,
      onSelectView: (viewId) => {
        store.setView(viewId);
      }
    });

    const main = document.createElement('main');
    main.className = 'dashboard-main';

    const headerTitle =
      state.view === 'overview' ? CONFIG.copy.overviewTitle : activeNav.label;

    main.appendChild(
      renderHeader({
        title: headerTitle,
        subtitle: CONFIG.copy.overviewSubtitle,
        boardName: state.data?.board?.name || '',
        isRefreshing: state.isRefreshing,
        isLoading: state.status === 'loading',
        onRefresh: () => {
          loadData({ isRefresh: true });
        }
      })
    );

    const content = document.createElement('div');
    content.className = 'dashboard-content';

    if (state.view !== 'overview') {
      content.appendChild(
        renderComingSoonState({
          viewLabel: activeNav.label
        })
      );
    } else if (state.status === 'loading') {
      content.appendChild(renderLoadingState());
    } else if (state.status === 'error') {
      content.appendChild(
        renderErrorState({
          message: state.errorMessage,
          onRetry: () => {
            loadData({ isRefresh: true });
          }
        })
      );
    } else if (state.status === 'empty' || !state.data) {
      content.appendChild(renderEmptyState());
    } else {
      content.appendChild(
        renderOverviewContent({
          data: state.data,
          onViewAllIncomplete: () => {
            store.setView(CONFIG.viewAllTargets.incompleteCards);
          },
          onOpenCard: handleOpenCard
        })
      );
    }

    main.appendChild(content);
    shell.replaceChildren(sidebar, main);

    if (liveRegion.textContent !== state.announcement) {
      liveRegion.textContent = state.announcement;
    }
  }

  window.addEventListener('error', () => {
    store.setState({
      status: 'error',
      isRefreshing: false,
      errorMessage: CONFIG.copy.errorFallback,
      announcement: CONFIG.copy.errorAnnouncement
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
    store.setState({
      status: 'error',
      isRefreshing: false,
      errorMessage: CONFIG.copy.errorFallback,
      announcement: CONFIG.copy.errorAnnouncement
    });
  });

  store.subscribe(render);
  render(store.getState());
  loadData();
}

bootstrap();
