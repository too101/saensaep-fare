/* Service worker แบบ Network-First พร้อม Cache Fallback:
   - มีเน็ต: ดึงไฟล์สดจากเซิร์ฟเวอร์เสมอแล้วอัปเดตแคชสำรอง (ไม่กระทบระบบเช็กเวอร์ชันใหม่)
   - ไม่มีเน็ต: เปิดหน้าเว็บและไอคอนจากแคชได้ทันที
   - ข้ามคำขอ ?nocache= และโดเมนภายนอก (เช่น GoatCounter) */
const CACHE = "saensaep-fare-v1";
const PRECACHE = [
  "./",
  "./manifest.json",
  "./favicon-32.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has("nocache")) return;

  const cacheKey = req.mode === "navigate" ? "./" : req;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(cacheKey, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(cacheKey).then((cached) => cached || Response.error()))
  );
});
