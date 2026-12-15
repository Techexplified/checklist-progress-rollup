/**
 * Public data-source interface for the Checklist Progress Rollup dashboard.
 * Delegates to the stub module only when VITE_ENABLE_STUBS === 'true'.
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

import * as realSource from './real.js';

async function resolveDataSource() {
  if (import.meta.env.VITE_ENABLE_STUBS === 'true') {
    return import('./stub.js');
  }
  return realSource;
}

export async function getOverviewData() {
  const source = await resolveDataSource();
  return source.getOverviewData();
}

export async function openCard(cardId) {
  const source = await resolveDataSource();
  return source.openCard(cardId);
}
