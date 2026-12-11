// cache.js — 前回サーバーから受け取った画面の中身を、このスマホに写しておく。
// 開いた瞬間に前回の中身を出して、うしろで最新を取りに行くため（サーバーの返事は6〜9秒かかる）。
// 置き場は IndexedDB（kakeibo/kv の 'load'）。localStorage は自作アプリ全部で分け合っていて満杯になるので使わない。
// 写しは鍵とひもづける＝鍵が変わった・消えたときは前の人の中身を出さない。
var Cache = (function () {
  function db() {
    return new Promise(function (ok, ng) {
      if (!window.indexedDB) { ng(new Error('この端末では保存できません')); return; }
      var rq = indexedDB.open('kakeibo', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { ng(rq.error); };
    });
  }
  function run(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ng) {
        var tx = d.transaction('kv', mode), rq = fn(tx.objectStore('kv'));
        tx.oncomplete = function () { ok(rq.result); };
        tx.onerror = tx.onabort = function () { ng(tx.error); };
      });
    });
  }
  // tag＝いまの鍵の目印。合わない写しは返さない
  function load(tag) {
    return run('readonly', function (s) { return s.get('load'); })
      .then(function (v) { return v && v.tag === tag && v.data && v.data.ok ? v.data : null; });
  }
  function save(tag, data) {
    return run('readwrite', function (s) { return s.put({ tag: tag, data: data }, 'load'); });
  }
  function clear() {
    return run('readwrite', function (s) { return s.delete('load'); });
  }
  return { load: load, save: save, clear: clear };
})();
