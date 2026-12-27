/* Mospark Ads Website SDK v1.0.0 (Optional Explicit Event API) */
(function (global) {
  'use strict';
  if (global.MosparkAdsSDK && global.MosparkAdsSDK.__version) return;

  var ALLOWED_ORIGIN = "https://dotasknow.xyz";
  var MAX_PAYLOAD_BYTES = 1024;
  var ALLOWED_EVENTS = {
    level_complete: true,
    game_over: true,
    stage_transition: true,
    return_to_menu: true,
    quiz_complete: true,
    quiz_results: true,
    section_transition: true,
    natural_transition: true,
    reward_opportunity: true
  };

  function originPermitted() {
    if (!ALLOWED_ORIGIN) return true;
    try { return global.location && global.location.origin === ALLOWED_ORIGIN; }
    catch (e) { return false; }
  }

  function sanitizeMeta(meta) {
    if (!meta || typeof meta !== 'object') return {};
    var out = {};
    var keys = Object.keys(meta).slice(0, 8);
    for (var i = 0; i < keys.length; i++) {
      var k = String(keys[i]).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32);
      var v = meta[keys[i]];
      if (!k) continue;
      if (typeof v === 'string') out[k] = v.slice(0, 80);
      else if (typeof v === 'number' && isFinite(v)) out[k] = v;
      else if (typeof v === 'boolean') out[k] = v;
    }
    try {
      if (JSON.stringify(out).length > MAX_PAYLOAD_BYTES) return {};
    } catch (e) { return {}; }
    return out;
  }

  function emit(eventType, meta) {
    if (!originPermitted() || !ALLOWED_EVENTS[eventType]) {
      return Promise.resolve({ shown: false, reason: 'EVENT_NOT_ALLOWED' });
    }
    var detail = {
      eventType: eventType,
      source: 'explicit_sdk',
      meta: sanitizeMeta(meta),
      timestamp: Date.now()
    };
    if (global.__mosparkInteractionEngine && typeof global.__mosparkInteractionEngine.handleExplicitEvent === 'function') {
      return global.__mosparkInteractionEngine.handleExplicitEvent(detail);
    }
    try {
      global.dispatchEvent(new CustomEvent('mospark:explicit-ad-event', { detail: detail }));
    } catch (e) {}
    return Promise.resolve({ shown: false, reason: 'ENGINE_NOT_ATTACHED' });
  }

  var api = {
    __version: '1.0.0',
    onGameLevelCompleted: function (meta) { return emit('level_complete', meta); },
    onGameOver: function (meta) { return emit('game_over', meta); },
    onStageTransition: function (meta) { return emit('stage_transition', meta); },
    onReturnToMenu: function (meta) { return emit('return_to_menu', meta); },
    onQuizCompleted: function (meta) { return emit('quiz_complete', meta); },
    onQuizResultsShown: function (meta) { return emit('quiz_results', meta); },
    onNaturalTransition: function (meta) { return emit('natural_transition', meta); },
    onRewardOpportunity: function (meta) {
      return emit('reward_opportunity', Object.assign({ rewardOptIn: true }, sanitizeMeta(meta)));
    }
  };

  global.MosparkAdsSDK = api;
  // Also attach convenience aliases directly on window.MosparkAds without overwriting native plugin methods
  global.MosparkAds = Object.assign(global.MosparkAds || {}, {
    onGameLevelCompleted: api.onGameLevelCompleted,
    onQuizCompleted: api.onQuizCompleted,
    onRewardOpportunity: api.onRewardOpportunity,
    onNaturalTransition: api.onNaturalTransition
  });
})(typeof window !== 'undefined' ? window : this);
