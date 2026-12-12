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
  { id: 'list-done', name: 'Done', pos: 400 }
];

const STUB_MEMBERS = [
  { id: 'mem-sparsh', fullName: 'Sparsh', initials: 'SP' },
  { id: 'mem-akash', fullName: 'Akash', initials: 'AK' },
  { id: 'mem-rima', fullName: 'Rima', initials: 'RM' },
  { id: 'mem-dev', fullName: 'Dev', initials: 'DT' }
];

// Default stub reconciled across Overview, By Member, and Incomplete Work:
// - Board totals: 124 items, 78 completed, 46 remaining, 63% overall.
// - Lists: To Do 8/20 (40%), In Progress 26/43 (60%), Review 18/35 (51%), Done 26/26 (100%).
// - Incomplete cards: 40/86 items (46 remaining) across 17 cards (5 required + 12 x 1-remaining).
// - Members (0 shared cards): Sparsh 24/30 (10 cards), Akash 18/29 (9), Rima 14/25 (8), Dev 12/24 (7).
//   Assigned total = 108 items across 34 cards; Unassigned = 16 items (6 remaining).
const STUB_CARDS = [
  // To Do (8/20, 12 remaining across 5 incomplete cards)
  makeCard('card-release', 'Release to production', 'list-todo', ['mem-dev'], 0, 8),
  makeCard('card-alerts', 'Set up staging alerts', 'list-todo', [], 5, 6),
  makeCard('card-env-audit', 'Verify production env keys', 'list-todo', ['mem-dev'], 1, 2),
  makeCard('card-rollback', 'Draft rollback runbook', 'list-todo', ['mem-dev'], 1, 2),
  makeCard('card-smoke-plan', 'Prepare smoke test matrix', 'list-todo', ['mem-dev'], 1, 2),

  // In Progress (26/43, 17 remaining across 6 incomplete + 4 complete cards)
  makeCard('card-payment', 'Integrate payment SDK', 'list-in-progress', ['mem-akash'], 2, 10),
  makeCard('card-docs', 'Update user documentation', 'list-in-progress', ['mem-sparsh'], 3, 8),
  makeCard('card-webhooks', 'Finalize webhook retries', 'list-in-progress', ['mem-sparsh'], 7, 8),
  makeCard('card-oauth', 'Implement OAuth token refresh', 'list-in-progress', ['mem-akash'], 2, 3),
  makeCard('card-billing', 'Update billing invoices UI', 'list-in-progress', ['mem-akash'], 2, 3),
  makeCard('card-rate-limit', 'Add API rate limit guard', 'list-in-progress', ['mem-dev'], 1, 2),
  makeCard('card-cache', 'Refactor list state cache', 'list-in-progress', ['mem-dev'], 4, 4),
  makeCard('card-search-idx', 'Migrate card search index', 'list-in-progress', ['mem-akash'], 2, 2),
  makeCard('card-session', 'Harden session token storage', 'list-in-progress', ['mem-akash'], 2, 2),
  makeCard('card-loading', 'Polish skeleton placeholders', 'list-in-progress', ['mem-rima'], 1, 1),

  // Review (18/35, 17 remaining across 6 incomplete + 2 complete cards)
  makeCard('card-qa', 'QA regression testing', 'list-review', ['mem-rima'], 4, 12),
  makeCard('card-ui-fixes', 'UI feedback fixes', 'list-review', [], 5, 10),
  makeCard('card-a11y', 'Accessibility keyboard pass', 'list-review', ['mem-akash'], 2, 3),
  makeCard('card-telemetry', 'Audit error boundary states', 'list-review', ['mem-rima'], 2, 3),
  makeCard('card-mobile', 'Test narrow modal breakpoints', 'list-review', ['mem-rima'], 1, 2),
  makeCard('card-contrast', 'Verify badge color contrast', 'list-review', ['mem-rima'], 1, 2),
  makeCard('card-csp-headers', 'Review CSP response headers', 'list-review', ['mem-akash'], 2, 2),
  makeCard('card-empty-states', 'Check empty board messaging', 'list-review', ['mem-rima'], 1, 1),

  // Done (26/26, 0 remaining across 13 complete cards)
  makeCard('card-layout', 'Design dashboard layout', 'list-done', ['mem-dev'], 4, 4),
  makeCard('card-tests', 'Write selector unit tests', 'list-done', ['mem-akash'], 2, 2),
  makeCard('card-ci', 'Configure CI build pipeline', 'list-done', ['mem-akash'], 2, 2),
  makeCard('card-icons', 'Build monochrome SVG icons', 'list-done', ['mem-rima'], 2, 2),
  makeCard('card-store', 'Implement state store module', 'list-done', ['mem-rima'], 2, 2),
  makeCard('card-security', 'Security headers audit', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-connector', 'Wire board button connector', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-modal', 'Configure Trello modal sizing', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-safety', 'Add prebuild safety checks', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-dist-scan', 'Verify dist bundle scan', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-avatars', 'Set up deterministic avatars', 'list-done', ['mem-sparsh'], 2, 2),
  makeCard('card-chips', 'Add position-based list chips', 'list-done', ['mem-sparsh'], 1, 1),
  makeCard('card-env', 'Document Vite env variables', 'list-done', ['mem-sparsh'], 1, 1)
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
      : `Member ${String(i + 1).padStart(2, '0')}`;
    members.push({
      id: `many-mem-${i + 1}`,
      fullName,
      initials: `M${String(i + 1).slice(-1)}`
    });
  }

  // Ensure 40 incomplete cards so paging exercises multiple pages (pageSize = 10).
  const cards = [];
  for (let i = 0; i < 40; i += 1) {
    const list = lists[i % lists.length];
    const memberA = members[i % members.length];
    const memberB = members[(i + 5) % members.length];
    const total = 4 + (i % 9);
    const completed = i % total; // strictly < total so all 40 cards have >= 1 incomplete item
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

function buildNoMembersStubBoard() {
  return {
    board: { id: 'board-nomembers', name: 'Unassigned Work Board' },
    lists: STUB_LISTS,
    members: [],
    cards: [
      makeCard('nm-c1', 'Triage incoming support queue', 'list-todo', [], 1, 5),
      makeCard('nm-c2', 'Archive stale branches', 'list-done', [], 3, 3)
    ]
  };
}

function buildAllDoneStubBoard() {
  return {
    board: { id: 'board-alldone', name: 'Shipped Release Board' },
    lists: STUB_LISTS,
    members: STUB_MEMBERS,
    cards: [
      makeCard('ad-c1', 'Deploy v1.0 release', 'list-done', ['mem-sparsh'], 8, 8),
      makeCard('ad-c2', 'Verify monitoring alerts', 'list-done', ['mem-akash'], 5, 5),
      makeCard('ad-c3', 'Send release notes', 'list-done', ['mem-rima'], 4, 4),
      makeCard('ad-c4', 'Close milestone sprint', 'list-done', ['mem-dev'], 3, 3)
    ]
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

  if (mode === 'nomembers') {
    return Promise.resolve(buildNoMembersStubBoard());
  }

  if (mode === 'alldone') {
    return Promise.resolve(buildAllDoneStubBoard());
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
