import { CONFIG } from '../config.js';

export function renderChip({ text, listIndex }) {
  const variants = CONFIG.chipVariants;
  const safeIndex = Math.abs(Number(listIndex) || 0) % variants.length;
  const variant = variants[safeIndex];

  const chip = document.createElement('span');
  chip.className = `chip chip--${variant}`;
  chip.textContent = text;
  chip.title = text;

  return chip;
}
