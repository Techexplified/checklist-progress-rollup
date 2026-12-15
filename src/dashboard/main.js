import { initTrello } from '../trello/client.js';
import { CONFIG } from './config.js';
import { ERROR_CODES } from './data/errors.js';
import { getOverviewData, openCard } from './data/index.js';
import {
  assignedMembersForFilter,
  cardsWithMostIncomplete,
  incompleteCards,
  incompleteSummary,
  incompleteTakeaways,
  listInsights,
  listRows,
  memberInsights,
  memberRows,
  overallTotals,
  paginate
} from './selectors.js';
import { createSettingsStore } from './settings/index.js';
import { createStore } from './store.js';
import { renderCardsTable } from './ui/cardsTable.js';
import {
  formatCount,
  formatPercent,
  formatRatio,
  formatTemplate,
  pluralWord
} from './ui/format.js';
import { renderHeader } from './ui/header.js';
import { renderInsightPanel } from './ui/insightPanel.js';
import { renderListsTable } from './ui/listsTable.js';
import { renderMemberRow } from './ui/memberRow.js';
import { renderMembersTable } from './ui/membersTable.js';
import { renderPager } from './ui/pager.js';
import { renderPanel } from './ui/panel.js';
import { renderProgressBar } from './ui/progressBar.js';
import { renderSettingsPanel } from './ui/settingsPanel.js';
import { renderSidebar } from './ui/sidebar.js';
import { renderStatCard } from './ui/statCard.js';
import {
  renderAllCompleteState,
  renderEmptyState,
  renderErrorState,
  renderFilteredEmptyState,
  renderLoadingState,
  renderMetaNotice,
  renderNoListsState,
  renderNoMembersState
} from './ui/states.js';
import { renderToolbar } from './ui/toolbar.js';

function renderBoardStatCards(data) {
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
      value: formatPercent(totals.percent),
      icon: 'target',
      variant: 'lavender-progress',
      progressPercent: totals.percent
    })
  );

  return statsGrid;
}

function renderListProgressBody(rows) {
  const ul = document.createElement('ul');
  ul.className = 'list-progress-rows';

  for (const row of rows) {
    const li = document.createElement('li');
    li.className = 'list-progress-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'list-row-name';
    nameEl.textContent = row.name;
    nameEl.title = row.name;
    li.appendChild(nameEl);

    const hasItems = row.total > 0;
    const pctText = hasItems ? formatPercent(row.percent) : CONFIG.copy.naLabel;

    const barWrap = document.createElement('div');
    barWrap.className = 'list-row-bar';
    barWrap.appendChild(
      renderProgressBar({
        percent: hasItems ? row.percent : 0,
        label: hasItems
          ? `${row.name} progress: ${pctText}`
          : `${row.name}: ${CONFIG.copy.noChecklistItemsLabel}`,
        valueText: hasItems ? '' : CONFIG.copy.noChecklistItemsLabel
      })
    );
    li.appendChild(barWrap);

    const countEl = document.createElement('span');
    countEl.className = 'list-row-count';
    countEl.textContent = formatRatio(row.done, row.total);
    li.appendChild(countEl);

    const pctEl = document.createElement('span');
    pctEl.className = hasItems ? 'list-row-pct' : 'list-row-pct is-na';
    pctEl.textContent = pctText;
    li.appendChild(pctEl);

    ul.appendChild(li);
  }

  return ul;
}

function renderMemberProgressBody(memberList) {
  const ul = document.createElement('ul');
  ul.className = 'member-rows';

  for (const member of memberList) {
    ul.appendChild(renderMemberRow(member));
  }

  return ul;
}

function renderOverviewContent({ data, onViewAllIncomplete, onOpenCard }) {
  const fragment = document.createDocumentFragment();
  fragment.appendChild(renderBoardStatCards(data));

  const midGrid = document.createElement('div');
  midGrid.className = 'mid-panels-grid';

  const topLists = listRows(data).slice(0, CONFIG.rowCaps.maxListRows);
  midGrid.appendChild(
    renderPanel({
      title: CONFIG.copy.panelByListTitle,
      icon: 'list',
      body: renderListProgressBody(topLists)
    })
  );

  const topMembers = memberRows(data).slice(0, CONFIG.rowCaps.maxMemberRows);
  midGrid.appendChild(
    renderPanel({
      title: CONFIG.copy.panelByMemberTitle,
      icon: 'users',
      body: renderMemberProgressBody(topMembers)
    })
  );

  fragment.appendChild(midGrid);

  const incomplete = cardsWithMostIncomplete(data, CONFIG.rowCaps.maxIncompleteCards);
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
        rows: incomplete,
        columns: CONFIG.tableColumns.overviewCards,
        onOpenCard
      })
    })
  );

  return fragment;
}

function buildListInsightTiles(insights) {
  const t = CONFIG.copy.insights;
  const tiles = [];

  if (insights.completion) {
    if (insights.completion.kind === 'complete') {
      const completeLists = insights.completion.lists;
      if (completeLists.length === 1) {
        const only = completeLists[0];
        tiles.push({
          variant: 'mint',
          icon: 'checkCircle',
          title: formatTemplate(t.listCompleteSingleTitle, { name: only.name }),
          body: formatTemplate(t.listCompleteSingleBody, {
            done: formatCount(only.done),
            total: formatCount(only.total)
          })
        });
      } else if (completeLists.length === 2) {
        tiles.push({
          variant: 'mint',
          icon: 'checkCircle',
          title: formatTemplate(t.listCompleteMultiTitle, {
            count: formatCount(completeLists.length)
          }),
          body: formatTemplate(t.listCompleteMultiBody, {
            names: `${completeLists[0].name} and ${completeLists[1].name}`
          })
        });
      } else {
        tiles.push({
          variant: 'mint',
          icon: 'checkCircle',
          title: formatTemplate(t.listCompleteMultiTitle, {
            count: formatCount(completeLists.length)
          }),
          body: formatTemplate(t.listCompleteOverflowBody, {
            names: `${completeLists[0].name}, ${completeLists[1].name}`,
            more: formatCount(completeLists.length - 2)
          })
        });
      }
    } else if (insights.completion.kind === 'highest') {
      const top = insights.completion.list;
      tiles.push({
        variant: 'mint',
        icon: 'checkCircle',
        title: formatTemplate(t.listHighestTitle, { name: top.name }),
        body: formatTemplate(t.listHighestBody, {
          done: formatCount(top.done),
          total: formatCount(top.total),
          itemWord: pluralWord(top.total, 'item', 'items'),
          pct: formatPercent(top.percent)
        })
      });
    }
  }

  if (insights.mostPending) {
    const pending = insights.mostPending;
    tiles.push({
      variant: 'peach',
      icon: 'alertTriangle',
      title: formatTemplate(t.listPendingTitle, { name: pending.name }),
      body: formatTemplate(t.listPendingBody, {
        remaining: formatCount(pending.remaining),
        itemWord: pluralWord(pending.remaining, 'item', 'items'),
        pct: formatPercent(pending.percent)
      })
    });
  }

  if (insights.highestWorkload) {
    const workload = insights.highestWorkload;
    tiles.push({
      variant: 'lavender',
      icon: 'barChart',
      title: formatTemplate(t.listWorkloadTitle, { name: workload.name }),
      body: formatTemplate(t.listWorkloadBody, {
        total: formatCount(workload.total),
        itemWord: pluralWord(workload.total, 'item', 'items'),
        cards: formatCount(workload.cards),
        cardWord: pluralWord(workload.cards, 'card', 'cards'),
        pct: formatPercent(workload.percent)
      })
    });
  }

  return tiles;
}

function renderByListContent({ data, listPage, store }) {
  const rows = listRows(data);
  if (rows.length === 0) {
    return renderNoListsState();
  }

  const fragment = document.createDocumentFragment();
  fragment.appendChild(renderBoardStatCards(data));

  const paged = paginate(rows, listPage, CONFIG.pageSize);
  const tablePanel = document.createElement('section');
  tablePanel.className = 'panel table-panel';

  tablePanel.appendChild(
    renderListsTable({
      rows: paged.items,
      onSelectList: (listId) => {
        store.drillDownToListIncomplete(listId);
      }
    })
  );

  const pagerEl = renderPager({
    ...paged,
    onPageChange: (nextPage) => {
      store.setListPage(nextPage);
    }
  });
  if (pagerEl) {
    tablePanel.appendChild(pagerEl);
  }

  fragment.appendChild(tablePanel);

  const insights = listInsights(data);
  if (insights) {
    const tiles = buildListInsightTiles(insights);
    if (tiles.length > 0) {
      fragment.appendChild(
        renderInsightPanel({
          title: CONFIG.copy.panelListInsightsTitle,
          icon: 'barChart',
          tiles
        })
      );
    }
  }

  return fragment;
}

function buildMemberInsightTiles(insights) {
  const { highestProgress, mostPending, coverage } = insights;
  const t = CONFIG.copy.insights;

  return [
    {
      variant: 'mint',
      icon: 'checkCircle',
      title: formatTemplate(t.memberHighestTitle, {
        name: highestProgress.fullName
      }),
      body: formatTemplate(t.memberHighestBody, {
        done: formatCount(highestProgress.completed),
        total: formatCount(highestProgress.total),
        itemWord: pluralWord(highestProgress.total, 'item', 'items'),
        pct: formatPercent(highestProgress.percent)
      })
    },
    {
      variant: 'peach',
      icon: 'alertTriangle',
      title: formatTemplate(t.memberPendingTitle, {
        name: mostPending.fullName
      }),
      body: formatTemplate(t.memberPendingBody, {
        remaining: formatCount(mostPending.remaining),
        itemWord: pluralWord(mostPending.remaining, 'item', 'items'),
        pct: formatPercent(mostPending.percent)
      })
    },
    {
      variant: 'lavender',
      icon: 'users',
      title: formatTemplate(t.memberCoverageTitle, {
        count: formatCount(coverage.memberCount),
        memberWord: pluralWord(coverage.memberCount, 'member', 'members'),
        hasWord: coverage.memberCount === 1 ? 'has' : 'have'
      }),
      body: formatTemplate(t.memberCoverageBody, {
        assigned: formatCount(coverage.assignedItems),
        total: formatCount(coverage.totalItems),
        itemWord: pluralWord(coverage.totalItems, 'item', 'items'),
        areWord: coverage.assignedItems === 1 ? 'is' : 'are',
        cards: formatCount(coverage.assignedCardCount),
        cardWord: pluralWord(coverage.assignedCardCount, 'card', 'cards')
      })
    }
  ];
}

function renderByMemberContent({ data, filters, store }) {
  const fragment = document.createDocumentFragment();
  fragment.appendChild(renderBoardStatCards(data));

  const insights = memberInsights(data);
  if (!insights) {
    fragment.appendChild(renderNoMembersState());
    return fragment;
  }

  fragment.appendChild(
    renderToolbar({
      searchControlId: 'member-search',
      searchValue: filters.search,
      searchPlaceholder: CONFIG.copy.searchMemberPlaceholder,
      searchLabel: CONFIG.copy.searchMemberLabel,
      onSearchChange: (value) => {
        const nextRows = memberRows(data, { search: value, sort: filters.sort });
        store.setMemberFilters(
          { search: value },
          {
            announcement: formatTemplate(CONFIG.copy.resultsCountMembers, {
              count: formatCount(nextRows.length),
              memberWord: pluralWord(nextRows.length, 'member', 'members')
            })
          }
        );
      },
      sortControl: {
        selectId: 'member-sort-select',
        controlId: 'member-sort',
        ariaLabel: CONFIG.copy.sortMembersLabel,
        value: filters.sort,
        options: CONFIG.memberSortOptions,
        onChange: (value) => {
          const nextRows = memberRows(data, { search: filters.search, sort: value });
          store.setMemberFilters(
            { sort: value },
            {
              announcement: formatTemplate(CONFIG.copy.resultsCountMembers, {
                count: formatCount(nextRows.length),
                memberWord: pluralWord(nextRows.length, 'member', 'members')
              })
            }
          );
        }
      }
    })
  );

  const filtered = memberRows(data, {
    search: filters.search,
    sort: filters.sort
  });

  if (filtered.length === 0) {
    fragment.appendChild(
      renderFilteredEmptyState({
        onClear: () => {
          store.resetMemberFilters();
        }
      })
    );
  } else {
    const paged = paginate(filtered, filters.page, CONFIG.pageSize);
    const tablePanel = document.createElement('section');
    tablePanel.className = 'panel table-panel';

    tablePanel.appendChild(
      renderMembersTable({
        rows: paged.items,
        onSelectMember: (memberId) => {
          store.drillDownToMemberIncomplete(memberId);
        }
      })
    );

    const pagerEl = renderPager({
      ...paged,
      onPageChange: (nextPage) => {
        store.setMemberFilters({ page: nextPage });
      }
    });
    if (pagerEl) {
      tablePanel.appendChild(pagerEl);
    }

    fragment.appendChild(tablePanel);
  }

  fragment.appendChild(
    renderInsightPanel({
      title: CONFIG.copy.panelMemberInsightsTitle,
      icon: 'barChart',
      tiles: buildMemberInsightTiles(insights)
    })
  );

  return fragment;
}

function formatHighestPendingBody(highestPending) {
  const { maxRemaining, names, count } = highestPending;
  const t = CONFIG.copy.insights;
  const itemWord = pluralWord(maxRemaining, 'item', 'items');

  if (count === 1) {
    return formatTemplate(t.takeawayHighestSingle, {
      name: names[0],
      count: formatCount(maxRemaining),
      itemWord
    });
  }

  if (count === 2) {
    return formatTemplate(t.takeawayHighestMulti, {
      names: `${names[0]} and ${names[1]}`,
      count: formatCount(maxRemaining),
      itemWord
    });
  }

  return formatTemplate(t.takeawayHighestOverflow, {
    names: `${names[0]}, ${names[1]}`,
    more: formatCount(count - 2),
    count: formatCount(maxRemaining),
    itemWord
  });
}

function buildTakeawayTiles(takeaways) {
  const t = CONFIG.copy.insights;
  const isSingleCard = takeaways.cardCount === 1;

  return [
    {
      variant: 'mint',
      icon: 'checkCircle',
      title: formatTemplate(t.takeawayAttentionTitle, {
        count: formatCount(takeaways.cardCount),
        cardWord: pluralWord(takeaways.cardCount, 'card', 'cards'),
        needWord: isSingleCard ? 'needs' : 'need'
      }),
      body: formatTemplate(
        isSingleCard ? t.takeawayAttentionBodySingle : t.takeawayAttentionBody,
        {
          remaining: formatCount(takeaways.remaining),
          itemWord: pluralWord(takeaways.remaining, 'item', 'items')
        }
      )
    },
    {
      variant: 'peach',
      icon: 'alertTriangle',
      title: t.takeawayHighestTitle,
      body: formatHighestPendingBody(takeaways.highestPending)
    },
    {
      variant: 'lavender',
      icon: 'target',
      title: t.takeawayCompletionTitle,
      body: formatTemplate(t.takeawayCompletionBody, {
        done: formatCount(takeaways.completed),
        total: formatCount(takeaways.total),
        itemWord: pluralWord(takeaways.total, 'item', 'items'),
        pct: formatPercent(takeaways.percent)
      })
    }
  ];
}

function renderIncompleteWorkContent({ data, filters, store, onOpenCard }) {
  const allIncomplete = incompleteCards(data);
  if (allIncomplete.length === 0) {
    return renderAllCompleteState();
  }

  const fragment = document.createDocumentFragment();
  const summary = incompleteSummary(data, {
    listId: filters.listId,
    memberId: filters.memberId
  });

  const statsGrid = document.createElement('section');
  statsGrid.className = 'stats-grid stats-grid--equal';
  statsGrid.setAttribute('aria-label', 'Incomplete work summary');

  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statIncompleteCardsLabel,
      value: summary.cardCount,
      icon: 'clipboardCheck',
      variant: 'lavender'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statIncompleteTotalLabel,
      value: summary.total,
      icon: 'list',
      variant: 'sky'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statCompletedLabel,
      value: summary.completed,
      icon: 'checkCircle',
      variant: 'mint'
    })
  );
  statsGrid.appendChild(
    renderStatCard({
      label: CONFIG.copy.statRemainingLabel,
      value: summary.remaining,
      icon: 'hourglass',
      variant: 'peach'
    })
  );

  fragment.appendChild(statsGrid);

  const listOptions = [
    { value: '', label: CONFIG.copy.allListsLabel },
    ...listRows(data).map((list) => ({
      value: list.id,
      label: list.name
    }))
  ];

  const memberOptions = [
    { value: '', label: CONFIG.copy.allMembersLabel },
    ...assignedMembersForFilter(data).map((member) => ({
      value: member.id,
      label: member.fullName
    }))
  ];

  function updateIncomplete(patch) {
    const nextFilters = { ...filters, ...patch, page: 1 };
    const nextRows = incompleteCards(data, nextFilters);
    store.setIncompleteFilters(patch, {
      announcement: formatTemplate(CONFIG.copy.resultsCountCards, {
        count: formatCount(nextRows.length),
        cardWord: pluralWord(nextRows.length, 'card', 'cards')
      })
    });
  }

  fragment.appendChild(
    renderToolbar({
      searchControlId: 'incomplete-search',
      searchValue: filters.search,
      searchPlaceholder: CONFIG.copy.searchCardsPlaceholder,
      searchLabel: CONFIG.copy.searchCardsLabel,
      onSearchChange: (value) => {
        updateIncomplete({ search: value });
      },
      selects: [
        {
          controlId: 'incomplete-list-filter',
          ariaLabel: CONFIG.copy.filterByListLabel,
          value: filters.listId,
          options: listOptions,
          onChange: (value) => {
            updateIncomplete({ listId: value });
          }
        },
        {
          controlId: 'incomplete-member-filter',
          ariaLabel: CONFIG.copy.filterByMemberLabel,
          value: filters.memberId,
          options: memberOptions,
          onChange: (value) => {
            updateIncomplete({ memberId: value });
          }
        }
      ],
      sortControl: {
        selectId: 'incomplete-sort-select',
        controlId: 'incomplete-sort',
        ariaLabel: CONFIG.copy.sortIncompleteLabel,
        value: filters.sort,
        options: CONFIG.incompleteSortOptions,
        onChange: (value) => {
          updateIncomplete({ sort: value });
        }
      }
    })
  );

  const filtered = incompleteCards(data, filters);

  if (filtered.length === 0) {
    fragment.appendChild(
      renderFilteredEmptyState({
        onClear: () => {
          store.resetIncompleteFilters();
        }
      })
    );
  } else {
    const paged = paginate(filtered, filters.page, CONFIG.pageSize);
    const tablePanel = document.createElement('section');
    tablePanel.className = 'panel table-panel';

    tablePanel.appendChild(
      renderCardsTable({
        rows: paged.items,
        columns: CONFIG.tableColumns.incompleteCards,
        onOpenCard
      })
    );

    const pagerEl = renderPager({
      ...paged,
      onPageChange: (nextPage) => {
        store.setIncompleteFilters({ page: nextPage });
      }
    });
    if (pagerEl) {
      tablePanel.appendChild(pagerEl);
    }

    fragment.appendChild(tablePanel);
  }

  const takeaways = incompleteTakeaways(data, {
    listId: filters.listId,
    memberId: filters.memberId
  });
  if (takeaways) {
    fragment.appendChild(
      renderInsightPanel({
        title: CONFIG.copy.panelKeyTakeawaysTitle,
        icon: 'barChart',
        tiles: buildTakeawayTiles(takeaways)
      })
    );
  }

  return fragment;
}

function reconcileFilters(data, currentState) {
  const validListIds = new Set(
    (Array.isArray(data?.lists) ? data.lists : []).map((l) => l.id)
  );
  const validMemberIds = new Set(
    assignedMembersForFilter(data).map((m) => m.id)
  );

  const nextListId = validListIds.has(currentState.incompleteFilters.listId)
    ? currentState.incompleteFilters.listId
    : '';
  const nextMemberId = validMemberIds.has(currentState.incompleteFilters.memberId)
    ? currentState.incompleteFilters.memberId
    : '';

  const lRows = listRows(data);
  const lPaged = paginate(lRows, currentState.listPage, CONFIG.pageSize);

  const mRows = memberRows(data, currentState.memberFilters);
  const mPaged = paginate(mRows, currentState.memberFilters.page, CONFIG.pageSize);

  const nextIncompleteBase = {
    ...currentState.incompleteFilters,
    listId: nextListId,
    memberId: nextMemberId
  };
  const iRows = incompleteCards(data, nextIncompleteBase);
  const iPaged = paginate(iRows, nextIncompleteBase.page, CONFIG.pageSize);

  return {
    listPage: lPaged.page,
    memberFilters: {
      ...currentState.memberFilters,
      page: mPaged.page
    },
    incompleteFilters: {
      ...nextIncompleteBase,
      page: iPaged.page
    }
  };
}

function bootstrap() {
  initTrello();

  const root = document.getElementById('app');
  if (!root) return;

  const store = createStore();
  const settingsStore = createSettingsStore();

  const shell = document.createElement('div');
  shell.className = 'dashboard-shell';

  const liveRegion = document.createElement('div');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');

  root.replaceChildren(shell, liveRegion);

  let autoRefreshTimerId = null;
  let savedBannerTimerId = null;
  let saveRequestId = 0;
  let lastLoadCompletedAt = 0;
  let userNavigatedDuringStartup = false;

  function clearAutoRefreshTimer() {
    if (autoRefreshTimerId !== null) {
      window.clearTimeout(autoRefreshTimerId);
      autoRefreshTimerId = null;
    }
  }

  function clearSavedBannerTimer() {
    if (savedBannerTimerId !== null) {
      window.clearTimeout(savedBannerTimerId);
      savedBannerTimerId = null;
    }
  }

  function scheduleAutoRefresh(delayMs = CONFIG.settingsDefaults.autoRefreshIntervalMs) {
    clearAutoRefreshTimer();
    const state = store.getState();
    if (!state.settingsReady || !state.settings.autoRefresh) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const safeDelay = Math.max(0, delayMs);
    autoRefreshTimerId = window.setTimeout(() => {
      autoRefreshTimerId = null;
      const latest = store.getState();
      if (!latest.settings.autoRefresh) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (latest.isRefreshing || latest.status === 'loading') {
        scheduleAutoRefresh();
        return;
      }
      loadData({ isRefresh: true, isAuto: true });
    }, safeDelay);
  }

  function resolveErrorInfo(err) {
    const code = typeof err?.code === 'string' ? err.code : '';
    const mappedMessage = code && CONFIG.copy.errors[code] ? CONFIG.copy.errors[code] : '';
    return {
      errorCode: code,
      errorMessage: mappedMessage || err?.message || CONFIG.copy.errorFallback
    };
  }

  function handleOpenCard(cardId) {
    openCard(cardId).catch((err) => {
      const info = resolveErrorInfo(err);
      store.setState({
        status: 'error',
        isRefreshing: false,
        errorCode: info.errorCode,
        errorMessage: info.errorMessage,
        announcement: CONFIG.copy.errorAnnouncement
      });
    });
  }

  function loadData({ isRefresh = false, isAuto = false } = {}) {
    const current = store.getState();
    if (current.isRefreshing || (isRefresh && current.status === 'loading')) {
      return;
    }

    clearAutoRefreshTimer();
    const reqId = store.nextRequestId();
    const keepVisibleData = isRefresh && Boolean(current.data);

    store.setState({
      status: keepVisibleData ? current.status : 'loading',
      isRefreshing: true,
      ...(isAuto ? {} : { errorCode: '', errorMessage: '', autoRefreshError: '' }),
      announcement: isRefresh && !isAuto ? CONFIG.copy.refreshingAnnouncement : ''
    });

    getOverviewData()
      .then((data) => {
        const latest = store.getState();
        if (reqId !== latest.requestId) return;
        const totals = overallTotals(data);
        const nextStatus = totals.total === 0 ? 'empty' : 'ready';
        const reconciled = reconcileFilters(data, latest);
        const now = Date.now();
        lastLoadCompletedAt = now;

        store.setState({
          status: nextStatus,
          isRefreshing: false,
          data,
          meta: data?.meta || { truncated: false, skippedCards: 0 },
          lastUpdated: now,
          errorCode: '',
          errorMessage: '',
          autoRefreshError: '',
          announcement: isRefresh && !isAuto ? CONFIG.copy.refreshedAnnouncement : '',
          ...reconciled
        });

        scheduleAutoRefresh();
      })
      .catch((err) => {
        const latest = store.getState();
        if (reqId !== latest.requestId) return;
        lastLoadCompletedAt = Date.now();

        if (isAuto && latest.data) {
          store.setState({
            isRefreshing: false,
            autoRefreshError: CONFIG.copy.autoRefreshError
          });
        } else {
          const info = resolveErrorInfo(err);
          store.setState({
            status: 'error',
            isRefreshing: false,
            errorCode: info.errorCode,
            errorMessage: info.errorMessage,
            autoRefreshError: '',
            announcement: CONFIG.copy.errorAnnouncement
          });
        }

        scheduleAutoRefresh();
      });
  }

  function persistSettings(nextSettings) {
    clearSavedBannerTimer();
    saveRequestId += 1;
    const mySaveId = saveRequestId;

    store.setState({
      settings: nextSettings,
      settingsSaveStatus: 'saving'
    });

    settingsStore
      .save(nextSettings)
      .then((saved) => {
        if (mySaveId !== saveRequestId) return;
        store.setState({
          settings: saved,
          settingsSaveStatus: 'saved'
        });
        savedBannerTimerId = window.setTimeout(() => {
          savedBannerTimerId = null;
          if (mySaveId === saveRequestId && store.getState().settingsSaveStatus === 'saved') {
            store.setState({ settingsSaveStatus: 'idle' });
          }
        }, CONFIG.settingsStorage.savedBannerMs);
      })
      .catch(() => {
        if (mySaveId !== saveRequestId) return;
        store.setState({
          settingsSaveStatus: 'error'
        });
      });
  }

  function handleVisibilityChange() {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      clearAutoRefreshTimer();
      return;
    }

    const state = store.getState();
    if (!state.settingsReady || !state.settings.autoRefresh) return;

    const interval = CONFIG.settingsDefaults.autoRefreshIntervalMs;
    const elapsed = lastLoadCompletedAt > 0 ? Date.now() - lastLoadCompletedAt : 0;
    if (elapsed >= interval) {
      loadData({ isRefresh: true, isAuto: true });
    } else {
      scheduleAutoRefresh(interval - elapsed);
    }
  }

  function handleWindowFocus() {
    const state = store.getState();
    if (!state.settingsReady) return;
    if (state.isRefreshing || state.status === 'loading') return;
    if (state.lastUpdated === null) return;

    const elapsed = Date.now() - state.lastUpdated;
    if (elapsed > CONFIG.staleAfterMs) {
      loadData({ isRefresh: true, isAuto: Boolean(state.data) });
    }
  }

  function cleanup() {
    clearAutoRefreshTimer();
    clearSavedBannerTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    window.removeEventListener('focus', handleWindowFocus);
  }

  function render(state) {
    const activeEl = document.activeElement;
    const activeControlId = activeEl?.getAttribute?.('data-control-id') || '';
    const selectionStart =
      activeControlId && typeof activeEl.selectionStart === 'number'
        ? activeEl.selectionStart
        : null;
    const selectionEnd =
      activeControlId && typeof activeEl.selectionEnd === 'number'
        ? activeEl.selectionEnd
        : null;

    const viewMeta = CONFIG.views[state.view] || CONFIG.views.overview;

    const sidebar = renderSidebar({
      activeView: state.view,
      onSelectView: (viewId) => {
        userNavigatedDuringStartup = true;
        store.setView(viewId);
      }
    });

    const main = document.createElement('main');
    main.className = 'dashboard-main';

    main.appendChild(
      renderHeader({
        title: viewMeta.title,
        subtitle: viewMeta.subtitle,
        titleIcon: viewMeta.titleIcon,
        boardName: state.data?.board?.name || '',
        isRefreshing: state.isRefreshing,
        isLoading: state.status === 'loading' || !state.settingsReady,
        lastUpdated: state.lastUpdated,
        autoRefreshError: state.autoRefreshError,
        onRefresh: () => {
          loadData({ isRefresh: true, isAuto: false });
        }
      })
    );

    const content = document.createElement('div');
    content.className = 'dashboard-content';

    if (!state.settingsReady) {
      content.appendChild(renderLoadingState(state.view));
    } else if (state.view === 'settings') {
      content.appendChild(
        renderSettingsPanel({
          settings: state.settings,
          saveStatus: state.settingsSaveStatus,
          onChangeDefaultView: (nextDefaultView) => {
            persistSettings({
              ...state.settings,
              defaultView: nextDefaultView
            });
          },
          onToggleAutoRefresh: (nextAutoRefresh) => {
            if (!nextAutoRefresh) {
              clearAutoRefreshTimer();
            }
            persistSettings({
              ...state.settings,
              autoRefresh: nextAutoRefresh
            });
            if (nextAutoRefresh) {
              // Turning auto refresh on does not trigger an immediate refresh.
              scheduleAutoRefresh();
            }
          },
          onRetrySave: () => {
            persistSettings({ ...store.getState().settings });
          }
        })
      );
    } else if (state.status === 'loading') {
      content.appendChild(renderLoadingState(state.view));
    } else if (state.status === 'error') {
      content.appendChild(
        renderErrorState({
          message: state.errorMessage,
          showRetry: state.errorCode !== ERROR_CODES.NOT_IN_TRELLO,
          onRetry: () => {
            loadData({ isRefresh: true, isAuto: false });
          }
        })
      );
    } else {
      const metaNotice = state.data ? renderMetaNotice(state.meta) : null;
      if (metaNotice) {
        content.appendChild(metaNotice);
      }

      if (state.view === 'by-list' && state.data) {
        content.appendChild(
          renderByListContent({
            data: state.data,
            listPage: state.listPage,
            store
          })
        );
      } else if (state.status === 'empty' || !state.data) {
        content.appendChild(renderEmptyState());
      } else if (state.view === 'by-member') {
        content.appendChild(
          renderByMemberContent({
            data: state.data,
            filters: state.memberFilters,
            store
          })
        );
      } else if (state.view === 'incomplete-work') {
        content.appendChild(
          renderIncompleteWorkContent({
            data: state.data,
            filters: state.incompleteFilters,
            store,
            onOpenCard: handleOpenCard
          })
        );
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
    }

    main.appendChild(content);
    shell.replaceChildren(sidebar, main);

    if (activeControlId) {
      const target = shell.querySelector(`[data-control-id="${activeControlId}"]`);
      if (target) {
        target.focus({ preventScroll: true });
        if (
          selectionStart !== null &&
          selectionEnd !== null &&
          typeof target.setSelectionRange === 'function'
        ) {
          target.setSelectionRange(selectionStart, selectionEnd);
        }
      }
    }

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

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  window.addEventListener('focus', handleWindowFocus);
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);

  store.subscribe(render);
  render(store.getState());

  // Wait for settings (or 1500ms timeout) before opening the configured default view.
  settingsStore
    .load()
    .then((loadedSettings) => {
      const current = store.getState();
      store.setState({
        settings: loadedSettings,
        settingsReady: true,
        view: userNavigatedDuringStartup ? current.view : loadedSettings.defaultView
      });
      if (loadedSettings.autoRefresh && !store.getState().isRefreshing) {
        scheduleAutoRefresh();
      }
    })
    .catch(() => {
      store.setState({ settingsReady: true });
    });

  loadData();
}

bootstrap();
