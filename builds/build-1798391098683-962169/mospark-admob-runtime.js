/* Mospark Compliant AdMob Runtime Bridge (Single-Publisher, Capacitor 7 + @capacitor-community/admob) */
(function () {
  if (window.__MOSPARK_ADMOB_BRIDGE_LOADED__) return;
  window.__MOSPARK_ADMOB_BRIDGE_LOADED__ = true;

  var cfg = {
    enabled: true,
    buildId: "build-1798391098683-962169",
    configurationVersion: 2,
    monetizationMode: "customer_owned_single_publisher",
    subscriptionPlan: "free",
    platformAllocation: 30,
    customerAllocation: 70,
    appId: "ca-app-pub-1621437411635895~8202699272",
    testMode: false,
    hasLiveUnit: true,
    cooldownMs: 30000,
    bannerEnabled: true,
    bannerUnitId: "ca-app-pub-1621437411635895/9566080276",
    bannerPosition: 'BOTTOM_CENTER',
    interstitialEnabled: true,
    interstitialUnitId: "ca-app-pub-1621437411635895/6698045914",
    rewardedEnabled: true,
    rewardedUnitId: "ca-app-pub-1621437411635895/7437366805",
    rewardedInterstitialEnabled: true,
    rewardedInterstitialUnitId: "ca-app-pub-1621437411635895/8829385230",
    appOpenEnabled: true,
    appOpenUnitId: "ca-app-pub-1621437411635895/4485620312",
    nativeEnabled: false,
    nativeUnitId: ""
  };

  var MAX_BANNER_RETRIES = 2;
  var initialized = false;
  var initializing = false;
  var initAttempts = 0;
  var consentGranted = true;
  var consentStatus = 'UNKNOWN';
  var bannerShown = false;
  var bannerAttempts = 0;
  var bannerRetryTimer = null;
  var lastFullscreenAt = 0;
  var lastFailAtByFormat = {};
  var inFlightByPlacement = {};
  var inFlightFullscreen = false;
  var listenersAttached = false;
  var listenerHandles = [];
  var explicitClickHandler = null;
  var visibilityHandler = null;
  var lifecycleByFormat = {
    init: 'IDLE',
    banner: 'IDLE',
    interstitial: 'IDLE',
    rewarded: 'IDLE',
    rewardedInterstitial: 'IDLE',
    appOpen: 'IDLE',
    native: 'IDLE'
  };
  var diagnostics = [];
  var lastStatus = { format: 'init', state: 'IDLE', ok: null, code: null, message: '', at: 0 };

  function pushDiagnostic(entry) {
    diagnostics.push(entry);
    if (diagnostics.length > 50) diagnostics.shift();
  }

  function transitionState(format, state, err) {
    lifecycleByFormat[format] = state;
    var code = null;
    var msg = '';
    if (err) {
      code = typeof err.code !== 'undefined' && err.code !== null ? String(err.code) : (err.errorCode || 'ADMOB_SDK_ERROR');
      msg = String(err.message || err.error || err).slice(0, 240);
      console.warn('[Mospark AdMob][' + format + '][' + state + ']', code, msg);
    }
    var ok = state === 'LOADED' || state === 'IMPRESSION_RECORDED' || state === 'DISMISSED';
    var entry = { format: format, state: state, ok: state === 'FAILED' ? false : (ok ? true : null), code: code, message: msg, at: Date.now() };
    lastStatus = entry;
    pushDiagnostic(entry);
    try {
      window.dispatchEvent(new CustomEvent('mospark:admob-lifecycle', { detail: entry }));
    } catch (e) {}
  }

  function getPlugin() {
    return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins.AdMob : null;
  }

  function isGoogleTestId(id) {
    return /^ca-app-pub-3940256099942544(?:[~/])/.test(String(id || '').trim());
  }

  function withTestFlag(opts) {
    opts.isTesting = Boolean(opts && opts.adId && isGoogleTestId(opts.adId));
    return opts;
  }

  function classifyError(err) {
    var txt = String((err && (err.message || err.error)) || err || '').toLowerCase();
    if (/no fill|no ad config|code=3/.test(txt)) return 'ADMOB_NO_FILL';
    if (/network|offline|timeout|code=2/.test(txt)) return 'ADMOB_NETWORK_ERROR';
    if (/consent|ump|eea|gdpr/.test(txt)) return 'ADMOB_CONSENT_REQUIRED';
    return 'ADMOB_SDK_INIT_FAILED';
  }

  function canShowFullscreen(format) {
    if (!consentGranted || inFlightFullscreen || inFlightByPlacement[format]) return false;
    var now = Date.now();
    if (lastFullscreenAt > 0 && now - lastFullscreenAt < cfg.cooldownMs) return false;
    var lastFail = lastFailAtByFormat[format] || 0;
    if (lastFail > 0 && now - lastFail < 15000) return false;
    return true;
  }

  async function requestConsent() {
    var AdMob = getPlugin();
    if (!AdMob || typeof AdMob.requestConsentInfo !== 'function') {
      consentStatus = 'NOT_REQUIRED_OR_UNAVAILABLE';
      consentGranted = true;
      return { status: consentStatus, granted: true };
    }
    try {
      var info = await AdMob.requestConsentInfo({});
      consentStatus = (info && info.status) ? String(info.status) : 'UNKNOWN';
      if (info && info.isConsentFormAvailable && consentStatus === 'REQUIRED' && typeof AdMob.showConsentForm === 'function') {
        var formRes = await AdMob.showConsentForm();
        consentStatus = (formRes && formRes.status) ? String(formRes.status) : 'OBTAINED';
      }
      consentGranted = consentStatus !== 'REQUIRED';
      return { status: consentStatus, granted: consentGranted };
    } catch (err) {
      consentStatus = 'ERROR';
      transitionState('init', 'FAILED', { code: 'ADMOB_CONSENT_REQUIRED', message: String(err && err.message || err) });
      return { status: consentStatus, granted: consentGranted };
    }
  }

  function scheduleBannerRetry() {
    if (bannerAttempts >= MAX_BANNER_RETRIES || bannerRetryTimer || bannerShown) return;
    var delay = bannerAttempts === 1 ? 8000 : 25000;
    bannerRetryTimer = window.setTimeout(function () {
      bannerRetryTimer = null;
      void showBannerInternal();
    }, delay);
  }

  async function showBannerInternal() {
    var AdMob = getPlugin();
    if (!AdMob || !cfg.enabled || !cfg.bannerEnabled || !cfg.bannerUnitId || !consentGranted) return false;
    if (bannerShown || inFlightByPlacement.banner) return false;
    inFlightByPlacement.banner = true;
    bannerAttempts += 1;
    transitionState('banner', 'REQUESTED', null);
    try {
      await AdMob.showBanner(withTestFlag({
        adId: cfg.bannerUnitId,
        adSize: 'ADAPTIVE_BANNER',
        position: cfg.bannerPosition,
        margin: 0
      }));
      // Note: Do NOT record IMPRESSION_RECORDED here — wait for SDK impression/loaded callback!
      bannerShown = true;
      transitionState('banner', 'LOADED', null);
      return true;
    } catch (err) {
      var code = classifyError(err);
      lastFailAtByFormat.banner = Date.now();
      transitionState('banner', 'FAILED', { code: code, message: String(err && err.message || err) });
      if (code === 'ADMOB_NETWORK_ERROR') scheduleBannerRetry();
      return false;
    } finally {
      inFlightByPlacement.banner = false;
    }
  }

  async function hideBannerInternal() {
    var AdMob = getPlugin();
    if (!AdMob || typeof AdMob.hideBanner !== 'function') return false;
    try {
      await AdMob.hideBanner();
      bannerShown = false;
      transitionState('banner', 'DISMISSED', null);
      return true;
    } catch (err) {
      transitionState('banner', 'FAILED', err);
      return false;
    }
  }

  async function showInterstitialInternal() {
    var AdMob = getPlugin();
    if (!AdMob || !cfg.enabled || !cfg.interstitialEnabled || !cfg.interstitialUnitId) return false;
    if (!canShowFullscreen('interstitial')) return false;
    inFlightFullscreen = true;
    inFlightByPlacement.interstitial = true;
    transitionState('interstitial', 'REQUESTED', null);
    try {
      await AdMob.prepareInterstitial(withTestFlag({ adId: cfg.interstitialUnitId }));
      transitionState('interstitial', 'LOADED', null);
      await AdMob.showInterstitial();
      lastFullscreenAt = Date.now();
      return true;
    } catch (err) {
      lastFailAtByFormat.interstitial = Date.now();
      transitionState('interstitial', 'FAILED', { code: classifyError(err), message: String(err && err.message || err) });
      return false;
    } finally {
      inFlightByPlacement.interstitial = false;
      inFlightFullscreen = false;
    }
  }

  async function showRewardedInternal() {
    var AdMob = getPlugin();
    if (!AdMob || !cfg.enabled || !cfg.rewardedEnabled || !cfg.rewardedUnitId) return null;
    if (!consentGranted || inFlightFullscreen || inFlightByPlacement.rewarded) return null;
    inFlightFullscreen = true;
    inFlightByPlacement.rewarded = true;
    transitionState('rewarded', 'REQUESTED', null);
    try {
      await AdMob.prepareRewardVideoAd(withTestFlag({ adId: cfg.rewardedUnitId }));
      transitionState('rewarded', 'LOADED', null);
      var res = await AdMob.showRewardVideoAd();
      lastFullscreenAt = Date.now();
      return res;
    } catch (err) {
      lastFailAtByFormat.rewarded = Date.now();
      transitionState('rewarded', 'FAILED', { code: classifyError(err), message: String(err && err.message || err) });
      return null;
    } finally {
      inFlightByPlacement.rewarded = false;
      inFlightFullscreen = false;
    }
  }

  async function showRewardedInterstitialInternal() {
    var AdMob = getPlugin();
    if (!AdMob || !cfg.enabled || !cfg.rewardedInterstitialEnabled || !cfg.rewardedInterstitialUnitId) return null;
    if (!canShowFullscreen('rewardedInterstitial')) return null;
    inFlightFullscreen = true;
    inFlightByPlacement.rewardedInterstitial = true;
    transitionState('rewardedInterstitial', 'REQUESTED', null);
    try {
      if (typeof AdMob.prepareRewardInterstitialAd === 'function' && typeof AdMob.showRewardInterstitialAd === 'function') {
        await AdMob.prepareRewardInterstitialAd(withTestFlag({ adId: cfg.rewardedInterstitialUnitId }));
        transitionState('rewardedInterstitial', 'LOADED', null);
        var riRes = await AdMob.showRewardInterstitialAd();
        lastFullscreenAt = Date.now();
        return riRes;
      }
      throw new Error('Rewarded Interstitial API unavailable in installed Capacitor AdMob plugin.');
    } catch (err) {
      lastFailAtByFormat.rewardedInterstitial = Date.now();
      transitionState('rewardedInterstitial', 'FAILED', { code: classifyError(err), message: String(err && err.message || err) });
      return null;
    } finally {
      inFlightByPlacement.rewardedInterstitial = false;
      inFlightFullscreen = false;
    }
  }

  async function showAppOpenInternal() {
    var AdMob = getPlugin();
    if (!AdMob || !cfg.enabled || !cfg.appOpenEnabled || !cfg.appOpenUnitId) return false;
    if (!canShowFullscreen('appOpen')) return false;
    inFlightFullscreen = true;
    inFlightByPlacement.appOpen = true;
    transitionState('appOpen', 'REQUESTED', null);
    try {
      if (typeof AdMob.loadAppOpen === 'function' && typeof AdMob.showAppOpen === 'function') {
        await AdMob.loadAppOpen(withTestFlag({ adId: cfg.appOpenUnitId }));
        transitionState('appOpen', 'LOADED', null);
        await AdMob.showAppOpen({ adId: cfg.appOpenUnitId });
        lastFullscreenAt = Date.now();
        return true;
      }
      throw new Error('App Open API unavailable in installed Capacitor AdMob plugin.');
    } catch (err) {
      lastFailAtByFormat.appOpen = Date.now();
      transitionState('appOpen', 'FAILED', { code: classifyError(err), message: String(err && err.message || err) });
      return false;
    } finally {
      inFlightByPlacement.appOpen = false;
      inFlightFullscreen = false;
    }
  }

  function attachLifecycleListeners(AdMob) {
    if (listenersAttached || !AdMob || typeof AdMob.addListener !== 'function') return;
    listenersAttached = true;
    var bindings = [
      ['bannerAdLoaded', 'banner', 'LOADED'],
      ['bannerAdOpened', 'banner', 'IMPRESSION_RECORDED'],
      ['bannerAdClosed', 'banner', 'DISMISSED'],
      ['bannerAdFailedToLoad', 'banner', 'FAILED'],
      ['interstitialAdLoaded', 'interstitial', 'LOADED'],
      ['interstitialAdShowed', 'interstitial', 'IMPRESSION_RECORDED'],
      ['interstitialAdDismissed', 'interstitial', 'DISMISSED'],
      ['interstitialAdFailedToLoad', 'interstitial', 'FAILED'],
      ['onRewardedVideoAdLoaded', 'rewarded', 'LOADED'],
      ['onRewardedVideoAdShowed', 'rewarded', 'IMPRESSION_RECORDED'],
      ['onRewardedVideoAdDismissed', 'rewarded', 'DISMISSED'],
      ['onRewardedVideoAdFailedToLoad', 'rewarded', 'FAILED'],
      ['onRewardInterstitialAdLoaded', 'rewardedInterstitial', 'LOADED'],
      ['onRewardInterstitialAdShowed', 'rewardedInterstitial', 'IMPRESSION_RECORDED'],
      ['onRewardInterstitialAdDismissed', 'rewardedInterstitial', 'DISMISSED'],
      ['onRewardInterstitialAdFailedToLoad', 'rewardedInterstitial', 'FAILED'],
      ['appOpenAdLoaded', 'appOpen', 'LOADED'],
      ['appOpenAdShowed', 'appOpen', 'IMPRESSION_RECORDED'],
      ['appOpenAdDismissed', 'appOpen', 'DISMISSED'],
      ['appOpenAdFailedToLoad', 'appOpen', 'FAILED']
    ];
    for (var i = 0; i < bindings.length; i++) {
      (function (evName, fmt, state) {
        try {
          var handle = AdMob.addListener(evName, function (info) {
            transitionState(fmt, state, state === 'FAILED' ? (info || { message: evName }) : null);
            if (fmt === 'banner' && state === 'FAILED') {
              bannerShown = false;
              inFlightByPlacement.banner = false;
            }
            if (state === 'DISMISSED' && fmt !== 'banner') {
              inFlightByPlacement[fmt] = false;
              inFlightFullscreen = false;
            }
          });
          if (handle && typeof handle.then === 'function') {
            handle.then(function (h) { listenerHandles.push(h); }).catch(function () {});
          } else if (handle) {
            listenerHandles.push(handle);
          }
        } catch (e) {}
      })(bindings[i][0], bindings[i][1], bindings[i][2]);
    }
  }

  function attachExplicitTriggers() {
    // Only respond to explicit developer-declared data-ad-trigger attributes (never hijack arbitrary buttons!)
    explicitClickHandler = function (ev) {
      if (!initialized || !cfg.enabled || !ev.target || !ev.target.closest) return;
      var el = ev.target.closest('[data-ad-trigger]');
      if (!el || el.hasAttribute('data-ad-disabled')) return;
      var kind = el.getAttribute('data-ad-trigger');
      if (kind === 'interstitial' && cfg.interstitialEnabled) void showInterstitialInternal();
      else if (kind === 'rewarded' && cfg.rewardedEnabled) void showRewardedInternal();
      else if (kind === 'rewardedInterstitial' && cfg.rewardedInterstitialEnabled) void showRewardedInterstitialInternal();
      else if (kind === 'appOpen' && cfg.appOpenEnabled) void showAppOpenInternal();
    };
    document.addEventListener('click', explicitClickHandler, false);

    visibilityHandler = function () {
      if (initialized && cfg.enabled && cfg.appOpenEnabled && document.visibilityState === 'visible') {
        void showAppOpenInternal();
      }
    };
    document.addEventListener('visibilitychange', visibilityHandler);
  }

  async function initAds() {
    if (!cfg.enabled || initialized || initializing) return false;
    var AdMob = getPlugin();
    if (!AdMob) {
      initAttempts += 1;
      if (initAttempts < 8) {
        window.setTimeout(function () { void initAds(); }, 500);
      } else {
        transitionState('init', 'FAILED', { code: 'ADMOB_SDK_INIT_FAILED', message: 'Capacitor AdMob plugin not available.' });
      }
      return false;
    }
    initializing = true;
    transitionState('init', 'REQUESTED', null);
    try {
      await requestConsent();
      attachLifecycleListeners(AdMob);
      await AdMob.initialize(!cfg.hasLiveUnit && cfg.testMode ? { initializeForTesting: true } : {});
      initialized = true;
      transitionState('init', 'LOADED', null);
      attachExplicitTriggers();
      if (cfg.bannerEnabled && consentGranted) {
        void showBannerInternal();
      }
      return true;
    } catch (err) {
      transitionState('init', 'FAILED', { code: 'ADMOB_SDK_INIT_FAILED', message: String(err && err.message || err) });
      return false;
    } finally {
      initializing = false;
    }
  }

  function destroy() {
    if (bannerRetryTimer) {
      window.clearTimeout(bannerRetryTimer);
      bannerRetryTimer = null;
    }
    if (explicitClickHandler) {
      document.removeEventListener('click', explicitClickHandler, false);
      explicitClickHandler = null;
    }
    if (visibilityHandler) {
      document.removeEventListener('visibilitychange', visibilityHandler);
      visibilityHandler = null;
    }
    for (var i = 0; i < listenerHandles.length; i++) {
      try {
        if (listenerHandles[i] && typeof listenerHandles[i].remove === 'function') listenerHandles[i].remove();
      } catch (e) {}
    }
    listenerHandles = [];
    listenersAttached = false;
    initialized = false;
  }

  window.MosparkAds = {
    initialize: initAds,
    destroy: destroy,
    requestConsent: requestConsent,
    getConsentStatus: function () { return { status: consentStatus, granted: consentGranted }; },
    getConfigSummary: function () {
      return {
        enabled: cfg.enabled,
        configurationVersion: cfg.configurationVersion,
        monetizationMode: cfg.monetizationMode,
        subscriptionPlan: cfg.subscriptionPlan,
        platformAllocation: cfg.platformAllocation,
        customerAllocation: cfg.customerAllocation,
        testMode: cfg.testMode,
        formats: {
          banner: cfg.bannerEnabled,
          interstitial: cfg.interstitialEnabled,
          rewarded: cfg.rewardedEnabled,
          rewardedInterstitial: cfg.rewardedInterstitialEnabled,
          appOpen: cfg.appOpenEnabled,
          native: cfg.nativeEnabled
        }
      };
    },
    getLifecycleStates: function () { return Object.assign({}, lifecycleByFormat); },
    getDiagnostics: function () { return diagnostics.slice(); },
    getLastStatus: function () { return lastStatus; },
    getNativePlacement: function () {
      return cfg.nativeEnabled && cfg.nativeUnitId ? { unitId: cfg.nativeUnitId, testMode: isGoogleTestId(cfg.nativeUnitId) } : null;
    },
    showBanner: showBannerInternal,
    hideBanner: hideBannerInternal,
    showAppOpen: showAppOpenInternal,
    showInterstitial: showInterstitialInternal,
    showRewarded: showRewardedInternal,
    showRewardedInterstitial: showRewardedInterstitialInternal
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAds);
  } else {
    void initAds();
  }
})();
