package com.mospark.webapp

import android.app.Activity
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.OnUserEarnedRewardListener
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback

/**
 * First-party MosparkAds Capacitor Plugin v1.0.0.
 * Native Android owns all ad requests, rendering, expiry checks, and verified reward callbacks.
 */
@CapacitorPlugin(name = "MosparkAds")
class MosparkAdsPlugin : Plugin() {
    private val allowedOrigin: String = "https://dotasknow.xyz"
    private val defaultBannerId: String = "ca-app-pub-1621437411635895/9566080276"
    private val defaultInterstitialId: String = "ca-app-pub-1621437411635895/6698045914"
    private val defaultRewardedId: String = "ca-app-pub-1621437411635895/7437366805"
    private val defaultRewardedInterstitialId: String = "ca-app-pub-1621437411635895/8829385230"
    private val adExpirationMs: Long = 55L * 60L * 1000L
    private val testMode: Boolean = false

    @Volatile private var initialized = false
    @Volatile private var initializing = false
    private var consentGranted = true
    private var consentStatus = "UNKNOWN"
    private var fullscreenShowing = false

    private var bannerView: AdView? = null
    private var interstitialAd: InterstitialAd? = null
    private var interstitialLoadedAt = 0L
    private var rewardedAd: RewardedAd? = null
    private var rewardedLoadedAt = 0L
    private var rewardedInterstitialAd: RewardedInterstitialAd? = null
    private var rewardedInterstitialLoadedAt = 0L

    private fun isValidOrigin(call: PluginCall): Boolean {
        if (allowedOrigin.isEmpty()) return true
        return try {
            val url = bridge?.webView?.url ?: return false
            val uri = Uri.parse(url)
            val currentOrigin = "${uri.scheme}://${uri.authority}"
            val localCap = currentOrigin.equals("https://localhost", ignoreCase = true) ||
                currentOrigin.equals("capacitor://localhost", ignoreCase = true)
            val match = currentOrigin.equals(allowedOrigin, ignoreCase = true) || localCap
            if (!match) {
                call.reject("Origin not authorized to invoke MosparkAds.", "ORIGIN_DENIED")
            }
            match
        } catch (_: Exception) {
            call.reject("Unable to verify WebView origin.", "ORIGIN_DENIED")
            false
        }
    }

    private fun isValidUnitId(unitId: String): Boolean {
        return Regex("^ca-app-pub-\\d{16}/\\d{10}$").matches(unitId.trim())
    }

    private fun buildAdRequest(): AdRequest {
        return AdRequest.Builder().build()
    }

    private fun emitEvent(name: String, extra: JSObject = JSObject()) {
        notifyListeners(name, extra)
    }

    @PluginMethod
    fun initialize(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val act: Activity = activity ?: run {
            call.reject("Android Activity unavailable.", "ACTIVITY_UNAVAILABLE")
            return
        }
        if (initialized || initializing) {
            val res = JSObject()
                .put("initialized", initialized)
                .put("initializing", initializing)
                .put("pluginVersion", "1.0.0")
            call.resolve(res)
            return
        }
        initializing = true
        act.runOnUiThread {
            try {
                MobileAds.initialize(act) {
                    initializing = false
                    initialized = true
                    emitEvent("initialized", JSObject().put("pluginVersion", "1.0.0").put("testMode", testMode))
                    call.resolve(JSObject().put("initialized", true).put("pluginVersion", "1.0.0"))
                }
            } catch (e: Exception) {
                initializing = false
                call.reject("MobileAds initialization failed: ${e.message}", "INIT_FAILED")
            }
        }
    }

    @PluginMethod
    fun setConsentStatus(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val status = (call.getString("status") ?: "UNKNOWN").trim().uppercase().take(32)
        consentStatus = status
        consentGranted = status != "REQUIRED" && status != "DENIED"
        call.resolve(JSObject().put("status", consentStatus).put("granted", consentGranted))
    }

    @PluginMethod
    fun getAdStatus(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val now = System.currentTimeMillis()
        val obj = JSObject()
            .put("pluginVersion", "1.0.0")
            .put("initialized", initialized)
            .put("consentStatus", consentStatus)
            .put("consentGranted", consentGranted)
            .put("fullscreenShowing", fullscreenShowing)
            .put("bannerVisible", bannerView?.visibility == View.VISIBLE)
            .put("interstitialReady", interstitialAd != null && now - interstitialLoadedAt < adExpirationMs)
            .put("rewardedReady", rewardedAd != null && now - rewardedLoadedAt < adExpirationMs)
            .put("rewardedInterstitialReady", rewardedInterstitialAd != null && now - rewardedInterstitialLoadedAt < adExpirationMs)
        call.resolve(obj)
    }

    @PluginMethod
    fun showBanner(call: PluginCall) {
        if (!isValidOrigin(call)) return
        if (!consentGranted) { call.reject("User consent required.", "CONSENT_REQUIRED"); return }
        val unitId = (call.getString("adId") ?: defaultBannerId).trim()
        if (!isValidUnitId(unitId)) { call.reject("Invalid banner ad unit ID.", "INVALID_UNIT_ID"); return }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        val pos = (call.getString("position") ?: "BOTTOM_CENTER").uppercase()
        act.runOnUiThread {
            try {
                bannerView?.let { (it.parent as? ViewGroup)?.removeView(it); it.destroy() }
                val adView = AdView(act)
                adView.adUnitId = unitId
                adView.setAdSize(AdSize.BANNER)
                adView.adListener = object : AdListener() {
                    override fun onAdLoaded() { emitEvent("bannerLoaded", JSObject().put("adUnitId", unitId)) }
                    override fun onAdImpression() { emitEvent("bannerImpression", JSObject().put("adUnitId", unitId)) }
                    override fun onAdFailedToLoad(err: LoadAdError) {
                        emitEvent("bannerError", JSObject().put("code", err.code).put("message", err.message))
                    }
                    override fun onAdClosed() { emitEvent("bannerClosed") }
                }
                val lp = FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    if (pos == "TOP_CENTER") Gravity.TOP or Gravity.CENTER_HORIZONTAL else Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                )
                act.addContentView(adView, lp)
                bannerView = adView
                adView.loadAd(buildAdRequest())
                call.resolve(JSObject().put("shown", true))
            } catch (e: Exception) {
                call.reject("Banner display failed: ${e.message}", "BANNER_FAILED")
            }
        }
    }

    @PluginMethod
    fun hideBanner(call: PluginCall) {
        if (!isValidOrigin(call)) return
        activity?.runOnUiThread {
            bannerView?.visibility = View.GONE
            call.resolve(JSObject().put("hidden", true))
        } ?: call.resolve(JSObject().put("hidden", false))
    }

    @PluginMethod
    fun loadInterstitial(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val unitId = (call.getString("adId") ?: defaultInterstitialId).trim()
        if (!isValidUnitId(unitId)) { call.reject("Invalid interstitial ad unit ID.", "INVALID_UNIT_ID"); return }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            InterstitialAd.load(act, unitId, buildAdRequest(), object : InterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: InterstitialAd) {
                    interstitialAd = ad
                    interstitialLoadedAt = System.currentTimeMillis()
                    emitEvent("interstitialLoaded")
                    call.resolve(JSObject().put("loaded", true))
                }
                override fun onAdFailedToLoad(err: LoadAdError) {
                    interstitialAd = null
                    emitEvent("interstitialError", JSObject().put("code", err.code).put("message", err.message))
                    call.reject(err.message, "LOAD_FAILED")
                }
            })
        }
    }

    @PluginMethod
    fun showInterstitial(call: PluginCall) {
        if (!isValidOrigin(call)) return
        if (!consentGranted || fullscreenShowing) { call.reject("Interstitial cannot be shown right now.", "BLOCKED"); return }
        val now = System.currentTimeMillis()
        val ad = interstitialAd
        if (ad == null || now - interstitialLoadedAt >= adExpirationMs) {
            interstitialAd = null
            call.reject("No valid unexpired interstitial loaded.", "NOT_LOADED")
            return
        }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            fullscreenShowing = true
            ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                override fun onAdShowedFullScreenContent() { emitEvent("interstitialShown") }
                override fun onAdDismissedFullScreenContent() {
                    fullscreenShowing = false
                    interstitialAd = null
                    emitEvent("interstitialDismissed")
                }
                override fun onAdFailedToShowFullScreenContent(err: AdError) {
                    fullscreenShowing = false
                    interstitialAd = null
                    emitEvent("interstitialError", JSObject().put("code", err.code).put("message", err.message))
                }
            }
            ad.show(act)
            call.resolve(JSObject().put("shown", true))
        }
    }

    @PluginMethod
    fun loadRewarded(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val unitId = (call.getString("adId") ?: defaultRewardedId).trim()
        if (!isValidUnitId(unitId)) { call.reject("Invalid rewarded ad unit ID.", "INVALID_UNIT_ID"); return }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            RewardedAd.load(act, unitId, buildAdRequest(), object : RewardedAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedAd) {
                    rewardedAd = ad
                    rewardedLoadedAt = System.currentTimeMillis()
                    emitEvent("rewardedLoaded")
                    call.resolve(JSObject().put("loaded", true))
                }
                override fun onAdFailedToLoad(err: LoadAdError) {
                    rewardedAd = null
                    emitEvent("rewardedError", JSObject().put("code", err.code).put("message", err.message))
                    call.reject(err.message, "LOAD_FAILED")
                }
            })
        }
    }

    @PluginMethod
    fun showRewarded(call: PluginCall) {
        if (!isValidOrigin(call)) return
        if (!consentGranted || fullscreenShowing) { call.reject("Rewarded ad cannot be shown right now.", "BLOCKED"); return }
        val now = System.currentTimeMillis()
        val ad = rewardedAd
        if (ad == null || now - rewardedLoadedAt >= adExpirationMs) {
            rewardedAd = null
            call.reject("No valid unexpired rewarded ad loaded.", "NOT_LOADED")
            return
        }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            fullscreenShowing = true
            var earnedReward: JSObject? = null
            ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                override fun onAdShowedFullScreenContent() { emitEvent("rewardedShown") }
                override fun onAdDismissedFullScreenContent() {
                    fullscreenShowing = false
                    rewardedAd = null
                    emitEvent("rewardedDismissed", JSObject().put("earned", earnedReward != null))
                }
                override fun onAdFailedToShowFullScreenContent(err: AdError) {
                    fullscreenShowing = false
                    rewardedAd = null
                    emitEvent("rewardedError", JSObject().put("code", err.code).put("message", err.message))
                }
            }
            // Reward granted EXCLUSIVELY via verified Google Mobile Ads OnUserEarnedRewardListener (never clicks!)
            ad.show(act, OnUserEarnedRewardListener { rewardItem ->
                val rewardPayload = JSObject()
                    .put("type", rewardItem.type)
                    .put("amount", rewardItem.amount)
                earnedReward = rewardPayload
                emitEvent("rewardEarned", rewardPayload)
            })
            call.resolve(JSObject().put("shown", true))
        }
    }

    @PluginMethod
    fun loadRewardedInterstitial(call: PluginCall) {
        if (!isValidOrigin(call)) return
        val unitId = (call.getString("adId") ?: defaultRewardedInterstitialId).trim()
        if (!isValidUnitId(unitId)) { call.reject("Invalid rewarded interstitial ad unit ID.", "INVALID_UNIT_ID"); return }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            RewardedInterstitialAd.load(act, unitId, buildAdRequest(), object : RewardedInterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedInterstitialAd) {
                    rewardedInterstitialAd = ad
                    rewardedInterstitialLoadedAt = System.currentTimeMillis()
                    emitEvent("rewardedInterstitialLoaded")
                    call.resolve(JSObject().put("loaded", true))
                }
                override fun onAdFailedToLoad(err: LoadAdError) {
                    rewardedInterstitialAd = null
                    emitEvent("rewardedInterstitialError", JSObject().put("code", err.code).put("message", err.message))
                    call.reject(err.message, "LOAD_FAILED")
                }
            })
        }
    }

    @PluginMethod
    fun showRewardedInterstitial(call: PluginCall) {
        if (!isValidOrigin(call)) return
        if (!consentGranted || fullscreenShowing) { call.reject("Rewarded interstitial cannot be shown right now.", "BLOCKED"); return }
        val now = System.currentTimeMillis()
        val ad = rewardedInterstitialAd
        if (ad == null || now - rewardedInterstitialLoadedAt >= adExpirationMs) {
            rewardedInterstitialAd = null
            call.reject("No valid unexpired rewarded interstitial loaded.", "NOT_LOADED")
            return
        }
        val act = activity ?: run { call.reject("Activity unavailable."); return }
        act.runOnUiThread {
            fullscreenShowing = true
            var earnedReward: JSObject? = null
            ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                override fun onAdShowedFullScreenContent() { emitEvent("rewardedInterstitialShown") }
                override fun onAdDismissedFullScreenContent() {
                    fullscreenShowing = false
                    rewardedInterstitialAd = null
                    emitEvent("rewardedInterstitialDismissed", JSObject().put("earned", earnedReward != null))
                }
                override fun onAdFailedToShowFullScreenContent(err: AdError) {
                    fullscreenShowing = false
                    rewardedInterstitialAd = null
                    emitEvent("rewardedInterstitialError", JSObject().put("code", err.code).put("message", err.message))
                }
            }
            ad.show(act, OnUserEarnedRewardListener { rewardItem ->
                val rewardPayload = JSObject()
                    .put("type", rewardItem.type)
                    .put("amount", rewardItem.amount)
                earnedReward = rewardPayload
                emitEvent("rewardedInterstitialEarned", rewardPayload)
            })
            call.resolve(JSObject().put("shown", true))
        }
    }
}
