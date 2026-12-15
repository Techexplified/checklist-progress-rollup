function computeRatio(completed, total) {
  if (total <= 0) return 0;
  return completed / total;
}

function computePercent(completed, total) {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

function readCardCounts(card) {
  const rawTotal = Number(card?.itemsTotal);
  const rawDone = Number(card?.itemsDone);
  if (!Number.isFinite(rawTotal) || rawTotal <= 0) {
    return { total: 0, completed: 0 };
  }
  const total = Math.floor(rawTotal);
  const safeDone = Number.isFinite(rawDone) && rawDone > 0 ? Math.floor(rawDone) : 0;
  const completed = Math.min(safeDone, total);
  return { total, completed };
}

function getOrderedLists(data) {
  return Array.isArray(data?.lists) ? data.lists : [];
}

function buildListMetaMap(data) {
  const lists = getOrderedLists(data);
  const map = new Map();
  lists.forEach((list, index) => {
    map.set(list.id, {
      name: list.name || '',
      listIndex: index
    });
  });
  return map;
}

function collectMemberAggregates(data) {
  const members = Array.isArray(data?.members) ? data.members : [];
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const listMetaById = buildListMetaMap(data);

  // A card with several members counts its checklist items and assigned card count
  // toward each assigned member, so member totals may exceed overall board totals.
  const memberMap = new Map();
  for (const member of members) {
    memberMap.set(member.id, {
      id: member.id,
      fullName: member.fullName || '',
      initials: member.initials || '',
      assignedCards: 0,
      completed: 0,
      total: 0
    });
  }

  for (const card of cards) {
    if (!listMetaById.has(card?.idList)) continue;
    const counts = readCardCounts(card);
    if (counts.total === 0) continue;

    const assignedIds = new Set(Array.isArray(card?.idMembers) ? card.idMembers : []);
    for (const memberId of assignedIds) {
      const entry = memberMap.get(memberId);
      if (!entry) continue;
      entry.assignedCards += 1;
      entry.completed += counts.completed;
      entry.total += counts.total;
    }
  }

  return [...memberMap.values()].map((entry) => {
    const remaining = entry.total - entry.completed;
    const ratio = computeRatio(entry.completed, entry.total);
    const percent = computePercent(entry.completed, entry.total);
    return {
      ...entry,
      remaining,
      ratio,
      percent
    };
  });
}

function collectIncompleteCards(data) {
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const listMetaById = buildListMetaMap(data);

  const items = [];
  for (const card of cards) {
    const listMeta = listMetaById.get(card?.idList);
    if (!listMeta) continue;

    const counts = readCardCounts(card);
    const remaining = counts.total - counts.completed;
    if (counts.total === 0 || remaining <= 0) continue;

    const ratio = computeRatio(counts.completed, counts.total);
    items.push({
      id: card.id,
      name: card.name || '',
      idList: card.idList,
      idMembers: Array.isArray(card?.idMembers) ? [...new Set(card.idMembers)] : [],
      listName: listMeta.name,
      listIndex: listMeta.listIndex,
      completed: counts.completed,
      total: counts.total,
      incomplete: remaining,
      remaining,
      ratio,
      percent: computePercent(counts.completed, counts.total)
    });
  }

  return items;
}

export function overallTotals(data) {
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const listMetaById = buildListMetaMap(data);
  let completed = 0;
  let total = 0;

  for (const card of cards) {
    if (!listMetaById.has(card?.idList)) continue;
    const counts = readCardCounts(card);
    completed += counts.completed;
    total += counts.total;
  }

  const remaining = total - completed;
  const percent = computePercent(completed, total);
  return { total, completed, remaining, percent };
}

export function listRows(data) {
  const lists = getOrderedLists(data);
  const cards = Array.isArray(data?.cards) ? data.cards : [];

  const totalsByListId = new Map();
  for (const list of lists) {
    totalsByListId.set(list.id, { cards: 0, done: 0, total: 0 });
  }

  for (const card of cards) {
    const bucket = totalsByListId.get(card?.idList);
    if (!bucket) continue;
    const counts = readCardCounts(card);
    if (counts.total === 0) continue;
    bucket.cards += 1;
    bucket.done += counts.completed;
    bucket.total += counts.total;
  }

  return lists.map((list, index) => {
    const bucket = totalsByListId.get(list.id);
    const done = bucket.done;
    const total = bucket.total;
    const remaining = total - done;
    const ratio = computeRatio(done, total);
    const percent = computePercent(done, total);
    return {
      id: list.id,
      name: list.name || '',
      listIndex: index,
      cards: bucket.cards,
      total,
      done,
      completed: done,
      remaining,
      ratio,
      percent
    };
  });
}

export function progressByList(data) {
  return listRows(data);
}

export function listInsights(data) {
  const rows = listRows(data);
  if (rows.length === 0) return null;

  const completeLists = rows.filter((row) => row.total >= 1 && row.remaining === 0);
  const nonEmptyLists = rows.filter((row) => row.total >= 1);

  let completion = null;
  if (completeLists.length > 0) {
    completion = {
      kind: 'complete',
      lists: completeLists.map((row) => ({
        id: row.id,
        name: row.name,
        done: row.done,
        total: row.total
      }))
    };
  } else if (nonEmptyLists.length > 0) {
    const highest = [...nonEmptyLists].sort((a, b) => {
      if (b.ratio !== a.ratio) return b.ratio - a.ratio;
      return a.name.localeCompare(b.name);
    })[0];
    completion = {
      kind: 'highest',
      list: {
        id: highest.id,
        name: highest.name,
        done: highest.done,
        total: highest.total,
        percent: highest.percent
      }
    };
  }

  const pendingLists = rows.filter((row) => row.remaining > 0);
  const mostPendingRow =
    pendingLists.length > 0
      ? [...pendingLists].sort((a, b) => {
          if (b.remaining !== a.remaining) return b.remaining - a.remaining;
          return a.name.localeCompare(b.name);
        })[0]
      : null;

  const mostPending = mostPendingRow
    ? {
        id: mostPendingRow.id,
        name: mostPendingRow.name,
        remaining: mostPendingRow.remaining,
        percent: mostPendingRow.percent
      }
    : null;

  const highestWorkloadRow =
    nonEmptyLists.length > 0
      ? [...nonEmptyLists].sort((a, b) => {
          if (b.total !== a.total) return b.total - a.total;
          return a.name.localeCompare(b.name);
        })[0]
      : null;

  const highestWorkload = highestWorkloadRow
    ? {
        id: highestWorkloadRow.id,
        name: highestWorkloadRow.name,
        total: highestWorkloadRow.total,
        cards: highestWorkloadRow.cards,
        percent: highestWorkloadRow.percent
      }
    : null;

  if (!completion && !mostPending && !highestWorkload) {
    return null;
  }

  return {
    completion,
    mostPending,
    highestWorkload
  };
}

export function progressByMember(data) {
  return collectMemberAggregates(data).sort((a, b) => {
    if (b.percent !== a.percent) return b.percent - a.percent;
    return a.fullName.localeCompare(b.fullName);
  });
}

export function memberRows(data, { search = '', sort = 'progress-desc' } = {}) {
  const query = String(search || '').trim().toLowerCase();

  let rows = collectMemberAggregates(data).filter((entry) => entry.total > 0);

  if (query) {
    rows = rows.filter((entry) => entry.fullName.toLowerCase().includes(query));
  }

  rows.sort((a, b) => {
    if (sort === 'progress-asc') {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      return a.fullName.localeCompare(b.fullName);
    }
    if (sort === 'name-asc') {
      return a.fullName.localeCompare(b.fullName);
    }
    if (sort === 'remaining-desc') {
      if (b.remaining !== a.remaining) return b.remaining - a.remaining;
      return a.fullName.localeCompare(b.fullName);
    }
    if (sort === 'cards-desc') {
      if (b.assignedCards !== a.assignedCards) return b.assignedCards - a.assignedCards;
      return a.fullName.localeCompare(b.fullName);
    }
    // Default: 'progress-desc' (raw ratio descending, ties by name ascending)
    if (b.ratio !== a.ratio) return b.ratio - a.ratio;
    return a.fullName.localeCompare(b.fullName);
  });

  return rows;
}

export function memberInsights(data) {
  const activeMembers = collectMemberAggregates(data).filter((entry) => entry.total > 0);
  if (activeMembers.length === 0) return null;

  const highest = [...activeMembers].sort((a, b) => {
    if (b.ratio !== a.ratio) return b.ratio - a.ratio;
    if (b.total !== a.total) return b.total - a.total;
    return a.fullName.localeCompare(b.fullName);
  })[0];

  const mostPending = [...activeMembers].sort((a, b) => {
    if (b.remaining !== a.remaining) return b.remaining - a.remaining;
    return a.fullName.localeCompare(b.fullName);
  })[0];

  const members = Array.isArray(data?.members) ? data.members : [];
  const validMemberIds = new Set(members.map((m) => m.id));
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const listMetaById = buildListMetaMap(data);

  let assignedItems = 0;
  let assignedCardCount = 0;
  let totalItems = 0;

  for (const card of cards) {
    if (!listMetaById.has(card?.idList)) continue;
    const counts = readCardCounts(card);
    if (counts.total === 0) continue;
    totalItems += counts.total;

    const cardMembers = Array.isArray(card?.idMembers) ? card.idMembers : [];
    const hasAssignedMember = cardMembers.some((id) => validMemberIds.has(id));
    if (hasAssignedMember) {
      assignedItems += counts.total;
      assignedCardCount += 1;
    }
  }

  return {
    highestProgress: {
      id: highest.id,
      fullName: highest.fullName,
      completed: highest.completed,
      total: highest.total,
      percent: highest.percent
    },
    mostPending: {
      id: mostPending.id,
      fullName: mostPending.fullName,
      remaining: mostPending.remaining,
      percent: mostPending.percent
    },
    coverage: {
      memberCount: activeMembers.length,
      assignedItems,
      totalItems,
      assignedCardCount
    }
  };
}

export function assignedMembersForFilter(data) {
  const members = Array.isArray(data?.members) ? data.members : [];
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const listMetaById = buildListMetaMap(data);
  const assignedIds = new Set();

  for (const card of cards) {
    if (!listMetaById.has(card?.idList)) continue;
    const counts = readCardCounts(card);
    if (counts.total === 0) continue;
    const idMembers = Array.isArray(card?.idMembers) ? card.idMembers : [];
    for (const memberId of idMembers) {
      assignedIds.add(memberId);
    }
  }

  return members
    .filter((member) => assignedIds.has(member.id))
    .map((member) => ({
      id: member.id,
      fullName: member.fullName || '',
      initials: member.initials || ''
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function incompleteCards(
  data,
  { search = '', listId = '', memberId = '', sort = 'remaining-desc' } = {}
) {
  const query = String(search || '').trim().toLowerCase();
  let rows = collectIncompleteCards(data);

  if (listId) {
    rows = rows.filter((card) => card.idList === listId);
  }

  if (memberId) {
    rows = rows.filter((card) => card.idMembers.includes(memberId));
  }

  if (query) {
    rows = rows.filter((card) => card.name.toLowerCase().includes(query));
  }

  rows.sort((a, b) => {
    if (sort === 'remaining-asc') {
      if (a.remaining !== b.remaining) return a.remaining - b.remaining;
      return a.name.localeCompare(b.name);
    }
    if (sort === 'progress-asc') {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      return a.name.localeCompare(b.name);
    }
    if (sort === 'progress-desc') {
      if (b.ratio !== a.ratio) return b.ratio - a.ratio;
      return a.name.localeCompare(b.name);
    }
    if (sort === 'name-asc') {
      return a.name.localeCompare(b.name);
    }
    // Default: 'remaining-desc'
    if (b.remaining !== a.remaining) return b.remaining - a.remaining;
    return a.name.localeCompare(b.name);
  });

  return rows;
}

export function cardsWithMostIncomplete(data, limit = 3) {
  const ranked = incompleteCards(data, { sort: 'remaining-desc' });
  if (typeof limit === 'number' && limit >= 0) {
    return ranked.slice(0, limit);
  }
  return ranked;
}

export function incompleteSummary(data, { listId = '', memberId = '' } = {}) {
  // Intentionally ignores search text: summary cards reflect list + member scope.
  const scoped = incompleteCards(data, { listId, memberId, sort: 'remaining-desc' });
  let total = 0;
  let completed = 0;

  for (const card of scoped) {
    total += card.total;
    completed += card.completed;
  }

  const remaining = total - completed;
  const percent = computePercent(completed, total);

  return {
    cardCount: scoped.length,
    total,
    completed,
    remaining,
    percent
  };
}

export function incompleteTakeaways(data, { listId = '', memberId = '' } = {}) {
  const scoped = incompleteCards(data, { listId, memberId, sort: 'remaining-desc' });
  if (scoped.length === 0) return null;

  let total = 0;
  let completed = 0;
  let maxRemaining = 0;

  for (const card of scoped) {
    total += card.total;
    completed += card.completed;
    if (card.remaining > maxRemaining) {
      maxRemaining = card.remaining;
    }
  }

  const remaining = total - completed;
  const percent = computePercent(completed, total);
  const topNames = scoped
    .filter((card) => card.remaining === maxRemaining)
    .map((card) => card.name)
    .sort((a, b) => a.localeCompare(b));

  return {
    cardCount: scoped.length,
    total,
    completed,
    remaining,
    percent,
    highestPending: {
      maxRemaining,
      names: topNames,
      count: topNames.length
    }
  };
}

export function paginate(rows, page = 1, pageSize = 10) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safePageSize = Number(pageSize) > 0 ? Math.floor(Number(pageSize)) : 10;
  const totalRows = safeRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / safePageSize));
  const rawPage = Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 1;
  const safePage = Math.max(1, Math.min(totalPages, rawPage));

  if (totalRows === 0) {
    return {
      items: [],
      page: 1,
      pageSize: safePageSize,
      totalRows: 0,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0
    };
  }

  const offset = (safePage - 1) * safePageSize;
  const items = safeRows.slice(offset, offset + safePageSize);

  return {
    items,
    page: safePage,
    pageSize: safePageSize,
    totalRows,
    totalPages,
    startIndex: offset + 1,
    endIndex: offset + items.length
  };
}
