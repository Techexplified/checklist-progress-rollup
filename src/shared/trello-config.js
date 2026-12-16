const viteEnv = import.meta.env || {};

export const APP_KEY = viteEnv.VITE_TRELLO_APP_KEY ?? '';
export const APP_NAME = 'Checklist Progress Rollup';
export const APP_AUTHOR = viteEnv.VITE_TRELLO_APP_AUTHOR ?? '';
export const BOARD_BUTTON_TEXT = 'Checklist Progress';
export const MODAL = {
  fullscreen: true,
  height: 720
};
