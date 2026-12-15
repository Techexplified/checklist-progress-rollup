import assert from 'node:assert/strict';
import test from 'node:test';
import { ERROR_CODES } from '../src/dashboard/data/errors.js';
import { normalizeBoardData } from '../src/dashboard/data/normalize.js';
import {
  incompleteCards,
  listRows,
  overallTotals
} from '../src/dashboard/selectors.js';

test('valid board normalizes lists, referenced members, cards, and meta', () => {
  const rawBoard = {
    id: 'board-1',
    name: '  Product Board  ',
    members: [
      { id: 'm1', fullName: 'Sparsh', initials: 'SP' },
      { id: 'm-unused', fullName: 'Unused Person', initials: 'UP' }
    ]
  };
  const rawLists = [
    { id: 'l1', name: '  To Do ' },
    { id: 'l2', name: 'Done' }
  ];
  const rawCards = [
    {
      id: 'c1',
      name: '  Ship feature  ',
      idList: 'l1',
      closed: false,
      members: ['m1'],
      badges: { checkItems: 5, checkItemsChecked: 2 }
    },
    {
      id: 'c2',
      name: 'Finished task',
      idList: 'l2',
      closed: false,
      members: [{ id: 'm2', fullName: 'Ada Lovelace' }],
      badges: { checkItems: 3, checkItemsChecked: 3 }
    }
  ];

  const result = normalizeBoardData(rawBoard, rawLists, rawCards);
  assert.deepEqual(result.board, { id: 'board-1', name: 'Product Board' });
  assert.deepEqual(result.lists, [
    { id: 'l1', name: 'To Do' },
    { id: 'l2', name: 'Done' }
  ]);
  assert.deepEqual(result.members, [
    { id: 'm1', fullName: 'Sparsh', initials: 'SP' },
    { id: 'm2', fullName: 'Ada Lovelace', initials: 'AL' }
  ]);
  assert.deepEqual(result.cards, [
    {
      id: 'c1',
      name: 'Ship feature',
      idList: 'l1',
      idMembers: ['m1'],
      itemsTotal: 5,
      itemsDone: 2
    },
    {
      id: 'c2',
      name: 'Finished task',
      idList: 'l2',
      idMembers: ['m2'],
      itemsTotal: 3,
      itemsDone: 3
    }
  ]);
  assert.deepEqual(result.meta, { truncated: false, skippedCards: 0 });
});

test('skips closed cards and excludes cards with 0 items without incrementing skippedCards', () => {
  const result = normalizeBoardData(
    { id: 'b1', name: 'Board' },
    [{ id: 'l1', name: 'To Do' }],
    [
      {
        id: 'c-closed',
        name: 'Archived card',
        idList: 'l1',
        closed: true,
        badges: { checkItems: 4, checkItemsChecked: 1 }
      },
      {
        id: 'c-zero',
        name: 'No checklist items',
        idList: 'l1',
        closed: false,
        badges: { checkItems: 0, checkItemsChecked: 0 }
      },
      {
        id: 'c-keep',
        name: 'Active card',
        idList: 'l1',
        closed: false,
        badges: { checkItems: 2, checkItemsChecked: 1 }
      }
    ]
  );

  assert.equal(result.cards.length, 1);
  assert.equal(result.cards[0].id, 'c-keep');
  assert.deepEqual(result.meta, { truncated: false, skippedCards: 0 });
});

test('counts skippedCards when some cards have missing/invalid badges and throws BAD_DATA when all non-closed cards lack numeric checkItems', () => {
  const partial = normalizeBoardData(
    { id: 'b1', name: 'Board' },
    [{ id: 'l1', name: 'To Do' }],
    [
      { id: 'c-nobadge', name: 'Missing badges', idList: 'l1', closed: false },
      {
        id: 'c-valid',
        name: 'Good card',
        idList: 'l1',
        closed: false,
        badges: { checkItems: 4, checkItemsChecked: 2 }
      }
    ]
  );
  assert.equal(partial.cards.length, 1);
  assert.equal(partial.meta.skippedCards, 1);

  assert.throws(
    () =>
      normalizeBoardData(
        { id: 'b1', name: 'Board' },
        [{ id: 'l1', name: 'To Do' }],
        [
          { id: 'c1', name: 'Card 1', idList: 'l1', closed: false, badges: {} },
          { id: 'c2', name: 'Card 2', idList: 'l1', closed: false }
        ]
      ),
    (err) => err && err.code === ERROR_CODES.BAD_DATA
  );
});

test('accepts valid numeric strings, rejects negative/NaN/Infinity/fractional/empty counts, and clamps done > total', () => {
  const result = normalizeBoardData(
    { id: 'b1', name: 'Board' },
    [{ id: 'l1', name: 'To Do' }],
    [
      {
        id: 'c-str',
        name: 'Numeric strings',
        idList: 'l1',
        badges: { checkItems: '6', checkItemsChecked: '10' } // clamps done -> 6
      },
      {
        id: 'c-neg',
        name: 'Negative',
        idList: 'l1',
        badges: { checkItems: -1, checkItemsChecked: 0 }
      },
      {
        id: 'c-nan',
        name: 'NaN',
        idList: 'l1',
        badges: { checkItems: Number.NaN, checkItemsChecked: 0 }
      },
      {
        id: 'c-inf',
        name: 'Infinity',
        idList: 'l1',
        badges: { checkItems: Number.POSITIVE_INFINITY, checkItemsChecked: 0 }
      },
      {
        id: 'c-frac',
        name: 'Fractional',
        idList: 'l1',
        badges: { checkItems: 4.5, checkItemsChecked: 2 }
      },
      {
        id: 'c-empty-str',
        name: 'Empty string',
        idList: 'l1',
        badges: { checkItems: 3, checkItemsChecked: '' }
      }
    ]
  );

  assert.equal(result.cards.length, 1);
  assert.equal(result.cards[0].itemsTotal, 6);
  assert.equal(result.cards[0].itemsDone, 6);
  assert.equal(result.meta.skippedCards, 5);
});

test('drops duplicate list and card ids, keeps unknown idList for selectors to ignore', () => {
  const result = normalizeBoardData(
    { id: 'b1', name: 'Board' },
    [
      { id: 'l1', name: 'First' },
      { id: 'l1', name: 'Duplicate First' }
    ],
    [
      {
        id: 'c1',
        name: 'Card 1',
        idList: 'l1',
        badges: { checkItems: 4, checkItemsChecked: 1 }
      },
      {
        id: 'c1',
        name: 'Duplicate Card 1',
        idList: 'l1',
        badges: { checkItems: 9, checkItemsChecked: 9 }
      },
      {
        id: 'c-orphan',
        name: 'Orphan List Card',
        idList: 'l-missing',
        badges: { checkItems: 5, checkItemsChecked: 2 }
      }
    ]
  );

  assert.equal(result.lists.length, 1);
  assert.equal(result.lists[0].name, 'First');
  assert.equal(result.cards.length, 2);
  assert.equal(result.cards[0].name, 'Card 1');
  assert.equal(result.cards[1].idList, 'l-missing');

  // Selectors ignore cards whose idList is not in lists
  assert.deepEqual(overallTotals(result), {
    total: 4,
    completed: 1,
    remaining: 3,
    percent: 25
  });
  assert.equal(listRows(result)[0].total, 4);
  assert.equal(incompleteCards(result).length, 1);
  assert.equal(incompleteCards(result)[0].id, 'c1');
});

test('handles both member shapes, board-only members, missing initials, and ignores nonexistent string member ids', () => {
  const result = normalizeBoardData(
    {
      id: 'b1',
      name: 'Board',
      members: [
        { id: 'm-board', username: 'jdoe' },
        { id: 'm-noname' },
        { id: 'm-unused', fullName: 'Not Referenced' }
      ]
    },
    [{ id: 'l1', name: 'To Do' }],
    [
      {
        id: 'c1',
        name: 'Card',
        idList: 'l1',
        members: [
          'm-board',
          'm-board',
          'm-nonexistent',
          { id: 'm-obj', fullName: 'Grace Hopper', initials: 'too-long-initials' },
          'm-noname'
        ],
        badges: { checkItems: 3, checkItemsChecked: 1 }
      }
    ]
  );

  assert.deepEqual(result.cards[0].idMembers, ['m-board', 'm-obj', 'm-noname']);
  assert.deepEqual(result.members, [
    { id: 'm-board', fullName: 'jdoe', initials: 'JD' },
    { id: 'm-obj', fullName: 'Grace Hopper', initials: 'GH' },
    { id: 'm-noname', fullName: 'Unknown member', initials: '?' }
  ]);
});

test('caps long names, falls back empty card name to Untitled card, and skips hostile/null/non-string card inputs', () => {
  const longList = 'L'.repeat(250);
  const longCard = 'C'.repeat(600);
  const hostileName = '<img src=x ' + 'onerror=' + 'al' + 'ert(1)>';

  const protoList = JSON.parse('{"id":"l1","name":"To Do","__proto__":{"polluted":true}}');
  const protoCard = JSON.parse(
    '{"id":"c-proto","name":"   ","idList":"l1","badges":{"checkItems":2,"checkItemsChecked":1},"__proto__":{"polluted":true},"constructor":{"bad":true}}'
  );

  const result = normalizeBoardData(
    { id: 'b1', name: hostileName },
    [null, protoList, { id: 'l2', name: longList }],
    [
      null,
      'not-an-object',
      protoCard,
      {
        id: 'c-long',
        name: longCard,
        idList: 'l2',
        members: [{ id: 'm1', fullName: hostileName }],
        badges: { checkItems: 4, checkItemsChecked: 2 }
      },
      {
        id: 'c-num-name',
        name: 12345,
        idList: 'l1',
        badges: { checkItems: 2, checkItemsChecked: 1 }
      }
    ]
  );

  assert.equal(({}).polluted, undefined);
  assert.equal(result.board.name, hostileName);
  assert.equal(result.lists[1].name.length, 200);
  assert.equal(result.cards.length, 2);
  assert.equal(result.cards[0].name, 'Untitled card');
  assert.equal(result.cards[1].name.length, 500);
  assert.equal(result.members[0].fullName, hostileName);
  assert.equal(result.meta.skippedCards, 1);
});

test('empty board and zero-item board return cards: [] without throwing, and 1000 cards sets truncated: true', () => {
  const empty = normalizeBoardData({ id: 'b1', name: 'Empty' }, [], []);
  assert.deepEqual(empty.cards, []);
  assert.deepEqual(empty.meta, { truncated: false, skippedCards: 0 });

  const zeroItems = normalizeBoardData(
    { id: 'b1', name: 'Zero' },
    [{ id: 'l1', name: 'To Do' }],
    [
      {
        id: 'c1',
        name: 'No items yet',
        idList: 'l1',
        badges: { checkItems: 0, checkItemsChecked: 0 }
      }
    ]
  );
  assert.deepEqual(zeroItems.cards, []);
  assert.deepEqual(zeroItems.meta, { truncated: false, skippedCards: 0 });

  const manyRawCards = Array.from({ length: 1000 }, (_, i) => ({
    id: `c-${i}`,
    name: `Card ${i}`,
    idList: 'l1',
    badges: { checkItems: 1, checkItemsChecked: 0 }
  }));
  const truncatedResult = normalizeBoardData(
    { id: 'b1', name: 'Large' },
    [{ id: 'l1', name: 'To Do' }],
    manyRawCards
  );
  assert.equal(truncatedResult.cards.length, 1000);
  assert.equal(truncatedResult.meta.truncated, true);
});
