const CACHE_NAME = "keuanganku-cache"; // ❌ tidak perlu V1/V2 lagi

const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./icon.png"
];

// INSTALL
self.addEventListener("install", (event) => {
  self.skipWaiting(); // langsung aktif tanpa nunggu versi lama
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// ACTIVATE (auto bersihin cache lama)
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      );
      self.clients.claim(); // paksa update ke tab aktif
    })()
  );
});

// FETCH (selalu cek server dulu → anti stuck versi lama)
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, clone);
        });
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

// NOTIFIKASI CHAT
self.addEventListener("push", (event) => {
  const d = event.data ? event.data.json() : {};
  event.waitUntil((async () => {
    const jendela = await clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!String(d.judul).startsWith("Tes") && jendela.some((c) => c.focused)) return; // web sedang dibuka, tidak perlu notif
    await self.registration.showNotification(d.judul || "Pesan baru", {
      body: d.isi || "", icon: "./icon.png", tag: "chat", renotify: true, vibrate: [200, 100, 200]
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const jendela = await clients.matchAll({ type: "window", includeUncontrolled: true });
    return jendela.length ? jendela[0].focus() : clients.openWindow("./");
  })());
});
