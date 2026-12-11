import logoUrl from '../../assets/logo.png';
import { CONFIG } from '../config.js';
import { createIcon } from '../icons.js';

export function renderSidebar({ activeView, onSelectView }) {
  const aside = document.createElement('aside');
  aside.className = 'sidebar';
  aside.setAttribute('aria-label', 'Dashboard navigation');

  const brand = document.createElement('div');
  brand.className = 'sidebar-brand';

  const logoImg = document.createElement('img');
  logoImg.className = 'sidebar-logo';
  logoImg.src = logoUrl;
  logoImg.alt = '';
  logoImg.width = 40;
  logoImg.height = 40;
  brand.appendChild(logoImg);

  const brandText = document.createElement('div');
  brandText.className = 'sidebar-brand-text';
  for (const line of CONFIG.appNameLines) {
    const lineEl = document.createElement('span');
    lineEl.className = 'sidebar-brand-line';
    lineEl.textContent = line;
    brandText.appendChild(lineEl);
  }
  brand.appendChild(brandText);
  aside.appendChild(brand);

  const nav = document.createElement('nav');
  nav.className = 'sidebar-nav';
  nav.setAttribute('aria-label', 'Views');

  for (const item of CONFIG.navItems) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = item.id === activeView ? 'nav-btn is-active' : 'nav-btn';
    btn.setAttribute('aria-label', item.label);
    btn.title = item.label;
    if (item.id === activeView) {
      btn.setAttribute('aria-current', 'page');
    }

    btn.appendChild(createIcon(item.icon, 'nav-icon'));

    const labelSpan = document.createElement('span');
    labelSpan.className = 'nav-label';
    labelSpan.textContent = item.label;
    btn.appendChild(labelSpan);

    btn.addEventListener('click', () => {
      onSelectView(item.id);
    });

    nav.appendChild(btn);
  }

  aside.appendChild(nav);

  const wave = createIcon('sidebarWave', 'sidebar-wave');
  aside.appendChild(wave);

  return aside;
}
