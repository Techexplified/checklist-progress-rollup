import assert from 'node:assert/strict';
import test from 'node:test';
import { getOverviewData as getStubOverviewData } from '../src/dashboard/data/stub.js';
import {
  cardsWithMostIncomplete,
  incompleteCards,
  incompleteSummary,
  incompleteTakeaways,
  listInsights,
  listRows,
  memberInsights,
  memberRows,
  overallTotals
} from '../src/dashboard/selectors.js';

test('default stub invariants hold across Overview, By List, By Member, and Incomplete Work', async () => {
  const stub = await getStubOverviewData();
  assert.equal(stub.board.name, 'Product Board');

  // Overall totals
  assert.deepEqual(overallTotals(stub), {
    total: 124,
    completed: 78,
    remaining: 46,
    percent: 63
  });

  // Per-list totals and 39 cards with checklists
  const lists = listRows(stub);
  assert.deepEqual(
    lists.map((l) => [l.name, l.cards, l.total, l.done, l.remaining, l.percent]),
    [
      ['To Do', 9, 34, 18, 16, 53],
      ['In Progress', 16, 36, 21, 15, 58],
      ['Review', 4, 28, 13, 15, 46],
      ['Done', 10, 26, 26, 0, 100]
    ]
  );
  const totalChecklistCards = lists.reduce((sum, l) => sum + l.cards, 0);
  assert.equal(totalChecklistCards, 39);

  // By List insights
  assert.deepEqual(listInsights(stub), {
    completion: {
      kind: 'complete',
      lists: [{ id: 'list-done', name: 'Done', done: 26, total: 26 }]
    },
    mostPending: {
      id: 'list-todo',
      name: 'To Do',
      remaining: 16,
      percent: 53
    },
    highestWorkload: {
      id: 'list-in-progress',
      name: 'In Progress',
      total: 36,
      cards: 16,
      percent: 58
    }
  });

  // Overview top 3 incomplete cards
  assert.deepEqual(
    cardsWithMostIncomplete(stub, 3).map((c) => [c.name, c.remaining]),
    [
      ['Integrate payment SDK', 8],
      ['QA regression testing', 8],
      ['Release to production', 8]
    ]
  );

  // Incomplete Work summary and order
  assert.deepEqual(incompleteSummary(stub), {
    cardCount: 17,
    total: 86,
    completed: 40,
    remaining: 46,
    percent: 47
  });

  const allIncomplete = incompleteCards(stub);
  assert.equal(allIncomplete.length, 17);
  assert.deepEqual(
    allIncomplete.slice(0, 5).map((c) => [c.name, c.completed, c.total, c.remaining]),
    [
      ['Integrate payment SDK', 2, 10, 8],
      ['QA regression testing', 4, 12, 8],
      ['Release to production', 0, 8, 8],
      ['UI feedback fixes', 5, 10, 5],
      ['Update user documentation', 3, 8, 5]
    ]
  );
  for (const tailCard of allIncomplete.slice(5)) {
    assert.equal(tailCard.remaining, 1);
  }

  const takeaways = incompleteTakeaways(stub);
  assert.deepEqual(takeaways.highestPending, {
    maxRemaining: 8,
    names: ['Integrate payment SDK', 'QA regression testing', 'Release to production'],
    count: 3
  });

  // By Member rows and insights (no shared cards)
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

  for (const card of stub.cards) {
    assert.ok(card.idMembers.length <= 1);
  }

  assert.deepEqual(memberInsights(stub), {
    highestProgress: {
      id: 'mem-sparsh',
      fullName: 'Sparsh',
      completed: 24,
      total: 30,
      percent: 80
    },
    mostPending: {
      id: 'mem-dev',
      fullName: 'Dev',
      remaining: 12,
      percent: 50
    },
    coverage: {
      memberCount: 4,
      assignedItems: 108,
      totalItems: 124,
      assignedCardCount: 34
    }
  });
});
