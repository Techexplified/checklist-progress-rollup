function computePercent(completed, total) {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

function countCardItems(card) {
  const checklists = Array.isArray(card?.checklists) ? card.checklists : [];
  let completed = 0;
  let total = 0;

  for (const checklist of checklists) {
    const items = Array.isArray(checklist?.items) ? checklist.items : [];
    for (const item of items) {
      total += 1;
      if (item?.state === 'complete') {
        completed += 1;
      }
    }
  }

  return { completed, total };
}

function sortedLists(lists) {
  const safeLists = Array.isArray(lists) ? lists : [];
  return [...safeLists].sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0));
}

export function overallTotals(data) {
  const cards = Array.isArray(data?.cards) ? data.cards : [];
  let completed = 0;
  let total = 0;

  for (const card of cards) {
    const counts = countCardItems(card);
    completed += counts.completed;
    total += counts.total;
  }

  const remaining = total - completed;
  const percent = computePercent(completed, total);
  return { total, completed, remaining, percent };
}

export function progressByList(data) {
  const lists = sortedLists(data?.lists);
  const cards = Array.isArray(data?.cards) ? data.cards : [];

  const totalsByListId = new Map();
  for (const list of lists) {
    totalsByListId.set(list.id, { completed: 0, total: 0 });
  }

  for (const card of cards) {
    const bucket = totalsByListId.get(card?.idList);
    if (!bucket) continue;
    const counts = countCardItems(card);
    bucket.completed += counts.completed;
    bucket.total += counts.total;
  }

  return lists.map((list, index) => {
    const bucket = totalsByListId.get(list.id);
    const completed = bucket.completed;
    const total = bucket.total;
    const remaining = total - completed;
    const percent = computePercent(completed, total);
    return {
      id: list.id,
      name: list.name || '',
      pos: list.pos ?? index,
      listIndex: index,
      completed,
      total,
      remaining,
      percent
    };
  });
}

export function progressByMember(data) {
  const members = Array.isArray(data?.members) ? data.members : [];
  const cards = Array.isArray(data?.cards) ? data.cards : [];

  // A card with several members counts its checklist items toward each assigned
  // member, so the sum of member totals may exceed the overall board total.
  const memberMap = new Map();
  for (const member of members) {
    memberMap.set(member.id, {
      id: member.id,
      fullName: member.fullName || '',
      initials: member.initials || '',
      completed: 0,
      total: 0
    });
  }

  for (const card of cards) {
    const counts = countCardItems(card);
    if (counts.total === 0) continue;

    const assignedIds = new Set(Array.isArray(card?.idMembers) ? card.idMembers : []);
    for (const memberId of assignedIds) {
      const entry = memberMap.get(memberId);
      if (!entry) continue;
      entry.completed += counts.completed;
      entry.total += counts.total;
    }
  }

  return [...memberMap.values()]
    .map((entry) => {
      const remaining = entry.total - entry.completed;
      const percent = computePercent(entry.completed, entry.total);
      return {
        ...entry,
        remaining,
        percent
      };
    })
    .sort((a, b) => {
      if (b.percent !== a.percent) return b.percent - a.percent;
      return a.fullName.localeCompare(b.fullName);
    });
}

export function cardsWithMostIncomplete(data, limit = 3) {
  const lists = sortedLists(data?.lists);
  const cards = Array.isArray(data?.cards) ? data.cards : [];

  const listMetaById = new Map();
  lists.forEach((list, index) => {
    listMetaById.set(list.id, {
      name: list.name || '',
      listIndex: index
    });
  });

  const ranked = [];
  for (const card of cards) {
    const counts = countCardItems(card);
    const incomplete = counts.total - counts.completed;
    if (counts.total === 0 || incomplete <= 0) continue;

    const listMeta = listMetaById.get(card?.idList) || { name: '', listIndex: 0 };
    ranked.push({
      id: card.id,
      name: card.name || '',
      idList: card.idList,
      listName: listMeta.name,
      listIndex: listMeta.listIndex,
      completed: counts.completed,
      total: counts.total,
      incomplete,
      percent: computePercent(counts.completed, counts.total)
    });
  }

  ranked.sort((a, b) => {
    if (b.incomplete !== a.incomplete) return b.incomplete - a.incomplete;
    return a.name.localeCompare(b.name);
  });

  if (typeof limit === 'number' && limit >= 0) {
    return ranked.slice(0, limit);
  }
  return ranked;
}
