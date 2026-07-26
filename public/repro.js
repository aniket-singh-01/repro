/**
 * Repro widget. Drop on any page:
 *   <script src="https://<your-app>/repro.js" data-install-key="pk_..."></script>
 *
 * Collects evidence continuously in a bounded ring buffer so that when the user
 * finally decides to complain, the context that explains the bug is already
 * captured. Asking them to reproduce it never works.
 */
(function () {
  var script = document.currentScript;
  var installKey = script.getAttribute('data-install-key');
  var endpoint = new URL(script.src).origin + '/api/reports';
  var MAX = 10;

  var consoleErrors = [];
  var failedRequests = [];
  var clickPath = [];

  function push(list, item) {
    list.unshift(item);
    if (list.length > MAX) list.pop();
  }

  window.addEventListener('error', function (event) {
    push(consoleErrors, {
      message: String(event.message || event.error),
      stack: event.error && event.error.stack ? String(event.error.stack) : undefined,
      at: Date.now(),
    });
  });

  window.addEventListener('unhandledrejection', function (event) {
    push(consoleErrors, { message: 'Unhandled rejection: ' + String(event.reason), at: Date.now() });
  });

  var nativeError = console.error;
  console.error = function () {
    push(consoleErrors, {
      message: Array.prototype.map.call(arguments, String).join(' '),
      at: Date.now(),
    });
    return nativeError.apply(console, arguments);
  };

  var nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : input.url;
    var method = (init && init.method) || 'GET';
    return nativeFetch.apply(this, arguments).then(function (response) {
      if (!response.ok) {
        push(failedRequests, { url: url, method: method, status: response.status, at: Date.now() });
      }
      return response;
    }, function (error) {
      push(failedRequests, { url: url, method: method, status: 0, at: Date.now() });
      throw error;
    });
  };

  function selectorFor(element) {
    var parts = [];
    var node = element;
    while (node && node.nodeType === 1 && parts.length < 4) {
      var part = node.tagName.toLowerCase();
      if (node.id) {
        parts.unshift(part + '#' + node.id);
        break;
      }
      if (node.className && typeof node.className === 'string') {
        part += '.' + node.className.trim().split(/\s+/).slice(0, 2).join('.');
      }
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join(' > ');
  }

  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!target || target.closest('#repro-root')) return;
      clickPath.push({
        selector: selectorFor(target),
        text: (target.innerText || '').trim().slice(0, 80) || undefined,
        at: Date.now(),
      });
      if (clickPath.length > 20) clickPath.shift();
    },
    true,
  );

  function send(complaint) {
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        installKey: installKey,
        complaint: complaint,
        pageUrl: location.href,
        evidence: {
          consoleErrors: consoleErrors,
          failedRequests: failedRequests,
          clickPath: clickPath,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          userAgent: navigator.userAgent.slice(0, 500),
          appVersion: script.getAttribute('data-app-version') || undefined,
        },
      }),
    });
  }

  var root = document.createElement('div');
  root.id = 'repro-root';
  root.innerHTML = [
    '<style>',
    '#repro-root{position:fixed;bottom:20px;right:20px;z-index:2147483647;font:14px system-ui,sans-serif}',
    '#repro-bubble{background:#111;color:#fff;border:0;border-radius:999px;padding:12px 18px;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.25)}',
    '#repro-panel{display:none;width:320px;background:#fff;border:1px solid #e5e5e5;border-radius:14px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.18)}',
    '#repro-panel textarea{width:100%;height:88px;border:1px solid #ddd;border-radius:8px;padding:8px;font:inherit;resize:none;box-sizing:border-box}',
    '#repro-send{width:100%;margin-top:10px;background:#111;color:#fff;border:0;border-radius:8px;padding:10px;cursor:pointer}',
    '#repro-note{color:#666;font-size:12px;margin:8px 0 0}',
    '</style>',
    '<div id="repro-panel">',
    '<strong>What went wrong?</strong>',
    '<p id="repro-note">Describe it however you like. We capture the technical details for you.</p>',
    '<textarea id="repro-text" placeholder="The discount code didn\'t apply..."></textarea>',
    '<button id="repro-send">Send report</button>',
    '</div>',
    '<button id="repro-bubble">Something\'s wrong</button>',
  ].join('');
  document.body.appendChild(root);

  var panel = root.querySelector('#repro-panel');
  root.querySelector('#repro-bubble').onclick = function () {
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  };
  root.querySelector('#repro-send').onclick = function () {
    var text = root.querySelector('#repro-text').value.trim();
    if (!text) return;
    var button = this;
    button.disabled = true;
    button.textContent = 'Sending...';
    send(text).then(function () {
      panel.innerHTML = '<strong>Thanks - it is being investigated.</strong><p id="repro-note">A developer will get a pull request, not a ticket.</p>';
    });
  };
})();
