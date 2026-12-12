import assert from 'node:assert/strict';
import test from 'node:test';
import { getOverviewData as getStubOverviewData } from '../src/dashboard/data/stub.js';
import {
  assignedMembersForFilter,
  cardsWithMostIncomplete,
  incompleteCards,
  incompleteSummary,
  incompleteTakeaways,
  memberInsights,
  memberRows,
  overallTotals,
  paginate,
  progressByList,
  progressByMember
} from '../src/dashboard/selectors.js';

function makeItems(completeCount, incompleteCount) {
  const items = [];
  for (let i = 0; i < completeCount; i += 1) {
    items.push({ id: `c-${i}`, state: 'complete' });
  }
  for (let i = 0; i < incompleteCount; i += 1) {
    items.push({ id: `inc-${i}`, state: 'incomplete' });
  }
  return items;
}

test('empty board returns zero totals, empty list progress, empty member rows, null insights/takeaways', () => {
  const board = {
    board: { id: 'b1', name: 'Empty Board' },
    lists: [
      { id: 'l2', name: 'Second', pos: 20 },
      { id: 'l1', name: 'First', pos: 10 }
    ],
    members: [{ id: 'm1', fullName: 'Alex', initials: 'AL' }],
    cards: []
  };

  assert.deepEqual(overallTotals(board), {
    total: 0,
    completed: 0,
    remaining: 0,
    percent: 0
  });

  assert.deepEqual(
    progressByList(board).map((l) => ({ name: l.name, total: l.total, percent: l.percent })),
    [
      { name: 'First', total: 0, percent: 0 },
      { name: 'Second', total: 0, percent: 0 }
    ]
  );

  assert.equal(progressByMember(board)[0].total, 0);
  assert.deepEqual(memberRows(board), []);
  assert.equal(memberInsights(board), null);
  assert.deepEqual(cardsWithMostIncomplete(board, 3), []);
  assert.deepEqual(incompleteCards(board), []);
  assert.equal(incompleteTakeaways(board), null);
});

test('all complete board yields 100% overall, 0 remaining, and null takeaways', () => {
  const board = {
    board: { id: 'b1', name: 'Done Board' },
    lists: [{ id: 'l1', name: 'Done', pos: 1 }],
    members: [{ id: 'm1', fullName: 'Sam', initials: 'SM' }],
    cards: [
      {
        id: 'c1',
        name: 'Ship release',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl1', name: 'Tasks', items: makeItems(5, 0) }]
      }
    ]
  };

  assert.deepEqual(overallTotals(board), {
    total: 5,
    completed: 5,
    remaining: 0,
    percent: 100
  });
  assert.equal(progressByList(board)[0].percent, 100);
  assert.equal(memberRows(board)[0].percent, 100);
  assert.equal(memberRows(board)[0].remaining, 0);
  assert.deepEqual(cardsWithMostIncomplete(board, 3), []);
  assert.deepEqual(incompleteCards(board), []);
  assert.deepEqual(incompleteSummary(board), {
    cardCount: 0,
    total: 0,
    completed: 0,
    remaining: 0,
    percent: 0
  });
  assert.equal(incompleteTakeaways(board), null);
});

test('zero items across checklists guard division by zero and exclude members without items', () => {
  const board = {
    board: { id: 'b1', name: 'Zero Items' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [
      { id: 'm1', fullName: 'Priya', initials: 'PR' },
      { id: 'm2', fullName: 'Idle Member', initials: 'IM' }
    ],
    cards: [
      {
        id: 'c1',
        name: 'Empty checklist card',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl1', name: 'Empty', items: [] }]
      }
    ]
  };

  assert.deepEqual(overallTotals(board), {
    total: 0,
    completed: 0,
    remaining: 0,
    percent: 0
  });
  assert.equal(progressByList(board)[0].percent, 0);
  assert.deepEqual(memberRows(board), []);
  assert.equal(memberInsights(board), null);
});

test('card with no checklists is ignored cleanly and members without items are excluded', () => {
  const board = {
    board: { id: 'b1', name: 'No Checklist Card' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [
      { id: 'm1', fullName: 'Jordan', initials: 'JD' },
      { id: 'm2', fullName: 'No Items Member', initials: 'NI' }
    ],
    cards: [
      {
        id: 'c1',
        name: 'Notes only card',
        idList: 'l1',
        idMembers: ['m2'],
        checklists: []
      },
      {
        id: 'c2',
        name: 'Actionable card',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl1', name: 'Steps', items: makeItems(1, 2) }]
      }
    ]
  };

  assert.deepEqual(overallTotals(board), {
    total: 3,
    completed: 1,
    remaining: 2,
    percent: 33
  });

  const mRows = memberRows(board);
  assert.equal(mRows.length, 1);
  assert.equal(mRows[0].fullName, 'Jordan');

  // assignedMembersForFilter includes any member with at least one card
  assert.deepEqual(
    assignedMembersForFilter(board).map((m) => m.fullName),
    ['Jordan', 'No Items Member']
  );

  const incomplete = incompleteCards(board);
  assert.equal(incomplete.length, 1);
  assert.equal(incomplete[0].id, 'c2');
});

test('multi-member card counts toward each member while insights count distinct assigned items and cards', () => {
  const board = {
    board: { id: 'b1', name: 'Shared Card' },
    lists: [{ id: 'l1', name: 'In Progress', pos: 1 }],
    members: [
      { id: 'm1', fullName: 'Sparsh', initials: 'SP' },
      { id: 'm2', fullName: 'Akash', initials: 'AK' }
    ],
    cards: [
      {
        id: 'c1',
        name: 'Pair programming',
        idList: 'l1',
        idMembers: ['m1', 'm2', 'm1'],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(2, 2) }]
      },
      {
        id: 'c2',
        name: 'Unassigned task',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(1, 1) }]
      }
    ]
  };

  assert.deepEqual(overallTotals(board), {
    total: 6,
    completed: 3,
    remaining: 3,
    percent: 50
  });

  const mRows = memberRows(board);
  assert.deepEqual(
    mRows.map((m) => ({
      name: m.fullName,
      assignedCards: m.assignedCards,
      completed: m.completed,
      total: m.total
    })),
    [
      { name: 'Akash', assignedCards: 1, completed: 2, total: 4 },
      { name: 'Sparsh', assignedCards: 1, completed: 2, total: 4 }
    ]
  );

  const insights = memberInsights(board);
  assert.deepEqual(insights.coverage, {
    memberCount: 2,
    assignedItems: 4,
    totalItems: 6,
    assignedCardCount: 1
  });
});

test('memberRows sorts by raw ratio and breaks ties in every sort mode', () => {
  // 1/3 (~0.3333) and 10/30 (~0.3333) tie on ratio; 34/100 (0.34) rounds to 34%,
  // 1/3 (0.3333) vs 33/100 (0.33) both round near 33% but differ by raw ratio.
  const board = {
    board: { id: 'b1', name: 'Member Sorts' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [
      { id: 'm-z', fullName: 'Zoe', initials: 'ZO' },
      { id: 'm-a', fullName: 'Aria', initials: 'AR' },
      { id: 'm-b', fullName: 'Bram', initials: 'BR' }
    ],
    cards: [
      {
        id: 'c-z',
        name: 'Task Z',
        idList: 'l1',
        idMembers: ['m-z'],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(33, 67) }] // 0.33, rem 67, 1 card
      },
      {
        id: 'c-a',
        name: 'Task A',
        idList: 'l1',
        idMembers: ['m-a'],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(1, 2) }] // 0.3333, rem 2, 1 card
      },
      {
        id: 'c-b1',
        name: 'Task B1',
        idList: 'l1',
        idMembers: ['m-b'],
        checklists: [{ id: 'cl3', name: 'CL', items: makeItems(1, 2) }] // 0.3333, rem 2
      },
      {
        id: 'c-b2',
        name: 'Task B2',
        idList: 'l1',
        idMembers: ['m-b'],
        checklists: [{ id: 'cl4', name: 'CL', items: makeItems(1, 2) }] // total 2/6 = 0.3333, rem 4, 2 cards
      }
    ]
  };

  assert.deepEqual(
    memberRows(board, { sort: 'progress-desc' }).map((m) => m.fullName),
    ['Aria', 'Bram', 'Zoe']
  );
  assert.deepEqual(
    memberRows(board, { sort: 'progress-asc' }).map((m) => m.fullName),
    ['Zoe', 'Aria', 'Bram']
  );
  assert.deepEqual(
    memberRows(board, { sort: 'name-asc' }).map((m) => m.fullName),
    ['Aria', 'Bram', 'Zoe']
  );
  assert.deepEqual(
    memberRows(board, { sort: 'remaining-desc' }).map((m) => m.fullName),
    ['Zoe', 'Bram', 'Aria']
  );
  assert.deepEqual(
    memberRows(board, { sort: 'cards-desc' }).map((m) => m.fullName),
    ['Bram', 'Aria', 'Zoe']
  );

  // Search trimming and case-insensitivity
  assert.deepEqual(
    memberRows(board, { search: '  aR  ' }).map((m) => m.fullName),
    ['Aria']
  );
});

test('incompleteCards supports list + member filters, trimmed search on card name, and all sort ties', () => {
  const board = {
    board: { id: 'b1', name: 'Filter Board' },
    lists: [
      { id: 'l1', name: 'To Do', pos: 1 },
      { id: 'l2', name: 'Review', pos: 2 }
    ],
    members: [
      { id: 'm1', fullName: 'Sparsh', initials: 'SP' },
      { id: 'm2', fullName: 'Dev', initials: 'DT' }
    ],
    cards: [
      {
        id: 'c-b',
        name: 'Beta task',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(1, 3) }] // 25%, rem 3
      },
      {
        id: 'c-a',
        name: 'Alpha task',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(2, 3) }] // 40%, rem 3
      },
      {
        id: 'c-c',
        name: 'Gamma review',
        idList: 'l2',
        idMembers: ['m2'],
        checklists: [{ id: 'cl3', name: 'CL', items: makeItems(1, 1) }] // 50%, rem 1
      }
    ]
  };

  assert.deepEqual(
    incompleteCards(board, { sort: 'remaining-desc' }).map((c) => c.name),
    ['Alpha task', 'Beta task', 'Gamma review']
  );
  assert.deepEqual(
    incompleteCards(board, { sort: 'remaining-asc' }).map((c) => c.name),
    ['Gamma review', 'Alpha task', 'Beta task']
  );
  assert.deepEqual(
    incompleteCards(board, { sort: 'progress-asc' }).map((c) => c.name),
    ['Beta task', 'Alpha task', 'Gamma review']
  );
  assert.deepEqual(
    incompleteCards(board, { sort: 'progress-desc' }).map((c) => c.name),
    ['Gamma review', 'Alpha task', 'Beta task']
  );
  assert.deepEqual(
    incompleteCards(board, { sort: 'name-asc' }).map((c) => c.name),
    ['Alpha task', 'Beta task', 'Gamma review']
  );

  // List + member filter together, plus search matching card name only
  assert.deepEqual(
    incompleteCards(board, { listId: 'l1', memberId: 'm1', search: '  BETA ' }).map((c) => c.name),
    ['Beta task']
  );
  // Search matching member name should NOT match card name
  assert.deepEqual(
    incompleteCards(board, { search: 'Sparsh' }),
    []
  );

  // Summary reflects list + member scope (not search)
  assert.deepEqual(incompleteSummary(board, { listId: 'l1', memberId: 'm1' }), {
    cardCount: 2,
    total: 9,
    completed: 3,
    remaining: 6,
    percent: 33
  });
});

test('paginate clamps out-of-range pages and handles empty arrays', () => {
  assert.deepEqual(paginate([], 3, 10), {
    items: [],
    page: 1,
    pageSize: 10,
    totalRows: 0,
    totalPages: 1,
    startIndex: 0,
    endIndex: 0
  });

  const rows = Array.from({ length: 24 }, (_, idx) => idx + 1);
  assert.deepEqual(paginate(rows, 0, 10), {
    items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    page: 1,
    pageSize: 10,
    totalRows: 24,
    totalPages: 3,
    startIndex: 1,
    endIndex: 10
  });
  assert.deepEqual(paginate(rows, 99, 10), {
    items: [21, 22, 23, 24],
    page: 3,
    pageSize: 10,
    totalRows: 24,
    totalPages: 3,
    startIndex: 21,
    endIndex: 24
  });
});

test('no members board returns empty member filter options and null memberInsights', () => {
  const board = {
    board: { id: 'b1', name: 'No Members' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [],
    cards: [
      {
        id: 'c1',
        name: 'Solo card',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(1, 2) }]
      }
    ]
  };

  assert.deepEqual(assignedMembersForFilter(board), []);
  assert.deepEqual(memberRows(board), []);
  assert.equal(memberInsights(board), null);
});

test('single-member insights reports single member and single card counts cleanly', () => {
  const board = {
    board: { id: 'b1', name: 'One Member' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [{ id: 'm1', fullName: 'Solo', initials: 'SO' }],
    cards: [
      {
        id: 'c1',
        name: 'Only card',
        idList: 'l1',
        idMembers: ['m1'],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(1, 1) }]
      }
    ]
  };

  const insights = memberInsights(board);
  assert.equal(insights.coverage.memberCount, 1);
  assert.equal(insights.coverage.assignedCardCount, 1);
  assert.equal(insights.coverage.assignedItems, 2);
});

test('incompleteTakeaways handles 1, 2, and 3 tied highest-pending cards', () => {
  const base = {
    board: { id: 'b1', name: 'Takeaways' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: []
  };

  const one = incompleteTakeaways({
    ...base,
    cards: [
      {
        id: 'c1',
        name: 'Card One',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(1, 4) }]
      }
    ]
  });
  assert.deepEqual(one.highestPending, {
    maxRemaining: 4,
    names: ['Card One'],
    count: 1
  });

  const two = incompleteTakeaways({
    ...base,
    cards: [
      {
        id: 'c2',
        name: 'Zebra',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(0, 4) }]
      },
      {
        id: 'c1',
        name: 'Apple',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(1, 4) }]
      }
    ]
  });
  assert.deepEqual(two.highestPending, {
    maxRemaining: 4,
    names: ['Apple', 'Zebra'],
    count: 2
  });

  const three = incompleteTakeaways({
    ...base,
    cards: [
      {
        id: 'c3',
        name: 'Gamma',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(0, 5) }]
      },
      {
        id: 'c1',
        name: 'Alpha',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(0, 5) }]
      },
      {
        id: 'c2',
        name: 'Beta',
        idList: 'l1',
        idMembers: [],
        checklists: [{ id: 'cl3', name: 'CL', items: makeItems(0, 5) }]
      }
    ]
  });
  assert.deepEqual(three.highestPending, {
    maxRemaining: 5,
    names: ['Alpha', 'Beta', 'Gamma'],
    count: 3
  });
});

test('default stub reconciles across Overview, By Member, and Incomplete Work', async () => {
  const stub = await getStubOverviewData();
  assert.equal(stub.board.name, 'Product Board');

  assert.deepEqual(overallTotals(stub), {
    total: 124,
    completed: 78,
    remaining: 46,
    percent: 63
  });

  assert.deepEqual(
    progressByList(stub).map((l) => [l.name, l.completed, l.total, l.percent]),
    [
      ['To Do', 8, 20, 40],
      ['In Progress', 26, 43, 60],
      ['Review', 18, 35, 51],
      ['Done', 26, 26, 100]
    ]
  );

  assert.deepEqual(
    memberRows(stub).map((m) => [
      m.fullName,
      m.assignedCards,
      m.total,
      m.completed,
      m.remaining,
      m.percent
    ]),
    [
      ['Sparsh', 10, 30, 24, 6, 80],
      ['Akash', 9, 29, 18, 11, 62],
      ['Rima', 8, 25, 14, 11, 56],
      ['Dev', 7, 24, 12, 12, 50]
    ]
  );

  const mInsights = memberInsights(stub);
  assert.equal(mInsights.highestProgress.fullName, 'Sparsh');
  assert.equal(mInsights.mostPending.fullName, 'Dev');
  assert.deepEqual(mInsights.coverage, {
    memberCount: 4,
    assignedItems: 108,
    totalItems: 124,
    assignedCardCount: 34
  });

  assert.deepEqual(incompleteSummary(stub), {
    cardCount: 17,
    total: 86,
    completed: 40,
    remaining: 46,
    percent: 47
  });

  const takeaways = incompleteTakeaways(stub);
  assert.deepEqual(takeaways.highestPending, {
    maxRemaining: 8,
    names: [
      'Integrate payment SDK',
      'QA regression testing',
      'Release to production'
    ],
    count: 3
  });

  const allIncomplete = incompleteCards(stub);
  const byName = new Map(allIncomplete.map((c) => [c.name, c]));
  assert.equal(byName.get('Integrate payment SDK').completed, 2);
  assert.equal(byName.get('Integrate payment SDK').total, 10);
  assert.equal(byName.get('QA regression testing').completed, 4);
  assert.equal(byName.get('QA regression testing').total, 12);
  assert.equal(byName.get('Update user documentation').completed, 3);
  assert.equal(byName.get('Update user documentation').total, 8);
  assert.equal(byName.get('Release to production').completed, 0);
  assert.equal(byName.get('Release to production').total, 8);
  assert.equal(byName.get('UI feedback fixes').completed, 5);
  assert.equal(byName.get('UI feedback fixes').total, 10);
});
