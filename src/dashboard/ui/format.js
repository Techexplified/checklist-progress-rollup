export function clampPercent(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function formatCount(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-US');
}

export function formatPercent(value) {
  return `${clampPercent(value)}%`;
}

export function formatRatio(completed, total) {
  return `${formatCount(completed)} / ${formatCount(total)}`;
}

export function formatRatioWithPercent(completed, total, percent) {
  return `${formatRatio(completed, total)} (${formatPercent(percent)})`;
}

export function pluralWord(count, singular, plural) {
  return Number(count) === 1 ? singular : plural;
}

export function formatTemplate(template, vars = {}) {
  return String(template || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      return String(vars[key]);
    }
    return match;
  });
}
