import { APP_AUTHOR, APP_KEY, APP_NAME } from '../shared/trello-config.js';

let trelloInstance = null;

export function initTrello() {
  if (
    typeof window === 'undefined' ||
    !window.TrelloPowerUp ||
    window.parent === window
  ) {
    return null;
  }

  if (!trelloInstance) {
    try {
      trelloInstance = window.TrelloPowerUp.iframe({
        appKey: APP_KEY,
        appName: APP_NAME,
        appAuthor: APP_AUTHOR
      });
    } catch {
      trelloInstance = null;
    }
  }

  return trelloInstance;
}

// TODO: expose for the real Trello data source (t.board, t.lists, t.cards, t.getRestApi, t.showCard) later.
export function getTrello() {
  return trelloInstance;
}
