/**
 * Real Trello data source (placeholder).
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

export class NotConnectedError extends Error {
  constructor(message = 'Trello board data source is not connected yet.') {
    super(message);
    this.name = 'NotConnectedError';
    this.code = 'NOT_CONNECTED';
  }
}

export function getOverviewData() {
  // TODO: list IDs come from t.lists('id', 'name', 'pos') and cards are fetched
  // via REST /1/boards/{id}/cards?checklists=all (capped at 1000 cards per call,
  // handle truncation) with the token flow later because checklist items are not
  // guaranteed in t.cards(). Do not implement it now.
  // TODO: members must exclude observers and deactivated members via the board
  // memberships API (/1/boards/{id}/memberships).
  return Promise.reject(new NotConnectedError());
}

export function openCard(_cardId) {
  // TODO: implement via t.showCard(cardId); verify on a real board whether it closes the modal.
  return Promise.reject(new NotConnectedError('Cannot open card: Trello client is not connected yet.'));
}
