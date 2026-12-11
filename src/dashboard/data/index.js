/**
 * Public data-source interface for the Checklist Progress Rollup dashboard.
 * Delegates to the stub module only when VITE_ENABLE_STUBS === 'true'.
 *
 * Data Contract:
 * getOverviewData(): Promise<{
 *   board: { id: string, name: string },
 *   lists: Array<{ id: string, name: string, pos: number }>, // open lists only, in board order
 *   members: Array<{ id: string, fullName: string, initials: string }>,
 *   cards: Array<{
 *     id: string,
 *     name: string,
 *     idList: string,
 *     idMembers: string[],
 *     checklists: Array<{
 *       id: string,
 *       name: string,
 *       items: Array<{ id: string, state: 'complete' | 'incomplete' }>
 *     }>
 *   }> // open cards only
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
