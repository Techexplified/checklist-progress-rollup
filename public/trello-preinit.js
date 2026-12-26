// Experimental undocumented workaround for Trello power-up.min.js feature-gate
// initialization warnings. Can be reverted in one step by deleting this file
// and removing the two <script src="/trello-preinit.js"></script> tags.
window.__CRITERION__ = { getFeatureFlagOverride: function () { return false; } };
