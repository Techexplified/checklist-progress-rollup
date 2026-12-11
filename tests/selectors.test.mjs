import assert from 'node:assert/strict';
import test from 'node:test';
import { getOverviewData as getStubOverviewData } from '../src/dashboard/data/stub.js';
import {
  cardsWithMostIncomplete,
  overallTotals,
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

test('empty board returns zero totals, empty list progress, empty member progress, and no incomplete cards', () => {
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

  assert.deepEqual(progressByMember(board), [
    {
      id: 'm1',
      fullName: 'Alex',
      initials: 'AL',
      completed: 0,
      total: 0,
      remaining: 0,
      percent: 0
    }
  ]);

  assert.deepEqual(cardsWithMostIncomplete(board, 3), []);
});

test('all complete board yields 100% overall, 0 remaining, and excludes all cards from incomplete table', () => {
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
  assert.equal(progressByMember(board)[0].percent, 100);
  assert.deepEqual(cardsWithMostIncomplete(board, 3), []);
});

test('zero items across checklists and empty checklists guard division by zero', () => {
  const board = {
    board: { id: 'b1', name: 'Zero Items' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [{ id: 'm1', fullName: 'Priya', initials: 'PR' }],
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
  assert.equal(progressByMember(board)[0].percent, 0);
  assert.deepEqual(cardsWithMostIncomplete(board, 3), []);
});

test('card with no checklists is ignored cleanly in totals and incomplete cards', () => {
  const board = {
    board: { id: 'b1', name: 'No Checklist Card' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [{ id: 'm1', fullName: 'Jordan', initials: 'JD' }],
    cards: [
      {
        id: 'c1',
        name: 'Notes only card',
        idList: 'l1',
        idMembers: ['m1'],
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

  const incomplete = cardsWithMostIncomplete(board, 3);
  assert.equal(incomplete.length, 1);
  assert.equal(incomplete[0].id, 'c2');
});

test('ties in member progress sort by name ascending, and ties in incomplete cards sort by name ascending', () => {
  const board = {
    board: { id: 'b1', name: 'Ties Board' },
    lists: [{ id: 'l1', name: 'To Do', pos: 1 }],
    members: [
      { id: 'm-z', fullName: 'Zoe', initials: 'ZO' },
      { id: 'm-a', fullName: 'Aria', initials: 'AR' }
    ],
    cards: [
      {
        id: 'c-b',
        name: 'Beta task',
        idList: 'l1',
        idMembers: ['m-z'],
        checklists: [{ id: 'cl1', name: 'CL', items: makeItems(1, 3) }]
      },
      {
        id: 'c-a',
        name: 'Alpha task',
        idList: 'l1',
        idMembers: ['m-a'],
        checklists: [{ id: 'cl2', name: 'CL', items: makeItems(1, 3) }]
      }
    ]
  };

  assert.deepEqual(
    progressByMember(board).map((m) => m.fullName),
    ['Aria', 'Zoe']
  );

  assert.deepEqual(
    cardsWithMostIncomplete(board, 3).map((c) => c.name),
    ['Alpha task', 'Beta task']
  );
});

test('multi-member card counts items toward each unique member while board total counts once', () => {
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
      }
    ]
  };

  assert.deepEqual(overallTotals(board), {
    total: 4,
    completed: 2,
    remaining: 2,
    percent: 50
  });

  const members = progressByMember(board);
  assert.deepEqual(
    members.map((m) => ({ name: m.fullName, completed: m.completed, total: m.total, percent: m.percent })),
    [
      { name: 'Akash', completed: 2, total: 4, percent: 50 },
      { name: 'Sparsh', completed: 2, total: 4, percent: 50 }
    ]
  );
});

test('stub board data reconciles overall totals, list breakdown, member breakdown, and top 3 incomplete cards', async () => {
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
      ['To Do', 8, 28, 29],
      ['In Progress', 26, 40, 65],
      ['Review', 18, 26, 69],
      ['Done', 26, 26, 100],
      ['Backlog', 0, 4, 0]
    ]
  );

  assert.deepEqual(
    progressByMember(stub).map((m) => [m.fullName, m.completed, m.total, m.percent]),
    [
      ['Sparsh', 24, 30, 80],
      ['Akash', 18, 29, 62],
      ['Rima', 14, 25, 56],
      ['Dev', 12, 24, 50]
    ]
  );

  assert.deepEqual(
    cardsWithMostIncomplete(stub, 3).map((c) => [c.name, c.listName, c.completed, c.total, c.percent]),
    [
      ['Integrate payment SDK', 'In Progress', 2, 10, 20],
      ['QA regression testing', 'Review', 4, 12, 33],
      ['Release to production', 'To Do', 0, 8, 0]
    ]
  );
});
