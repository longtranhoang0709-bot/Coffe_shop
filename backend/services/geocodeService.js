"use strict";
// Geocode ON DEMAND ONLY. Nominatim public: toi da 1 request/giay tren 1 process,
// co cache, khong ho tro autocomplete. Dung nha cung cap rieng neu phuc vu nhieu khach.
const cache = new Map();
let nextAvailable = 0;
let queue = Promise.resolve();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function search(query) {
  const q = String(query || "").trim();
  if (q.length < 8 || q.length > 300) {
    const err = new Error("Dia chi can tu 8 den 300 ky tu.");
    err.statusCode = 400;
    throw err;
  }
  const key = q.toLocaleLowerCase("vi");
  if (cache.has(key)) return cache.get(key);
  const current = queue.then(async () => {
    if (cache.has(key)) return cache.get(key);
    await sleep(Math.max(0, nextAvailable - Date.now()));
    nextAvailable = Date.now() + 1200;
    const contact = process.env.NOMINATIM_CONTACT_EMAIL;
    if (!contact || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      const err = new Error(
        "Chua cau hinh email lien he ban do. Hay chon toa do truc tiep tren ban do.",
      );
      err.statusCode = 503;
      throw err;
    }
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "3");
    url.searchParams.set("countrycodes", "vn");
    url.searchParams.set("email", contact);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": `coffeShop-thesis-demo/1.0 (${contact})`,
          "Accept-Language": "vi",
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const err = new Error(
          "Dich vu tim dia chi tam thoi khong kha dung. Hay bam chon tren ban do.",
        );
        err.statusCode = 503;
        throw err;
      }
      const list = await response.json();
      const results = list
        .map((x) => ({
          lat: Number(x.lat),
          lng: Number(x.lon),
          label: String(x.display_name || "").slice(0, 400),
        }))
        .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
      if (cache.size > 200) cache.clear();
      cache.set(key, results);
      return results;
    } finally {
      clearTimeout(timeout);
    }
  });
  queue = current.catch(() => {});
  return current;
}
module.exports = { search };
