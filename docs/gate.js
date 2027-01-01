'use strict';
// Slaptažodžio vartai. Lentos duomenys (data.enc.js) užšifruoti AES-256-GCM, raktas išvedamas iš
// slaptažodžio (PBKDF2-SHA256). Slaptažodis niekur nesiunčiamas: viskas vyksta naršyklėje.
// Teisingai įvedus, įrenginys įsimenamas: naršyklės saugykloje (IndexedDB) lieka raktas, kurio
// negalima nei perskaityti, nei nukopijuoti (non-extractable), tik panaudoti šiame puslapyje.
// Paties slaptažodžio naršyklė nesaugo.
(function () {
  var root = document.documentElement;
  // Svetimame rėmelyje lenta nerodoma.
  if (window.top !== window.self) { root.classList.add('framed'); return; }

  var P = window.KREI_LENTA;
  var FLAG = 'krei-lenta-remembered';
  var DB = 'krei-lenta', STORE = 'keys', ID = 'k';
  var enc = new TextEncoder();
  var remembered = false;
  try { remembered = localStorage.getItem(FLAG) === '1'; } catch (err) {}
  if (remembered) root.classList.add('unlocking');

  function bytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  function store(mode, work) {
    return new Promise(function (resolve, reject) {
      var open = indexedDB.open(DB, 1);
      open.onupgradeneeded = function () { open.result.createObjectStore(STORE); };
      open.onerror = function () { reject(open.error); };
      open.onsuccess = function () {
        var db = open.result, tx = db.transaction(STORE, mode), request = work(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); resolve(request.result); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function loadKey() { return store('readonly', function (keys) { return keys.get(ID); }); }
  function remember(key) {
    return store('readwrite', function (keys) { return keys.put(key, ID); })
      .then(function () { try { localStorage.setItem(FLAG, '1'); } catch (err) {} })
      .catch(function () {});
  }
  function forget() {
    try { localStorage.removeItem(FLAG); } catch (err) {}
    root.classList.remove('unlocking');
    return new Promise(function (resolve) {
      var request;
      try { request = indexedDB.deleteDatabase(DB); } catch (err) { resolve(); return; }
      request.onsuccess = request.onerror = request.onblocked = function () { resolve(); };
    });
  }
  function derive(pass) {
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (material) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: bytes(P.salt), iterations: P.iter, hash: 'SHA-256' },
        material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
  }
  function gunzip(buf) {
    if (!P.gz) return Promise.resolve(new TextDecoder().decode(buf));
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('old-browser'));
    return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  function decrypt(key) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(P.iv) }, key, bytes(P.ct))
      .then(gunzip)
      .then(function (text) { return JSON.parse(text); });
  }
  function mount(data) {
    return new Promise(function (resolve) {
      ready(function () {
        window.DEMO = data;
        var gate = document.getElementById('gate');
        if (gate) gate.remove();
        root.classList.remove('locked', 'unlocking');
        var lock = document.getElementById('lock-device');
        if (lock) lock.addEventListener('click', function () { forget().then(function () { location.reload(); }); });
        var app = document.createElement('script');
        app.src = 'app.js';
        document.body.appendChild(app);
        resolve();
      });
    });
  }

  if (remembered && P) {
    loadKey()
      .then(function (key) { if (!key) throw new Error('no-key'); return decrypt(key); })
      .then(mount)
      .catch(forget);
    // Jei kas nors užstrigtų, po 6 s parodoma prisijungimo kortelė.
    setTimeout(function () { root.classList.remove('unlocking'); }, 6000);
  }

  ready(function () {
    var form = document.getElementById('gate-form');
    if (!form) return;
    var input = document.getElementById('gate-pass');
    var error = document.getElementById('gate-error');
    var button = document.getElementById('gate-submit');
    if (!P || !window.crypto || !crypto.subtle) {
      error.textContent = 'Lentos atidaryti nepavyko. Perkrauk puslapį arba atsidaryk kitoje naršyklėje.';
      button.disabled = true;
      return;
    }
    if (!remembered) input.focus();
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      error.textContent = '';
      button.disabled = true;
      button.textContent = 'Atrakinama…';
      var key;
      derive(input.value.trim())
        .then(function (derived) { key = derived; return decrypt(key); })
        .then(function (data) { input.value = ''; return remember(key).then(function () { return mount(data); }); })
        .catch(function (err) {
          error.textContent = err && err.message === 'old-browser'
            ? 'Ši naršyklė per sena. Atnaujink ją ir bandyk dar kartą.'
            : 'Neteisingas slaptažodis.';
          button.disabled = false;
          button.textContent = 'Atidaryti';
          input.select();
        });
    });
  });
})();
