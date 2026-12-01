/* Local-only persistence. No data leaves this browser. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Store = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var KEY = 'order-exception-tracker:v2';
  function load(storage, fallback) {
    try {
      var raw = storage.getItem(KEY);
      if (!raw) return fallback();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.orders) || !parsed.orders.every(function (o) {
        return o && typeof o.id === 'string' && typeof o.item === 'string' && typeof o.due === 'string' && typeof o.lastUpdate === 'string' && Array.isArray(o.history);
      })) throw new Error('Unsupported or damaged saved data.');
      return parsed.orders;
    } catch (e) {
      return fallback();
    }
  }
  function save(storage, orders) {
    try { storage.setItem(KEY, JSON.stringify({version: 2, orders: orders})); return true; }
    catch (e) { return false; }
  }
  function reset(storage) {
    try { storage.removeItem(KEY); return true; }
    catch (e) { return false; }
  }
  return {KEY: KEY, load: load, save: save, reset: reset};
});
