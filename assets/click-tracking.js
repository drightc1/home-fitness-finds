/* Fitness Finds HQ: analytics starts only after opt-in. Affiliate URLs are never changed. */
(function () {
  'use strict';
  if (window.ffhqAnalyticsLoaded) return;
  window.ffhqAnalyticsLoaded = true;
  // Verified Fitness Finds HQ web stream for https://fitnessfindshq.com.
  var id = 'G-XPS7L21C89', key = 'ffhq-analytics-consent', enabled = false;
  function choice() { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function save(value) { try { localStorage.setItem(key, value); } catch (_) {} }
  function start() {
    if (enabled) return;
    enabled = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'});
    window.gtag('js', new Date());
    window.gtag('config', id, {allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.origin + location.pathname, page_referrer: document.referrer ? new URL(document.referrer).origin : ''});
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }
  function classify(href) {
    var url;
    try { url = new URL(href, location.href); } catch (_) { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;
    if (url.hostname === 'amazon.com' || url.hostname.endsWith('.amazon.com') || url.hostname === 'amzn.to') {
      var match = url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i);
      return {name: 'amazon_click', destination_path: url.hostname + url.pathname, product_id: match ? match[1].toUpperCase() : 'store_or_search'};
    }
    if (url.origin === location.origin && /^\/guides\/[^/]+(?:\.html)?$/.test(url.pathname)) {
      var path = url.pathname.replace(/\.html$/, '');
      if (path === location.pathname.replace(/\.html$/, '')) return null;
      return {name: 'guide_click', destination_path: path};
    }
    return null;
  }
  window.ffhqClassifyLink = classify;
  function track(event) {
    if (!enabled || event.defaultPrevented) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    var result = classify(link.href);
    if (!result) return;
    var name = result.name;
    delete result.name;
    result.source_path = location.pathname;
    result.transport_type = 'beacon';
    window.gtag('event', name, result);
  }
  document.addEventListener('click', track);
  document.addEventListener('auxclick', track);
  function showPreferences() {
    if (document.getElementById('ffhq-consent')) return;
    var box = document.createElement('section');
    box.id = 'ffhq-consent';
    box.setAttribute('aria-label', 'Analytics preferences');
    box.style.cssText = 'position:fixed;bottom:16px;left:16px;right:16px;z-index:9999;background:#111;color:#f0f0f0;border:1px solid #555;border-radius:12px;padding:18px 20px;box-shadow:0 8px 32px #000a;font:15px/1.55 system-ui,-apple-system,Segoe UI,Arial,sans-serif;max-width:560px';
    box.innerHTML = '<style>#ffhq-consent button{font:inherit;font-weight:700;min-height:44px;padding:10px 20px;border-radius:6px;cursor:pointer;border:2px solid #777;background:#2b2b2b;color:#f5f5f5}#ffhq-consent button[data-choice=yes]{background:#ff5a19;border-color:#ff5a19;color:#111}#ffhq-consent button:hover{filter:brightness(1.15)}#ffhq-consent button:focus-visible{outline:3px solid #ff8b55;outline-offset:2px}</style><p style="margin:0 0 14px;color:#f0f0f0">May we use Google Analytics cookies to measure visits, guide opens and Amazon link clicks? Advertising features are disabled. <a href="/privacy" style="color:#ff8b55">Privacy</a></p><div style="display:flex;flex-wrap:wrap;gap:10px"><button type="button" data-choice="yes">Allow analytics</button><button type="button" data-choice="no">No thanks</button></div>';
    box.addEventListener('click', function (e) {
      var button = e.target.closest('button[data-choice]');
      if (!button) return;
      save(button.dataset.choice);
      box.remove();
      if (button.dataset.choice === 'yes') start();
      else if (enabled) location.reload();
    });
    document.body.appendChild(box);
  }
  function init() {
    if (!id) return; // No misleading analytics consent prompt until a valid stream is configured.
    if (choice() === 'yes') start();
    else if (choice() !== 'no') showPreferences();
    var footer = document.querySelector('footer') || document.body;
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Analytics preferences';
    button.style.cssText = 'display:block;margin:10px 0 0;padding:0;background:none;border:0;color:#ff8b55;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer';
    button.addEventListener('click', showPreferences);
    footer.appendChild(button);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
