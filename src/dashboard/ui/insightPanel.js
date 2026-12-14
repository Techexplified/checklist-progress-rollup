import { createIcon } from '../icons.js';

export function renderInsightTile({ variant, icon, title, body }) {
  const tile = document.createElement('article');
  tile.className = `insight-tile insight-tile--${variant}`;

  tile.appendChild(createIcon(icon, `insight-tile-icon insight-tile-icon--${variant}`));

  const textWrap = document.createElement('div');
  textWrap.className = 'insight-tile-text';

  const titleEl = document.createElement('h3');
  titleEl.className = 'insight-tile-title';
  titleEl.textContent = title;
  textWrap.appendChild(titleEl);

  const bodyEl = document.createElement('p');
  bodyEl.className = 'insight-tile-body';
  bodyEl.textContent = body;
  textWrap.appendChild(bodyEl);

  tile.appendChild(textWrap);
  return tile;
}

export function renderInsightPanel({ title, icon = 'barChart', tiles }) {
  const section = document.createElement('section');
  section.className = 'panel insight-panel';

  const header = document.createElement('div');
  header.className = 'panel-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'panel-title-wrap';
  titleWrap.appendChild(createIcon(icon, 'panel-title-icon insight-panel-icon'));

  const h2 = document.createElement('h2');
  h2.className = 'panel-title';
  h2.textContent = title;
  titleWrap.appendChild(h2);

  header.appendChild(titleWrap);
  section.appendChild(header);

  const countClass = `insight-tiles-grid--count-${Math.min(3, Math.max(1, tiles.length))}`;
  const grid = document.createElement('div');
  grid.className = `insight-tiles-grid ${countClass}`;
  for (const tileData of tiles) {
    grid.appendChild(renderInsightTile(tileData));
  }
  section.appendChild(grid);

  return section;
}
