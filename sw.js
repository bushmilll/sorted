// Sorted's notifications. A buzz arrives empty (nothing readable in transit); this asks your own
// Sorted backend what it was about, using this phone's passcode token, then shows it with the Sorted icon.
var API = 'https://script.google.com/macros/s/AKfycbxYwgh0jy52MdA0VLcvuDSDbKLvqngI_v3m2YynGmHvKsXO0eSut9-LjKi9aDXMtbXC2w/exec';

function idb(mode, fn) {
  return new Promise(function(res, rej){
    var r = indexedDB.open('sorted', 1);
    r.onupgradeneeded = function(){ r.result.createObjectStore('kv'); };
    r.onsuccess = function(){ var tx = r.result.transaction('kv', mode); var q = fn(tx.objectStore('kv')); tx.oncomplete = function(){ res(q && q.result); }; tx.onerror = rej; };
    r.onerror = rej;
  });
}

self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function(e){
  e.waitUntil((async function(){
    var title = 'New charge', body = 'Tap to sort', id = '';
    try {
      var token = await idb('readonly', function(s){ return s.get('token'); });
      var r = await fetch(API, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'call', fn: 'getBuzz', args: [], token: token }) });
      var j = await r.json();
      if (j.ok && j.result) { title = j.result.title || title; body = j.result.message || body; id = j.result.id || ''; }
    } catch (err) {}
    await self.registration.showNotification(title, { body: body, icon: 'icon-192.png', badge: 'icon-192.png', tag: id || undefined, data: { id: id } });
  })());
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var id = e.notification.data && e.notification.data.id;
  var url = new URL('./' + (id ? '#tx=' + encodeURIComponent(id) : ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
