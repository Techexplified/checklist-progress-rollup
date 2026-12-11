import { createIcon } from '../icons.js';

export function renderPanel({ title, icon, actionButton, body }) {
  const section = document.createElement('section');
  section.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'panel-title-wrap';
  if (icon) {
    titleWrap.appendChild(createIcon(icon, 'panel-title-icon'));
  }

  const h2 = document.createElement('h2');
  h2.className = 'panel-title';
  h2.textContent = title;
  titleWrap.appendChild(h2);

  header.appendChild(titleWrap);

  if (actionButton) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'panel-action-btn';

    const btnText = document.createElement('span');
    btnText.textContent = actionButton.label;
    btn.appendChild(btnText);

    if (actionButton.icon) {
      btn.appendChild(createIcon(actionButton.icon, 'panel-action-icon'));
    }

    btn.addEventListener('click', () => {
      actionButton.onClick();
    });
    header.appendChild(btn);
  }

  section.appendChild(header);

  if (body) {
    section.appendChild(body);
  }

  return section;
}
