import { CONFIG } from '../config.js';
import { createDataError, ERROR_CODES } from './errors.js';

const MAX_BOARD_NAME_LENGTH = 200;
const MAX_LIST_NAME_LENGTH = 200;
const MAX_CARD_NAME_LENGTH = 500;
const MAX_MEMBER_NAME_LENGTH = 200;
const MAX_ARRAY_MEMBERS_PER_CARD = 200;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function ownProp(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
}

function parseNonNegInt(value) {
  if (typeof value === 'string') {
    if (value.trim() === '') return null;
  } else if (typeof value !== 'number') {
    return null;
  }

  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
    return null;
  }
  return num;
}

function deriveInitials(fullName, providedInitials) {
  if (typeof providedInitials === 'string') {
    const trimmed = providedInitials.trim();
    if (trimmed.length >= 1 && trimmed.length <= 4) {
      return trimmed.slice(0, 2).toUpperCase();
    }
  }

  if (typeof fullName === 'string') {
    const parts = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 1) {
      const chars = parts[0].replace(/[^A-Za-z0-9]/g, '');
      if (chars.length > 0) {
        return chars.slice(0, 2).toUpperCase();
      }
    } else if (parts.length > 1) {
      const first = parts[0].replace(/[^A-Za-z0-9]/g, '');
      const last = parts[parts.length - 1].replace(/[^A-Za-z0-9]/g, '');
      const combined = `${first.slice(0, 1)}${last.slice(0, 1)}`.toUpperCase();
      if (combined.length > 0) {
        return combined;
      }
    }
  }

  return '?';
}

function normalizeMemberObject(rawMember) {
  if (!isPlainObject(rawMember)) return null;
  const id = ownProp(rawMember, 'id');
  if (typeof id !== 'string' || id.length === 0) return null;

  const rawFullName = ownProp(rawMember, 'fullName');
  const rawUsername = ownProp(rawMember, 'username');
  const rawInitials = ownProp(rawMember, 'initials');

  let displayName = '';
  if (typeof rawFullName === 'string' && rawFullName.trim().length > 0) {
    displayName = rawFullName.trim().slice(0, MAX_MEMBER_NAME_LENGTH);
  } else if (typeof rawUsername === 'string' && rawUsername.trim().length > 0) {
    displayName = rawUsername.trim().slice(0, MAX_MEMBER_NAME_LENGTH);
  }

  const fullName = displayName || 'Unknown member';
  const initials = displayName ? deriveInitials(displayName, rawInitials) : deriveInitials('', rawInitials);

  return {
    id,
    fullName,
    initials
  };
}

function mergeMemberRecord(existing, incoming) {
  if (!existing) return incoming;
  if (!incoming) return existing;

  const fullName =
    existing.fullName !== 'Unknown member' ? existing.fullName : incoming.fullName;
  const initials = existing.initials !== '?' ? existing.initials : incoming.initials;

  return {
    id: existing.id,
    fullName,
    initials
  };
}

export function normalizeBoardData(rawBoard, rawLists, rawCards) {
  const boardObj = isPlainObject(rawBoard) ? rawBoard : {};
  const rawBoardId = ownProp(boardObj, 'id');
  const rawBoardName = ownProp(boardObj, 'name');

  const boardId = typeof rawBoardId === 'string' ? rawBoardId : '';
  const boardName =
    typeof rawBoardName === 'string' && rawBoardName.trim().length > 0
      ? rawBoardName.trim().slice(0, MAX_BOARD_NAME_LENGTH)
      : 'Board';

  // Seed member registry from board.members
  const memberRegistry = new Map();
  const boardMembers = Array.isArray(ownProp(boardObj, 'members'))
    ? ownProp(boardObj, 'members')
    : [];
  for (const m of boardMembers) {
    const normalized = normalizeMemberObject(m);
    if (!normalized) continue;
    memberRegistry.set(
      normalized.id,
      mergeMemberRecord(memberRegistry.get(normalized.id), normalized)
    );
  }

  // Normalize lists, dropping duplicates and preserving returned board order
  const lists = [];
  const seenListIds = new Set();
  const safeRawLists = Array.isArray(rawLists) ? rawLists : [];
  for (const rawList of safeRawLists) {
    if (!isPlainObject(rawList)) continue;
    const id = ownProp(rawList, 'id');
    const name = ownProp(rawList, 'name');
    if (typeof id !== 'string' || id.length === 0 || typeof name !== 'string') {
      continue;
    }
    if (seenListIds.has(id)) continue;
    seenListIds.add(id);

    lists.push({
      id,
      name: name.trim().slice(0, MAX_LIST_NAME_LENGTH)
    });
  }

  // Normalize cards
  const safeRawCards = Array.isArray(rawCards) ? rawCards : [];
  const truncated = safeRawCards.length >= CONFIG.maxCardsNotice;

  const cards = [];
  const seenCardIds = new Set();
  const referencedMembers = new Map();
  let skippedCards = 0;
  let nonClosedCardsCount = 0;
  let cardsWithNumericCheckItems = 0;

  for (const rawCard of safeRawCards) {
    if (!isPlainObject(rawCard)) continue;
    if (ownProp(rawCard, 'closed') === true) continue;

    const id = ownProp(rawCard, 'id');
    if (typeof id !== 'string' || id.length === 0) continue;
    if (seenCardIds.has(id)) continue;
    seenCardIds.add(id);

    nonClosedCardsCount += 1;

    const rawName = ownProp(rawCard, 'name');
    const idList = ownProp(rawCard, 'idList');
    if (
      typeof rawName !== 'string' ||
      typeof idList !== 'string' ||
      idList.length === 0
    ) {
      skippedCards += 1;
      continue;
    }

    const badges = ownProp(rawCard, 'badges');
    if (!isPlainObject(badges)) {
      skippedCards += 1;
      continue;
    }

    const rawTotal = ownProp(badges, 'checkItems');
    const rawDone = ownProp(badges, 'checkItemsChecked');
    const total = parseNonNegInt(rawTotal);
    if (total !== null) {
      cardsWithNumericCheckItems += 1;
    }
    const done = parseNonNegInt(rawDone);

    if (total === null || done === null) {
      skippedCards += 1;
      continue;
    }

    if (total < 1) {
      continue;
    }

    const itemsDone = Math.min(done, total);
    const trimmedName = rawName.trim().slice(0, MAX_CARD_NAME_LENGTH);
    const cardName = trimmedName.length > 0 ? trimmedName : 'Untitled card';

    // Collect members referenced by this kept card
    const rawCardMembers = ownProp(rawCard, 'members');
    const cardMemberIds = [];
    const seenCardMemberIds = new Set();

    if (Array.isArray(rawCardMembers)) {
      const cap = Math.min(rawCardMembers.length, MAX_ARRAY_MEMBERS_PER_CARD);
      for (let i = 0; i < cap; i += 1) {
        const entry = rawCardMembers[i];
        if (typeof entry === 'string' && entry.length > 0) {
          if (memberRegistry.has(entry) && !seenCardMemberIds.has(entry)) {
            seenCardMemberIds.add(entry);
            cardMemberIds.push(entry);
            referencedMembers.set(entry, memberRegistry.get(entry));
          }
        } else if (isPlainObject(entry)) {
          const normalizedMember = normalizeMemberObject(entry);
          if (!normalizedMember) continue;
          const merged = mergeMemberRecord(
            normalizedMember,
            memberRegistry.get(normalizedMember.id)
          );
          memberRegistry.set(merged.id, merged);
          if (!seenCardMemberIds.has(merged.id)) {
            seenCardMemberIds.add(merged.id);
            cardMemberIds.push(merged.id);
          }
          referencedMembers.set(merged.id, merged);
        }
      }
    }

    cards.push({
      id,
      name: cardName,
      idList,
      idMembers: cardMemberIds,
      itemsTotal: total,
      itemsDone
    });
  }

  if (nonClosedCardsCount > 0 && cardsWithNumericCheckItems === 0) {
    throw createDataError(ERROR_CODES.BAD_DATA, 'Checklist counts unavailable');
  }

  return {
    board: {
      id: boardId,
      name: boardName
    },
    lists,
    members: [...referencedMembers.values()],
    cards,
    meta: {
      truncated,
      skippedCards
    }
  };
}
