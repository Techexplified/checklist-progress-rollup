import {
  APP_AUTHOR,
  APP_KEY,
  APP_NAME,
  BOARD_BUTTON_TEXT,
  MODAL
} from '../shared/trello-config.js';

function getBoardButtons() {
  const origin = window.location.origin;

  return [
    {
      icon: {
        // Trello "dark" is shown on dark board backgrounds (needs light icon);
        // "light" is shown on light board backgrounds (needs dark icon).
        dark: `${origin}/icons/rollup-icon-white.svg`,
        light: `${origin}/icons/rollup-icon-dark.svg`
      },
      text: BOARD_BUTTON_TEXT,
      callback(t) {
        return t
          .modal({
            url: './dashboard.html',
            fullscreen: MODAL.fullscreen,
            height: MODAL.height
          })
          .catch(() => {});
      }
    }
  ];
}

if (typeof window !== 'undefined' && window.TrelloPowerUp) {
  window.TrelloPowerUp.initialize(
    {
      'board-buttons': getBoardButtons
    },
    {
      appKey: APP_KEY,
      appName: APP_NAME,
      appAuthor: APP_AUTHOR
    }
  );
}
