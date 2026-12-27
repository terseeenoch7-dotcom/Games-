/* Mospark Generic Android WebView Startup & Diagnostic Guard */
(function () {
  if (window.__MOSPARK_RUNTIME_GUARD_INIT__) return;
  window.__MOSPARK_RUNTIME_GUARD_INIT__ = true;

  var isNative = false;
  try {
    isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  } catch (e) {
    isNative = false;
  }

  var diag = {
    startedAt: Date.now(),
    stage: 'bootstrap',
    isNative: isNative,
    origin: location.origin,
    errors: [],
    networkFailures: [],
    pendingRequests: {},
    swCleared: false
  };
  window.__MOSPARK_RUNTIME_DIAG__ = diag;

  var overlayShown = false;
  var settled = false;
  var checkTimer = null;

  function pushUnique(list, item) {
    if (list.length >= 12) list.shift();
    var sig = item.stage + '|' + item.message;
    for (var i = 0; i < list.length; i++) {
      if ((list[i].stage + '|' + list[i].message) === sig) return;
    }
    list.push(item);
  }

  function recordError(stage, message) {
    pushUnique(diag.errors, {
      stage: stage,
      message: String(message || 'Unknown error').slice(0, 320),
      at: new Date().toISOString()
    });
    try { console.error('[Mospark WebView Guard][' + stage + ']', message); } catch (e) {}
  }

  function recordNetworkFailure(stage, message) {
    pushUnique(diag.networkFailures, {
      stage: stage,
      message: String(message || 'Request failed').slice(0, 320),
      at: new Date().toISOString()
    });
    try { console.warn('[Mospark WebView Guard][' + stage + ']', message); } catch (e) {}
  }

  function looksStuckOnLoading() {
    if (!document.body) return true;
    var text = (document.body.innerText || '').trim();
    var interactiveCount = document.body.querySelectorAll('button, a, input, select, textarea, nav, main, [role="main"]').length;
    if (interactiveCount >= 2 && text.length > 120) return false;
    if (!text) return true;
    if (/loading\b|initializing\b|starting\b|please wait\b/i.test(text) && text.length < 180) return true;
    var root = document.getElementById('root') || document.getElementById('app');
    if (root && root.children.length === 0) return true;
    return false;
  }

  function clearCachesAndReload() {
    var done = function () {
      try { sessionStorage.removeItem('__mospark_sw_reset__'); } catch (e) {}
      location.reload();
    };
    var tasks = [];
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        tasks.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }).catch(function () {}));
      }
      if (window.caches && window.caches.keys) {
        tasks.push(window.caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return window.caches.delete(k); }));
        }).catch(function () {}));
      }
    } catch (e) {}
    Promise.all(tasks).then(done, done);
  }

  function renderOverlay(reasonStage, reasonDetail) {
    if (overlayShown || !document.body) return;
    overlayShown = true;

    var wrap = document.createElement('div');
    wrap.id = 'mospark-startup-diagnostics';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0f172a;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:24px 18px;overflow:auto;display:flex;align-items:center;justify-content:center;';

    var card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:440px;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.45);';

    var title = document.createElement('h2');
    title.textContent = 'App Startup Issue Detected';
    title.style.cssText = 'margin:0 0 8px 0;font-size:18px;font-weight:700;color:#ffffff;';

    var sub = document.createElement('p');
    sub.textContent = 'The app stayed on its loading screen because initialization hit an error or could not reach its backend.';
    sub.style.cssText = 'margin:0 0 12px 0;font-size:13px;line-height:1.45;color:#cbd5e1;';

    var stageBox = document.createElement('div');
    stageBox.style.cssText = 'background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12px;line-height:1.45;word-break:break-word;color:#fda4af;';
    stageBox.textContent = reasonStage + ': ' + reasonDetail;

    var details = [];
    for (var i = 0; i < diag.errors.length; i++) {
      details.push('[Error/' + diag.errors[i].stage + '] ' + diag.errors[i].message);
    }
    for (var j = 0; j < diag.networkFailures.length; j++) {
      details.push('[Network/' + diag.networkFailures[j].stage + '] ' + diag.networkFailures[j].message);
    }
    var pendingKeys = Object.keys(diag.pendingRequests);
    for (var k = 0; k < pendingKeys.length; k++) {
      details.push('[Pending] ' + diag.pendingRequests[pendingKeys[k]]);
    }

    var pre = document.createElement('pre');
    pre.style.cssText = 'margin:0 0 14px 0;padding:10px;max-height:150px;overflow:auto;background:#020617;border:1px solid #1e293b;border-radius:8px;font-size:11px;line-height:1.4;color:#94a3b8;white-space:pre-wrap;word-break:break-word;';
    pre.textContent = 'Origin: ' + diag.origin + '\nNative: ' + diag.isNative + '\n' + (details.length ? details.join('\n') : 'No explicit runtime exception recorded.');

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';

    function makeBtn(label, bg, color, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'flex:1 1 auto;padding:10px 12px;border-radius:10px;border:none;font-size:13px;font-weight:600;cursor:pointer;background:' + bg + ';color:' + color + ';';
      b.onclick = onClick;
      return b;
    }

    btnRow.appendChild(makeBtn('Retry', '#6366f1', '#ffffff', function () {
      location.reload();
    }));
    btnRow.appendChild(makeBtn('Clear Cache & Reload', '#334155', '#f8fafc', clearCachesAndReload));
    btnRow.appendChild(makeBtn('Dismiss', 'transparent', '#cbd5e1', function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      overlayShown = false;
    }));

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy Diagnostics';
    copyBtn.style.cssText = 'margin-top:8px;width:100%;padding:8px;border-radius:8px;border:1px solid #334155;background:transparent;color:#94a3b8;font-size:12px;cursor:pointer;';
    copyBtn.onclick = function () {
      var payload = pre.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).then(function () { copyBtn.textContent = 'Diagnostics Copied'; }, function () {});
      }
    };

    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(stageBox);
    card.appendChild(pre);
    card.appendChild(btnRow);
    card.appendChild(copyBtn);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
  }

  // Unregister stale Service Workers inside native Capacitor WebView so an old loading shell cannot stay pinned across refreshes.
  if (isNative && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      if (regs && regs.length > 0) {
        diag.swCleared = true;
        return Promise.all(regs.map(function (r) { return r.unregister(); })).then(function () {
          try {
            if (!sessionStorage.getItem('__mospark_sw_reset__')) {
              sessionStorage.setItem('__mospark_sw_reset__', '1');
              location.reload();
            }
          } catch (e) {}
        });
      }
    }).catch(function () {});
  }

  // Capture JS runtime errors & failed <script>/<link> resource loads
  window.addEventListener('error', function (event) {
    var target = event && event.target;
    if (target && target !== window && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
      var url = target.src || target.href || 'unknown resource';
      recordError('asset-load', 'Failed to load ' + target.tagName.toLowerCase() + ': ' + url);
      if (target.tagName === 'SCRIPT' && isNative && !settled) {
        window.setTimeout(function () {
          if (looksStuckOnLoading()) {
            renderOverlay('Script / Module Load Failed', 'Could not load required app script: ' + url);
          }
        }, 1800);
      }
      return;
    }
    var msg = (event && event.message) || 'Uncaught script error';
    var src = (event && event.filename) ? ' (' + event.filename + ':' + (event.lineno || 0) + ')' : '';
    recordError('runtime', msg + src);
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    var msg = reason && (reason.message || reason.stack || String(reason));
    recordError('promise-rejection', msg || 'Unhandled promise rejection');
  });

  var apiBannerShown = false;
  function showApiBaseNotice(apiPath) {
    if (apiBannerShown || !document.body) return;
    apiBannerShown = true;
    var bar = document.createElement('div');
    bar.id = 'mospark-api-notice';
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;z-index:2147483646;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:12px;padding:12px 14px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;line-height:1.45;box-shadow:0 12px 28px rgba(0,0,0,0.45);display:flex;align-items:flex-start;gap:10px;';
    var txt = document.createElement('div');
    txt.style.cssText = 'flex:1;';
    txt.textContent = 'Backend unreachable inside APK: "' + apiPath + '" called https://localhost instead of your live server. Set your HTTPS Backend API Base URL in Mospark APK Builder and rebuild so sign up / sign in can connect.';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Dismiss';
    closeBtn.style.cssText = 'background:#334155;color:#f8fafc;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;';
    closeBtn.onclick = function () { if (bar.parentNode) bar.parentNode.removeChild(bar); };
    bar.appendChild(txt);
    bar.appendChild(closeBtn);
    document.body.appendChild(bar);
  }

  // Rewrite relative /api/* requests to configured HTTPS backend base URL inside native APK,
  // and diagnose missing backend URL immediately when sign-up/sign-in calls hit https://localhost/api/*
  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch;
    var reqSeq = 0;
    var apiBase = (typeof window.__MOSPARK_API_BASE_URL__ === 'string' ? window.__MOSPARK_API_BASE_URL__ : '').trim().replace(/\/+$/, '');
    window.fetch = function () {
      var args = Array.prototype.slice.call(arguments);
      var input = args[0];
      var init = args[1];
      var urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      var resolvedForRewrite = null;
      try {
        if (urlStr) resolvedForRewrite = new URL(urlStr, location.href);
      } catch (e) {}

      if (
        isNative &&
        apiBase &&
        /^https:\/\//i.test(apiBase) &&
        resolvedForRewrite &&
        resolvedForRewrite.origin === location.origin &&
        /^\/api(\/|$)/i.test(resolvedForRewrite.pathname)
      ) {
        var targetUrl = apiBase + resolvedForRewrite.pathname + resolvedForRewrite.search + resolvedForRewrite.hash;
        urlStr = targetUrl;
        if (typeof input === 'string') {
          args[0] = targetUrl;
        } else if (typeof Request !== 'undefined' && input instanceof Request) {
          try {
            args[0] = new Request(targetUrl, input);
          } catch (e) {
            args[0] = targetUrl;
          }
        }
        if (init && typeof init === 'object' && !init.credentials) {
          args[1] = Object.assign({}, init, { credentials: 'include' });
        } else if (!init) {
          args[1] = { credentials: 'include' };
        }
      }

      var id = 'r' + (++reqSeq);
      var track = Boolean(urlStr && /^(\/|https?:\/\/)/.test(urlStr));
      if (track) {
        diag.pendingRequests[id] = urlStr.slice(0, 180);
      }
      return origFetch.apply(this, args).then(function (resp) {
        if (track) delete diag.pendingRequests[id];
        try {
          var ct = (resp.headers && resp.headers.get('content-type') || '').toLowerCase();
          var resolved = new URL(urlStr, location.href);
          var isApiPath = /\/api(\/|$)/i.test(resolved.pathname);
          if (isNative && isApiPath && resolved.origin === location.origin && ct.indexOf('text/html') >= 0) {
            recordNetworkFailure('relative-api', 'Relative API call returned index.html instead of JSON: ' + resolved.pathname + '. Configure an absolute HTTPS backend URL for the Android APK.');
            showApiBaseNotice(resolved.pathname);
          } else if (isApiPath && !resp.ok) {
            recordNetworkFailure('http-' + resp.status, resolved.origin + resolved.pathname + ' returned HTTP ' + resp.status);
          }
        } catch (e) {}
        return resp;
      }, function (err) {
        if (track) delete diag.pendingRequests[id];
        try {
          var failedUrl = new URL(urlStr, location.href);
          if (isNative && failedUrl.origin === location.origin && /\/api(\/|$)/i.test(failedUrl.pathname)) {
            showApiBaseNotice(failedUrl.pathname);
          }
        } catch (e) {}
        recordNetworkFailure('fetch-error', (urlStr || 'request') + ' -> ' + ((err && err.message) || 'network/CORS error'));
        throw err;
      });
    };
  }

  window.addEventListener('load', function () {
    diag.stage = 'loaded';
    window.setTimeout(function () {
      if (!looksStuckOnLoading()) {
        settled = true;
        if (checkTimer) window.clearTimeout(checkTimer);
      }
    }, 1500);
  });

  if (isNative) {
    checkTimer = window.setTimeout(function () {
      if (!looksStuckOnLoading()) {
        settled = true;
        return;
      }
      if (diag.errors.length > 0) {
        renderOverlay('Startup Error (' + diag.errors[0].stage + ')', diag.errors[0].message);
      } else if (diag.networkFailures.length > 0) {
        renderOverlay('Backend Connectivity (' + diag.networkFailures[0].stage + ')', diag.networkFailures[0].message);
      } else {
        var pending = Object.keys(diag.pendingRequests);
        if (pending.length > 0) {
          renderOverlay('Startup Request Timed Out', 'Still waiting on: ' + diag.pendingRequests[pending[0]]);
        } else {
          renderOverlay('Initialization Timed Out', 'The app remained on its loading screen for over 20 seconds without completing startup.');
        }
      }
    }, 20000);
  }
})();
