/* Mospark Smart Website Interaction Recognition Engine v1.0.0 */
(function (global) {
  'use strict';
  if (global.__mosparkInteractionEngine) return;

  var CFG = {"allowedOrigin":"https://dotasknow.xyz","appCategory":"auto","buildId":"build-1798391098683-962169","hasConflictingExistingAds":true,"config":{"enabled":true,"requireHttps":true,"allowHeuristicRecognition":true,"respectExistingAds":true,"formatsEnabled":{"banner":true,"interstitial":true,"rewarded":true,"rewardedInterstitial":false,"native":false},"minInterstitialIntervalSeconds":90,"maxInterstitialsPerSession":4,"rewardedCooldownSeconds":15,"duplicateEventWindowMs":4000,"adExpirationMinutes":55,"failedRequestCooldownSeconds":45,"minTransitionsBeforeInterstitial":2,"pluginVersion":"1.0.0"}};
  var session = {
    interstitialsShown: 0,
    lastInterstitialAtMs: 0,
    lastRewardedAtMs: 0,
    lastFailedAtMs: 0,
    transitionCount: 0,
    recentSignatures: [],
    activeFullscreen: false
  };
  var cleanupFns = [];

  function isOriginAllowed() {
    if (!CFG.allowedOrigin) return false;
    try { return global.location && global.location.origin === CFG.allowedOrigin; }
    catch (e) { return false; }
  }

  function getNativePlugin() {
    try {
      var cap = global.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.MosparkAds) return cap.Plugins.MosparkAds;
      if (cap && cap.Plugins && cap.Plugins.AdMob) return cap.Plugins.AdMob;
    } catch (e) {}
    return null;
  }

  function isProtectedScreen() {
    try {
      var path = String(global.location && global.location.pathname || '').toLowerCase();
      if (/\/(login|signin|sign-in|signup|sign-up|auth|oauth|checkout|payment|billing|card)(\/|$)/i.test(path)) return true;
      var pw = document.querySelector('input[type="password"]');
      if (pw && pw.offsetParent !== null) return true;
      var cc = document.querySelector('input[autocomplete="cc-number"],input[name*="cardnumber" i]');
      if (cc && cc.offsetParent !== null) return true;
    } catch (e) {}
    return false;
  }

  function isInsideExistingAd(el) {
    if (!el || !el.closest) return false;
    try {
      return Boolean(el.closest('ins.adsbygoogle, [id^="google_ads_iframe"], [data-google-query-id], [class*="adsbygoogle"], iframe[src*="doubleclick"], iframe[src*="googlesyndication"], [data-ad-slot]'));
    } catch (e) { return false; }
  }

  function isInsideProtectedForm(el) {
    if (!el || !el.closest) return false;
    try {
      var form = el.closest('form');
      if (!form) return false;
      return Boolean(form.querySelector('input[type="password"], input[autocomplete="cc-number"], input[name*="cvv" i]'));
    } catch (e) { return false; }
  }

  function detectDynamicExistingAds() {
    try {
      return Boolean(document.querySelector('ins.adsbygoogle, script[src*="pagead2.googlesyndication.com"], script[src*="securepubads.g.doubleclick.net"]'));
    } catch (e) { return false; }
  }

  function canTrigger(eventType, source, signature, rewardOptIn) {
    var now = Date.now();
    if (!isOriginAllowed() || !CFG.config.enabled) return { allowed: false, format: 'none', reason: 'DISABLED_OR_ORIGIN_MISMATCH' };
    if (isProtectedScreen()) return { allowed: false, format: 'none', reason: 'PROTECTED_SCREEN' };
    if (session.activeFullscreen) return { allowed: false, format: 'none', reason: 'FULLSCREEN_ACTIVE' };
    if (source !== 'explicit_sdk' && !CFG.config.allowHeuristicRecognition) return { allowed: false, format: 'none', reason: 'HEURISTICS_OFF' };
    if ((CFG.hasConflictingExistingAds || (CFG.config.respectExistingAds && detectDynamicExistingAds())) && source !== 'explicit_sdk') {
      return { allowed: false, format: 'none', reason: 'EXISTING_ADS_PRESENT' };
    }
    session.recentSignatures = session.recentSignatures.filter(function (x) { return now - x.at < CFG.config.duplicateEventWindowMs; });
    if (signature && session.recentSignatures.some(function (x) { return x.sig === signature; })) {
      return { allowed: false, format: 'none', reason: 'DUPLICATE_EVENT' };
    }
    if (eventType === 'reward_opportunity') {
      if (!CFG.config.formatsEnabled.rewarded || rewardOptIn === false) return { allowed: false, format: 'none', reason: 'REWARDED_DISABLED' };
      if (session.lastRewardedAtMs > 0 && now - session.lastRewardedAtMs < CFG.config.rewardedCooldownSeconds * 1000) return { allowed: false, format: 'none', reason: 'REWARDED_COOLDOWN' };
      if (session.lastFailedAtMs > 0 && now - session.lastFailedAtMs < CFG.config.failedRequestCooldownSeconds * 1000) return { allowed: false, format: 'none', reason: 'FAILURE_BACKOFF' };
      session.recentSignatures.push({ sig: signature, at: now });
      return { allowed: true, format: 'rewarded', reason: 'OK' };
    }
    if (!CFG.config.formatsEnabled.interstitial) return { allowed: false, format: 'none', reason: 'INTERSTITIAL_DISABLED' };
    session.transitionCount += 1;
    if (source !== 'explicit_sdk' && session.transitionCount < CFG.config.minTransitionsBeforeInterstitial) {
      return { allowed: false, format: 'none', reason: 'WARMUP_THRESHOLD' };
    }
    if (session.interstitialsShown >= CFG.config.maxInterstitialsPerSession) return { allowed: false, format: 'none', reason: 'SESSION_CAP' };
    if (session.lastInterstitialAtMs > 0 && now - session.lastInterstitialAtMs < CFG.config.minInterstitialIntervalSeconds * 1000) {
      return { allowed: false, format: 'none', reason: 'INTERVAL_COOLDOWN' };
    }
    if (session.lastFailedAtMs > 0 && now - session.lastFailedAtMs < CFG.config.failedRequestCooldownSeconds * 1000) {
      return { allowed: false, format: 'none', reason: 'FAILURE_BACKOFF' };
    }
    session.recentSignatures.push({ sig: signature, at: now });
    return { allowed: true, format: 'interstitial', reason: 'OK' };
  }

  function recordLocalEvent(info) {
    try {
      global.dispatchEvent(new CustomEvent('mospark:interaction-event', { detail: info }));
    } catch (e) {}
  }

  async function requestNativeAd(format, eventType, source, meta) {
    var plugin = getNativePlugin();
    if (!plugin) {
      recordLocalEvent({ buildId: CFG.buildId, eventType: eventType, source: source, decision: format, allowed: false, reason: 'NATIVE_PLUGIN_UNAVAILABLE' });
      return { shown: false, reason: 'NATIVE_PLUGIN_UNAVAILABLE' };
    }
    session.activeFullscreen = true;
    try {
      if (format === 'rewarded') {
        if (typeof plugin.showRewarded === 'function') {
          var rew = await plugin.showRewarded({ eventType: eventType, meta: meta || {} });
          session.lastRewardedAtMs = Date.now();
          recordLocalEvent({ buildId: CFG.buildId, eventType: eventType, source: source, decision: format, allowed: true, reason: 'SHOWN' });
          return { shown: true, reward: rew || null };
        }
        return { shown: false, reason: 'METHOD_UNAVAILABLE' };
      }
      if (typeof plugin.showInterstitial === 'function') {
        await plugin.showInterstitial({ eventType: eventType });
        session.interstitialsShown += 1;
        session.lastInterstitialAtMs = Date.now();
        recordLocalEvent({ buildId: CFG.buildId, eventType: eventType, source: source, decision: format, allowed: true, reason: 'SHOWN' });
        return { shown: true };
      }
      return { shown: false, reason: 'METHOD_UNAVAILABLE' };
    } catch (err) {
      session.lastFailedAtMs = Date.now();
      recordLocalEvent({ buildId: CFG.buildId, eventType: eventType, source: source, decision: format, allowed: false, reason: 'AD_FAILED_FAIL_OPEN' });
      return { shown: false, reason: 'AD_FAILED_FAIL_OPEN' };
    } finally {
      session.activeFullscreen = false;
    }
  }

  function handleExplicitEvent(detail) {
    var et = String(detail && detail.eventType || '');
    var sig = 'sdk:' + et + ':' + (global.location && global.location.pathname || '');
    var decision = canTrigger(et, 'explicit_sdk', sig, Boolean(detail && detail.meta && detail.meta.rewardOptIn !== false));
    if (!decision.allowed) {
      recordLocalEvent({ buildId: CFG.buildId, eventType: et, source: 'explicit_sdk', decision: 'none', allowed: false, reason: decision.reason });
      return Promise.resolve({ shown: false, reason: decision.reason });
    }
    return requestNativeAd(decision.format, et, 'explicit_sdk', detail && detail.meta);
  }

  function classifyElementText(el) {
    if (!el) return '';
    return String((el.getAttribute && el.getAttribute('aria-label')) || '') + ' ' + String(el.textContent || '').slice(0, 120);
  }

  function attachPassiveListeners() {
    // Passive listener ONLY — NEVER calls preventDefault() or alters links/forms/JS!
    var onClick = function (ev) {
      try {
        if (!isOriginAllowed() || !ev.target || !ev.target.closest) return;
        var el = ev.target.closest('button, a, [role="button"], [data-ad-trigger]');
        if (!el) return;
        var tag = String(el.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable) return;
        if (isInsideExistingAd(el) || isInsideProtectedForm(el) || isProtectedScreen()) return;
        if (tag === 'a' && el.href && /^https?:\/\//i.test(el.href)) {
          try { if (new URL(el.href).origin !== CFG.allowedOrigin) return; } catch (e) { return; }
          return; // Evaluate transitions post-navigation, never hijack links
        }
        var label = classifyElementText(el).trim().toLowerCase();
        var trig = el.getAttribute && el.getAttribute('data-ad-trigger');
        if (trig === 'rewarded') {
          void handleExplicitEvent({ eventType: 'reward_opportunity', meta: { rewardOptIn: true } });
          return;
        }
        if (trig === 'interstitial' || trig === 'transition') {
          void handleExplicitEvent({ eventType: 'natural_transition', meta: {} });
          return;
        }
        if (/\b(jump|shoot|fire|move|left|right|up|down|pause|attack|dash|brake|accelerate)\b/.test(label)) return;
        var matchedType = '';
        if (/\b(watch\s+(an\s+)?ad|extra\s+life|revive|bonus\s+attempt|unlock\s+bonus)\b/.test(label)) matchedType = 'reward_opportunity';
        else if (/\b(next\s+level|level\s+complete|stage\s+clear)\b/.test(label)) matchedType = 'level_complete';
        else if (/\b(game\s+over|play\s+again|retry\s+level|main\s+menu)\b/.test(label)) matchedType = /menu/.test(label) ? 'return_to_menu' : 'game_over';
        else if (/\b(quiz\s+complete|view\s+results|see\s+results|finish\s+quiz)\b/.test(label)) matchedType = 'quiz_results';
        if (!matchedType) return;
        var sig = 'dom:' + matchedType + ':' + label.slice(0, 40);
        var decision = canTrigger(matchedType, 'dom_semantic', sig, matchedType === 'reward_opportunity');
        if (decision.allowed) {
          // Run asynchronously after original click completes
          global.setTimeout(function () { void requestNativeAd(decision.format, matchedType, 'dom_semantic', {}); }, 120);
        }
      } catch (e) {}
    };
    document.addEventListener('click', onClick, { capture: false, passive: true });
    cleanupFns.push(function () { document.removeEventListener('click', onClick, false); });

    // SPA Navigation monitoring (pushState / replaceState / popstate / hashchange)
    var lastUrl = String(global.location && global.location.href || '');
    var onNav = function () {
      try {
        var nextUrl = String(global.location && global.location.href || '');
        if (!nextUrl || nextUrl === lastUrl) return;
        lastUrl = nextUrl;
        if (!isOriginAllowed() || isProtectedScreen()) return;
        var sig = 'nav:' + (global.location && global.location.pathname || '');
        var decision = canTrigger('navigation_change', 'spa_navigation', sig, false);
        if (decision.allowed) {
          global.setTimeout(function () { void requestNativeAd(decision.format, 'navigation_change', 'spa_navigation', { path: global.location.pathname }); }, 250);
        }
      } catch (e) {}
    };
    global.addEventListener('popstate', onNav);
    global.addEventListener('hashchange', onNav);
    var origPush = history.pushState;
    var origReplace = history.replaceState;
    if (typeof origPush === 'function') {
      history.pushState = function () {
        var r = origPush.apply(this, arguments);
        onNav();
        return r;
      };
    }
    if (typeof origReplace === 'function') {
      history.replaceState = function () {
        var r = origReplace.apply(this, arguments);
        onNav();
        return r;
      };
    }
    cleanupFns.push(function () {
      global.removeEventListener('popstate', onNav);
      global.removeEventListener('hashchange', onNav);
      if (typeof origPush === 'function') history.pushState = origPush;
      if (typeof origReplace === 'function') history.replaceState = origReplace;
    });

    // MutationObserver for dynamic SPA results / game-over banners (throttled)
    if (typeof MutationObserver === 'function' && document.body) {
      var mutTimer = null;
      var observer = new MutationObserver(function () {
        if (mutTimer) return;
        mutTimer = global.setTimeout(function () {
          mutTimer = null;
          try {
            if (!isOriginAllowed() || isProtectedScreen()) return;
            var hit = document.querySelector('[data-mospark-event], [data-game-state="over"], [data-game-state="complete"]');
            if (!hit) return;
            var rawEvent = hit.getAttribute('data-mospark-event') || (hit.getAttribute('data-game-state') === 'complete' ? 'level_complete' : 'game_over');
            var sig = 'mut:' + rawEvent + ':' + (global.location && global.location.pathname || '');
            var decision = canTrigger(rawEvent, 'mutation_observer', sig, false);
            if (decision.allowed) void requestNativeAd(decision.format, rawEvent, 'mutation_observer', {});
          } catch (e) {}
        }, 600);
      });
      observer.observe(document.body, { childList: true, subtree: true });
      cleanupFns.push(function () { observer.disconnect(); if (mutTimer) global.clearTimeout(mutTimer); });
    }
  }

  function onExplicitDomEvent(ev) {
    if (ev && ev.detail) void handleExplicitEvent(ev.detail);
  }
  global.addEventListener('mospark:explicit-ad-event', onExplicitDomEvent);
  cleanupFns.push(function () { global.removeEventListener('mospark:explicit-ad-event', onExplicitDomEvent); });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachPassiveListeners, { once: true });
  } else {
    attachPassiveListeners();
  }

  global.__mosparkInteractionEngine = {
    version: '1.0.0',
    allowedOrigin: CFG.allowedOrigin,
    handleExplicitEvent: handleExplicitEvent,
    getSessionState: function () { return Object.assign({}, session); },
    destroy: function () {
      for (var i = 0; i < cleanupFns.length; i++) {
        try { cleanupFns[i](); } catch (e) {}
      }
      cleanupFns = [];
      delete global.__mosparkInteractionEngine;
    }
  };
})(typeof window !== 'undefined' ? window : this);
