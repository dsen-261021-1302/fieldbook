// Sure Power FieldBook service worker: caches the app so it opens with no signal.
const VERSION = "fb-2026-12-29a";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "survey.html", "packs/g9k1m-sms.json", "packs/g9k1m-pm.json", "packs/archive/g9k1m-pm@1.0.0.json", "packs/archive/g9k1m-pm@1.1.0.json", "packs/archive/g9k1m-sms@1.0.0.json", "packs/archive/g9k1m-sms@1.1.0.json", "packs/archive/g9k1m-sms@1.2.0.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  if (r.mode === "navigate") { const p = new URL(r.url).pathname; const key = (p.endsWith("/") || p.endsWith("/index.html")) ? "index.html" : p.slice(p.lastIndexOf("/") + 1); e.respondWith(fetch(r.url, { cache: "no-cache" }).then(res => { const cp = res.clone(); if (res.ok) caches.open(VERSION).then(c => c.put(key, cp)); return res; }).catch(() => caches.match(key).then(m => m || caches.match("index.html")))); return; }
  if (new URL(r.url).pathname.includes("/packs/")) { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
