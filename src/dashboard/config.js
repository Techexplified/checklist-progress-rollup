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
  copy: {
    overviewTitle: 'Overview',
    overviewSubtitle: 'A consolidated view of checklist progress across this board.',
    refreshLabel: 'Refresh',
    refreshingAnnouncement: 'Refreshing checklist progress...',
    refreshedAnnouncement: 'Checklist progress updated.',
    errorAnnouncement: 'Failed to load checklist progress.',
    emptyTitle: 'No checklist items on this board yet',
    emptyDescription: 'Add checklists to cards on this board to track progress by list and member.',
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
    panelByListTitle: 'Progress by List',
    panelByMemberTitle: 'Progress by Member',
    panelIncompleteTitle: 'Cards with Most Incomplete Items',
    tableColCard: 'Card',
    tableColList: 'List',
    tableColProgress: 'Checklist Progress',
    tableColAction: 'Action'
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
  avatarVariants: ['lavender', 'blue', 'green', 'peach', 'rose']
};
