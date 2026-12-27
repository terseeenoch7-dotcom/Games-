/* MosparkAds First-Party Capacitor Bridge Wrapper v1.0.0 */
(function (global) {
  'use strict';
  var ALLOWED_ORIGIN = "https://dotasknow.xyz";
  function okOrigin() {
    if (!ALLOWED_ORIGIN) return true;
    try { return global.location && global.location.origin === ALLOWED_ORIGIN; }
    catch (e) { return false; }
  }
  function getPlugin() {
    return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.MosparkAds || null;
  }
  function callNative(method, payload) {
    if (!okOrigin()) return Promise.reject(new Error('ORIGIN_DENIED'));
    var p = getPlugin();
    if (!p || typeof p[method] !== 'function') return Promise.reject(new Error('PLUGIN_UNAVAILABLE'));
    return p[method](payload || {});
  }
  global.MosparkAds = Object.assign(global.MosparkAds || {}, {
    pluginVersion: '1.0.0',
    initialize: function () { return callNative('initialize'); },
    showBanner: function (opts) { return callNative('showBanner', opts); },
    hideBanner: function () { return callNative('hideBanner'); },
    loadInterstitial: function (opts) { return callNative('loadInterstitial', opts); },
    showInterstitial: function (opts) { return callNative('showInterstitial', opts); },
    loadRewarded: function (opts) { return callNative('loadRewarded', opts); },
    showRewarded: function (opts) { return callNative('showRewarded', opts); },
    loadRewardedInterstitial: function (opts) { return callNative('loadRewardedInterstitial', opts); },
    showRewardedInterstitial: function (opts) { return callNative('showRewardedInterstitial', opts); },
    getAdStatus: function () { return callNative('getAdStatus'); },
    setConsentStatus: function (status) { return callNative('setConsentStatus', { status: String(status || 'UNKNOWN') }); }
  });
})(typeof window !== 'undefined' ? window : this);
