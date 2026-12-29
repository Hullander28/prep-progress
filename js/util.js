/* Prep & Progress — shared helpers for dates, text, idle work, and storage writes. */
(function (root) {
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix) {
    return String(prefix || "") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function idle(fn, timeout) {
    const run = typeof fn === "function" ? fn : function () {};
    if (typeof root.requestIdleCallback === "function") {
      return root.requestIdleCallback(run, { timeout: timeout == null ? 1200 : timeout });
    }
    return root.setTimeout(run, 1);
  }

  function cancelIdle(id) {
    if (!id) return;
    if (typeof root.cancelIdleCallback === "function") root.cancelIdleCallback(id);
    else root.clearTimeout(id);
  }

  function debounce(fn, wait) {
    let timer = 0;
    function wrapped() {
      const args = arguments;
      const ctx = this;
      root.clearTimeout(timer);
      timer = root.setTimeout(function () {
        timer = 0;
        fn.apply(ctx, args);
      }, wait || 0);
    }
    wrapped.cancel = function () {
      root.clearTimeout(timer);
      timer = 0;
    };
    wrapped.flush = function () {
      if (!timer) return;
      root.clearTimeout(timer);
      timer = 0;
      fn();
    };
    return wrapped;
  }

  const api = { esc: esc, uid: uid, idle: idle, cancelIdle: cancelIdle, debounce: debounce };
  root.PPUtil = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
