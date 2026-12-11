function buildItems(cardId, completedCount, totalCount) {
  const items = [];
  for (let i = 0; i < totalCount; i += 1) {
    items.push({
      id: `${cardId}-item-${i + 1}`,
      state: i < completedCount ? 'complete' : 'incomplete'
    });
  }
  return items;
}

function makeCard(id, name, idList, idMembers, completedCount, totalCount) {
  return {
    id,
    name,
    idList,
    idMembers,
    checklists: [
      {
        id: `${id}-cl-1`,
        name: 'Checklist',
        items: buildItems(id, completedCount, totalCount)
      }
    ]
  };
}

const STUB_LISTS = [
  { id: 'list-todo', name: 'To Do', pos: 100 },
  { id: 'list-in-progress', name: 'In Progress', pos: 200 },
  { id: 'list-review', name: 'Review', pos: 300 },
  { id: 'list-done', name: 'Done', pos: 400 },
  { id: 'list-backlog', name: 'Backlog', pos: 500 }
];

const STUB_MEMBERS = [
  { id: 'mem-sparsh', fullName: 'Sparsh', initials: 'SP' },
  { id: 'mem-akash', fullName: 'Akash', initials: 'AK' },
  { id: 'mem-rima', fullName: 'Rima', initials: 'RM' },
  { id: 'mem-dev', fullName: 'Dev', initials: 'DT' }
];

// Totals: 124 items, 78 completed, 46 remaining, 63% overall.
// Lists: To Do 8/28, In Progress 26/40, Review 18/26, Done 26/26, Backlog 0/4.
// Members: Sparsh 24/30 (80%), Akash 18/29 (62%), Rima 14/25 (56%), Dev 12/24 (50%).
const STUB_CARDS = [
  // To Do (8/28)
  makeCard('card-release', 'Release to production', 'list-todo', ['mem-dev'], 0, 8),
  makeCard('card-alerts', 'Set up staging alerts', 'list-todo', [], 4, 10),
  makeCard('card-webhooks', 'Finalize webhook retries', 'list-todo', ['mem-sparsh'], 4, 10),

  // In Progress (26/40)
  makeCard('card-payment', 'Integrate payment SDK', 'list-in-progress', ['mem-akash'], 2, 10),
  makeCard('card-oauth', 'Implement OAuth token refresh', 'list-in-progress', ['mem-akash'], 3, 6),
  makeCard('card-billing', 'Update billing invoices UI', 'list-in-progress', ['mem-rima'], 3, 6),
  makeCard('card-search', 'Migrate card search index', 'list-in-progress', ['mem-sparsh'], 10, 10),
  makeCard('card-cache', 'Refactor list state cache', 'list-in-progress', ['mem-dev'], 8, 8),

  // Review (18/26)
  makeCard('card-qa', 'QA regression testing', 'list-review', ['mem-rima'], 4, 12),
  makeCard('card-security', 'Security headers audit', 'list-review', ['mem-sparsh'], 10, 10),
  makeCard('card-a11y', 'Accessibility keyboard pass', 'list-review', ['mem-dev'], 4, 4),

  // Done (26/26)
  makeCard('card-layout', 'Design dashboard layout', 'list-done', ['mem-akash'], 13, 13),
  makeCard('card-tests', 'Write selector unit tests', 'list-done', ['mem-rima'], 7, 7),
  makeCard('card-ci', 'Configure CI build pipeline', 'list-done', [], 6, 6),

  // Backlog (0/4)
  makeCard('card-offline', 'Explore offline cache sync', 'list-backlog', ['mem-dev'], 0, 4)
];

function getStubMode() {
  if (typeof window === 'undefined' || !window.location) return '';
  const params = new URLSearchParams(window.location.search);
  return params.get('stub') || '';
}

export function getOverviewData() {
  const mode = getStubMode();

  if (mode === 'error') {
    return Promise.reject(new Error('Simulated stub error while fetching board checklists.'));
  }

  if (mode === 'empty') {
    return Promise.resolve({
      board: { id: 'board-product', name: 'Product Board' },
      lists: STUB_LISTS,
      members: STUB_MEMBERS,
      cards: []
    });
  }

  return Promise.resolve({
    board: { id: 'board-product', name: 'Product Board' },
    lists: STUB_LISTS,
    members: STUB_MEMBERS,
    cards: STUB_CARDS
  });
}

export function openCard(_cardId) {
  // TODO: no-op in stub mode; real implementation will call t.showCard(cardId).
  return Promise.resolve();
}
