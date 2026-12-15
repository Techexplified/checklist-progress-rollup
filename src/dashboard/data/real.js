/**
 * Real Trello data source using the Trello Power-Up client library.
 *
 * Data Contract:
 * getOverviewData(): Promise<{
 *   board: { id: string, name: string },
 *   lists: Array<{ id: string, name: string }>, // open lists in board order (array order is the order; no pos)
 *   members: Array<{ id: string, fullName: string, initials: string }>,
 *   cards: Array<{
 *     id: string,
 *     name: string,
 *     idList: string,
 *     idMembers: string[],
 *     itemsTotal: number,
 *     itemsDone: number
 *   }>, // only cards with itemsTotal >= 1
 *   meta: { truncated: boolean, skippedCards: number }
 * }>
 *
 * openCard(cardId: string): Promise<void>
 */

import { getTrello } from '../../trello/client.js';
import { CONFIG } from '../config.js';
import { createDataError, ERROR_CODES } from './errors.js';
import { normalizeBoardData } from './normalize.js';

const MAX_CARD_ID_LENGTH = 128;

function withTrelloTimeout(promise, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timerId = globalThis.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(
        createDataError(
          ERROR_CODES.TRELLO_TIMEOUT,
          CONFIG.copy.errors.TRELLO_TIMEOUT
        )
      );
    }, timeoutMs);

    Promise.resolve(promise)
      .then((value) => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timerId);
        resolve(value);
      })
      .catch(() => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timerId);
        reject(
          createDataError(
            ERROR_CODES.TRELLO_UNAVAILABLE,
            CONFIG.copy.errors.TRELLO_UNAVAILABLE
          )
        );
      });
  });
}

export function getOverviewData() {
  const t = getTrello();
  if (!t) {
    return Promise.reject(
      createDataError(
        ERROR_CODES.NOT_IN_TRELLO,
        CONFIG.copy.errors.NOT_IN_TRELLO
      )
    );
  }

  const timeoutMs = CONFIG.trelloCallTimeoutMs;

  return Promise.all([
    withTrelloTimeout(t.board('id', 'name', 'members'), timeoutMs),
    withTrelloTimeout(t.lists('id', 'name'), timeoutMs),
    withTrelloTimeout(
      t.cards('id', 'name', 'idList', 'closed', 'members', 'badges'),
      timeoutMs
    )
  ]).then(([rawBoard, rawLists, rawCards]) =>
    normalizeBoardData(rawBoard, rawLists, rawCards)
  );
}

export function openCard(cardId) {
  const t = getTrello();
  if (!t) {
    return Promise.reject(
      createDataError(
        ERROR_CODES.NOT_IN_TRELLO,
        CONFIG.copy.errors.NOT_IN_TRELLO
      )
    );
  }

  if (
    typeof cardId !== 'string' ||
    cardId.trim().length === 0 ||
    cardId.length > MAX_CARD_ID_LENGTH
  ) {
    return Promise.reject(
      createDataError(ERROR_CODES.BAD_DATA, CONFIG.copy.errors.BAD_DATA)
    );
  }

  return Promise.resolve()
    .then(() => t.showCard(cardId))
    .then(() => Promise.resolve(t.closeModal()).catch(() => {}))
    .catch(() => {});
}
