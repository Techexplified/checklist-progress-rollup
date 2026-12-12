export const CONFIG = {
  trello: {
    appKey: import.meta.env.VITE_TRELLO_APP_KEY || '',
    appName: import.meta.env.VITE_TRELLO_APP_NAME || 'Checklist Progress Rollup'
  },
  appNameLines: ['Checklist', 'Progress Rollup'],
  navItems: [
    { id: 'overview', label: 'Overview', icon: 'grid' },
    { id: 'by-list', label: 'By List', icon: 'list' },
    { id: 'by-member', label: 'By Member', icon: 'users' },
    { id: 'incomplete-work', label: 'Incomplete Work', icon: 'alertTriangle' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ],
  defaultView: 'overview',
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
      title: 'By List',
      subtitle: 'A consolidated view of checklist progress across this board.',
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
      subtitle: 'A consolidated view of checklist progress across this board.',
      titleIcon: 'settings'
    }
  },
  tableColumns: {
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
    refreshLabel: 'Refresh',
    refreshingAnnouncement: 'Refreshing checklist progress...',
    refreshedAnnouncement: 'Checklist progress updated.',
    errorAnnouncement: 'Failed to load checklist progress.',
    emptyTitle: 'No checklist items on this board yet',
    emptyDescription: 'Add checklists to cards on this board to track progress by list and member.',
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
    statTotalLabel: 'Total Checklist Items',
    statCompletedLabel: 'Completed',
    statRemainingLabel: 'Remaining',
    statOverallLabel: 'Overall Progress',
    statIncompleteCardsLabel: 'Cards with Incomplete Work',
    statIncompleteTotalLabel: 'Total Items',
    panelByListTitle: 'Progress by List',
    panelByMemberTitle: 'Progress by Member',
    panelIncompleteTitle: 'Cards with Most Incomplete Items',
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
    insights: {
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
