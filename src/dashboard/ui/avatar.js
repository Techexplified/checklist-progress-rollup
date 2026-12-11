import { CONFIG } from '../config.js';

function hashMemberId(id) {
  const str = String(id || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function deriveInitials(fullName, providedInitials) {
  if (providedInitials && String(providedInitials).trim().length > 0) {
    return String(providedInitials).trim().slice(0, 2).toUpperCase();
  }
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function renderAvatar({ id, fullName, initials }) {
  const variants = CONFIG.avatarVariants;
  const variant = variants[hashMemberId(id) % variants.length];

  const avatar = document.createElement('span');
  avatar.className = `avatar avatar--${variant}`;
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = deriveInitials(fullName, initials);

  return avatar;
}
