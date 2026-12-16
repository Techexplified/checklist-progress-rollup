import { CONFIG } from '../config.js';

const MAX_RAW_STRING_LENGTH = 4096;
const SUPPORTED_VERSION = 1;

function getAllowedDefaultViews() {
  return new Set(
    CONFIG.navItems
      .filter((item) => item.selectableAsDefault)
      .map((item) => item.id)
  );
}

export function getDefaultSettings() {
  return {
    defaultView: CONFIG.settingsDefaults.defaultView,
    autoRefresh: CONFIG.settingsDefaults.autoRefresh
  };
}

export function sanitizeSettings(raw) {
  const defaults = getDefaultSettings();
  let parsed = raw;

  if (typeof raw === 'string') {
    if (raw.length === 0 || raw.length > MAX_RAW_STRING_LENGTH) {
      return defaults;
    }
    try {
      parsed = JSON.parse(raw);
    } catch {
      return defaults;
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaults;
  }

  const hasOwn = Object.prototype.hasOwnProperty;

  // Reject incompatible future schema versions (v > 1) or invalid non-numeric v
  if (hasOwn.call(parsed, 'v')) {
    const rawVersion = parsed.v;
    if (
      typeof rawVersion !== 'number' ||
      !Number.isInteger(rawVersion) ||
      rawVersion < 1 ||
      rawVersion > SUPPORTED_VERSION
    ) {
      return defaults;
    }
  }

  const allowedViews = getAllowedDefaultViews();

  const rawView = hasOwn.call(parsed, 'defaultView') ? parsed.defaultView : undefined;
  const defaultView =
    typeof rawView === 'string' &&
    rawView.length <= 64 &&
    allowedViews.has(rawView)
      ? rawView
      : defaults.defaultView;

  const rawAutoRefresh = hasOwn.call(parsed, 'autoRefresh')
    ? parsed.autoRefresh
    : undefined;
  const autoRefresh =
    typeof rawAutoRefresh === 'boolean' ? rawAutoRefresh : defaults.autoRefresh;

  return {
    defaultView,
    autoRefresh
  };
}
