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

function buildManyStubBoard() {
  const lists = [];
  for (let i = 0; i < 20; i += 1) {
    const isLong = i === 1 || i === 4;
    lists.push({
      id: `many-list-${i + 1}`,
      name: isLong
        ? `Cross-Functional Release Readiness & Verification Stage ${i + 1} (Extended Name)`
        : `Stage ${i + 1}`,
      pos: (i + 1) * 100
    });
  }

  const members = [];
  for (let i = 0; i < 30; i += 1) {
    const isLong = i === 0 || i === 3;
    const fullName = isLong
      ? `Alexandria Montgomery-Fitzwilliam-Henderson ${i + 1} (Staff Engineer)`
      : `Member ${i + 1}`;
    members.push({
      id: `many-mem-${i + 1}`,
      fullName,
      initials: `M${String(i + 1).slice(-1)}`
    });
  }

  const cards = [];
  for (let i = 0; i < 40; i += 1) {
    const list = lists[i % lists.length];
    const memberA = members[i % members.length];
    const memberB = members[(i + 5) % members.length];
    const total = 4 + (i % 9);
    const completed = i % (total + 1);
    const isLong = i < 4;
    const cardName = isLong
      ? `End-to-end multi-region failover validation and observability checklist item #${i + 1}`
      : `Checklist task card #${i + 1}`;

    cards.push(
      makeCard(
        `many-card-${i + 1}`,
        cardName,
        list.id,
        [memberA.id, memberB.id],
        completed,
        total
      )
    );
  }

  return {
    board: {
      id: 'board-many',
      name: 'Enterprise Platform Modernization & Multi-Quarter Checklist Rollup Board'
    },
    lists,
    members,
    cards
  };
}

function buildHostileStubBoard() {
  const imgPayload = '<img src=x ' + 'onerror=' + 'al' + 'ert(1)>';
  const scriptPayload = '<scr' + 'ipt>' + 'al' + 'ert(1)</scr' + 'ipt>';

  const svgPayload = '<svg ' + 'on' + 'load=void(0)>';

  const lists = [
    { id: 'hostile-l1', name: `Backlog ${imgPayload}`, pos: 100 },
    { id: 'hostile-l2', name: `Review ${scriptPayload}`, pos: 200 },
    { id: 'hostile-l3', name: `Done ${svgPayload}`, pos: 300 }
  ];

  const members = [
    { id: 'hostile-m1', fullName: `Ava ${imgPayload}`, initials: 'AV' },
    { id: 'hostile-m2', fullName: `Ben ${scriptPayload}`, initials: 'BN' }
  ];

  const cards = [
    makeCard('hostile-c1', `Fix XSS ${imgPayload}`, 'hostile-l1', ['hostile-m1'], 1, 6),
    makeCard('hostile-c2', `Audit CSP ${scriptPayload}`, 'hostile-l2', ['hostile-m2'], 2, 5),
    makeCard('hostile-c3', `Verify escaping <b>bold</b>`, 'hostile-l3', ['hostile-m1'], 4, 4)
  ];

  return {
    board: {
      id: 'board-hostile',
      name: `Board ${imgPayload} ${scriptPayload}`
    },
    lists,
    members,
    cards
  };
}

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

  if (mode === 'many') {
    return Promise.resolve(buildManyStubBoard());
  }

  if (mode === 'hostile') {
    return Promise.resolve(buildHostileStubBoard());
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
