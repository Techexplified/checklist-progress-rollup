const viteEnv = import.meta.env || {};

export const CONFIG = {
  trello: {
    appKey: viteEnv.VITE_TRELLO_APP_KEY || '',
    appName: viteEnv.VITE_TRELLO_APP_NAME || 'Checklist Progress Rollup'
  },
  appNameLines: ['Checklist', 'Progress Rollup'],
  navItems: [
    { id: 'overview', label: 'Overview', icon: 'grid', selectableAsDefault: true },
    { id: 'by-list', label: 'By List', icon: 'list', selectableAsDefault: true },
    { id: 'by-member', label: 'By Member', icon: 'users', selectableAsDefault: true },
    { id: 'incomplete-work', label: 'Incomplete Work', icon: 'alertTriangle', selectableAsDefault: true },
    { id: 'settings', label: 'Settings', icon: 'settings', selectableAsDefault: false }
  ],
  defaultView: 'overview',
  trelloCallTimeoutMs: 20000,
  staleAfterMs: 15000,
  maxCardsNotice: 1000,
  settingsLoadTimeoutMs: 1500,
  settingsSaveTimeoutMs: 5000,
  settingsDefaults: {
    defaultView: 'overview',
    autoRefresh: true,
    autoRefreshIntervalMs: 60000
  },
  settingsStorage: {
    storageKey: 'cpr-settings',
    savedBannerMs: 2000
  },
  pageSize: 10,
  searchDebounceMs: 150,
  defaultMemberSort: 'progress-desc',
  defaultIncompleteSort: 'remaining-desc',
  memberSortOptions: [
    { value: 'progress-desc', label: 'Progress (High to Low)' },
    { value: 'progress-asc', label: 'Progress (Low to High)' },
    { value: 'name-asc', label: 'Name (A to Z)' },
    { value: 'remaining-desc', label: 'Most pending' },
    { value: 'cards-desc', label: 'Most assigned cards' }
  ],
  incompleteSortOptions: [
    { value: 'remaining-desc', label: 'Remaining (High to Low)' },
    { value: 'remaining-asc', label: 'Remaining (Low to High)' },
    { value: 'progress-asc', label: 'Progress (Low to High)' },
    { value: 'progress-desc', label: 'Progress (High to Low)' },
    { value: 'name-asc', label: 'Name (A to Z)' }
  ],
  views: {
    overview: {
      title: 'Overview',
      subtitle: 'A consolidated view of checklist progress across this board.',
      titleIcon: null
    },
    'by-list': {
      title: 'Progress by List',
      subtitle: 'Checklist completion across all lists on this board.',
      titleIcon: 'list'
    },
    'by-member': {
      title: 'Progress by Member',
      subtitle: 'Checklist completion for cards assigned to each member.',
      titleIcon: 'users'
    },
    'incomplete-work': {
      title: 'Incomplete Work',
      subtitle: 'Cards with pending checklist items that need attention.',
      titleIcon: 'alertTriangle'
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage basic preferences for Checklist Progress Rollup.',
      titleIcon: 'settings'
    }
  },
  tableColumns: {
    byList: [
      { key: 'list', label: 'List', priority: 1 },
      { key: 'cards', label: 'Cards', priority: 2 },
      { key: 'totalItems', label: 'Total Items', priority: 2 },
      { key: 'completed', label: 'Completed', priority: 2 },
      { key: 'remaining', label: 'Remaining', priority: 1 },
      { key: 'progress', label: 'Progress', priority: 1 },
      { key: 'action', label: 'Action', priority: 1, srOnly: true }
    ],
    byMember: [
      { key: 'member', label: 'Member', priority: 1 },
      { key: 'assignedCards', label: 'Assigned Cards', priority: 2 },
      { key: 'totalItems', label: 'Total Items', priority: 2 },
      { key: 'completed', label: 'Completed', priority: 2 },
      { key: 'remaining', label: 'Remaining', priority: 1 },
      { key: 'progress', label: 'Progress', priority: 1 },
      { key: 'action', label: 'Action', priority: 1, srOnly: true }
    ],
    overviewCards: [
      { key: 'card', label: 'Card', priority: 1 },
      { key: 'list', label: 'List', priority: 2 },
      { key: 'progress', label: 'Checklist Progress', priority: 1 },
      { key: 'action', label: 'Action', priority: 1, srOnly: true }
    ],
    incompleteCards: [
      { key: 'card', label: 'Card', priority: 1 },
      { key: 'list', label: 'List', priority: 2 },
      { key: 'progress', label: 'Checklist Progress', priority: 1 },
      { key: 'remaining', label: 'Remaining', priority: 1 },
      { key: 'action', label: 'Action', priority: 1, srOnly: true }
    ]
  },
  copy: {
    overviewTitle: 'Overview',
    overviewSubtitle: 'A consolidated view of checklist progress across this board.',
    errorAnnouncement: 'Failed to load checklist progress.',
    statusUpdating: 'Updating…',
    statusUpdateFailed: "Couldn't update.",
    updatedAtLabel: 'Updated {time}',
    errors: {
      NOT_IN_TRELLO: 'Open this from a Trello board.',
      TRELLO_TIMEOUT: 'Trello took too long to respond.',
      TRELLO_UNAVAILABLE: "Couldn't read this board from Trello.",
      BAD_DATA: 'Checklist counts are unavailable from Trello.'
    },
    notices: {
      skippedCards: 'Some cards were skipped because Trello returned incomplete checklist data.',
      truncated: 'This board has 1000 or more cards, so results may be incomplete.'
    },
    emptyTitle: 'No checklist items on this board yet',
    emptyDescription: 'Add checklists to cards on this board to track progress by list and member.',
    noListsTitle: 'This board has no lists yet',
    noListsDescription: 'Add lists and cards with checklists to track progress by list.',
    noMembersTitle: 'No members have checklist items assigned yet',
    noMembersDescription: 'Assign members to cards with checklist items to see per-member progress.',
    allCompleteTitle: 'No incomplete checklist work. Every checklist item is complete.',
    allCompleteDescription: 'All checklist items on open cards are currently checked off.',
    filteredEmptyTitle: 'No results match your filters',
    filteredEmptyDescription: 'Try clearing or adjusting your search and filter selections.',
    clearFiltersLabel: 'Clear filters',
    comingSoonTitle: 'This view is coming soon',
    comingSoonDescription: 'This section will be available in an upcoming release.',
    errorTitle: 'Could not load checklist progress',
    errorFallback: 'Something went wrong while loading board data. Please try again.',
    retryLabel: 'Retry',
    viewAllLabel: 'View All',
    openInTrelloLabel: 'Open in Trello',
    naLabel: 'N/A',
    noChecklistItemsLabel: 'No checklist items',
    noIncompleteItemsTitle: 'No incomplete items',
    statTotalLabel: 'Total Checklist Items',
    statCompletedLabel: 'Completed',
    statRemainingLabel: 'Remaining',
    statOverallLabel: 'Overall Progress',
    statIncompleteCardsLabel: 'Cards with Incomplete Work',
    statIncompleteTotalLabel: 'Total Items',
    panelByListTitle: 'Progress by List',
    panelByMemberTitle: 'Progress by Member',
    panelIncompleteTitle: 'Cards with Most Incomplete Items',
    panelListInsightsTitle: 'List Insights',
    panelMemberInsightsTitle: 'Member Insights',
    panelKeyTakeawaysTitle: 'Key Takeaways',
    searchMemberPlaceholder: 'Search member…',
    searchMemberLabel: 'Search members by name',
    searchCardsPlaceholder: 'Search cards…',
    searchCardsLabel: 'Search cards by name',
    allListsLabel: 'All Lists',
    filterByListLabel: 'Filter by list',
    allMembersLabel: 'All Members',
    filterByMemberLabel: 'Filter by member',
    sortByPrefix: 'Sort by:',
    sortMembersLabel: 'Sort members',
    sortIncompleteLabel: 'Sort incomplete cards',
    viewIncompleteForMemberLabel: 'View incomplete cards for {name}',
    viewIncompleteInListLabel: 'View incomplete cards in {list}',
    pagerPrevious: 'Previous',
    pagerNext: 'Next',
    pagerSummary: 'Showing {start} to {end} of {total}',
    resultsCountMembers: '{count} {memberWord} shown.',
    resultsCountCards: '{count} incomplete {cardWord} shown.',
    tableColCard: 'Card',
    tableColList: 'List',
    tableColProgress: 'Checklist Progress',
    tableColRemaining: 'Remaining',
    tableColAction: 'Action',
    settings: {
      defaultViewTitle: 'Default View',
      defaultViewDescription: 'Choose the screen to open when you launch the Power-Up.',
      defaultViewLabel: 'Default View',
      autoRefreshTitle: 'Auto Refresh',
      autoRefreshDescription: 'Automatically update data from your Trello board.',
      autoRefreshOffHint: 'Data updates when you open the Power-Up.',
      autoRefreshLabel: 'Auto Refresh',
      signInNotice: 'Sign in to Trello to save your settings.',
      saved: 'Saved',
      saveError: "Couldn't save. Try again."
    },
    insights: {
      listCompleteSingleTitle: '{name} is complete',
      listCompleteSingleBody: 'All checklist items ({done}/{total}) are completed.',
      listCompleteMultiTitle: '{count} lists are complete',
      listCompleteMultiBody: '{names} have all checklist items completed.',
      listCompleteOverflowBody: '{names} and {more} more have all checklist items completed.',
      listHighestTitle: '{name} has the highest progress',
      listHighestBody: '{done} of {total} checklist {itemWord} ({pct}) are completed.',
      listPendingTitle: '{name} has the most pending work',
      listPendingBody: '{remaining} checklist {itemWord} remaining ({pct} complete).',
      listWorkloadTitle: '{name} has the highest workload',
      listWorkloadBody: '{total} checklist {itemWord} across {cards} {cardWord} ({pct} complete).',
      memberHighestTitle: '{name} has the highest progress',
      memberHighestBody: 'Completed {done} of {total} checklist {itemWord} ({pct}).',
      memberPendingTitle: '{name} has the most pending work',
      memberPendingBody: '{remaining} checklist {itemWord} remaining ({pct} complete).',
      memberCoverageTitle: '{count} {memberWord} {hasWord} checklist tasks',
      memberCoverageBody:
        '{assigned} of {total} checklist {itemWord} {areWord} on cards with assigned members, across {cards} {cardWord}.',
      takeawayAttentionTitle: '{count} {cardWord} {needWord} attention',
      takeawayAttentionBody: 'They have {remaining} checklist {itemWord} still pending.',
      takeawayAttentionBodySingle: 'It has {remaining} checklist {itemWord} still pending.',
      takeawayHighestTitle: 'Highest pending work',
      takeawayHighestSingle: '{name} ({count} {itemWord}).',
      takeawayHighestMulti: '{names} ({count} {itemWord} each).',
      takeawayHighestOverflow: '{names} and {more} more ({count} {itemWord} each).',
      takeawayCompletionTitle: 'Overall completion',
      takeawayCompletionBody: '{done} of {total} checklist {itemWord} completed ({pct}).'
    }
  },
  thresholds: {
    highProgressPct: 80,
    mediumProgressPct: 40
  },
  rowCaps: {
    maxListRows: 6,
    maxMemberRows: 5,
    maxIncompleteCards: 3
  },
  viewAllTargets: {
    incompleteCards: 'incomplete-work'
  },
  // CSS class suffixes mapped by list position (index % length), never by list name.
  chipVariants: ['neutral', 'sky', 'lavender', 'mint', 'peach'],
  // CSS class suffixes mapped deterministically from member ID.
  avatarVariants: ['blue', 'green', 'peach', 'lavender']
};
