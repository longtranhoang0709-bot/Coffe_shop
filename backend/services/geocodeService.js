"use strict";
// Only use a private/self-hosted or contracted Nominatim-compatible endpoint.
// Never send customer home addresses to the public OSM Nominatim server.
const area = require("../config/deliveryArea");
let queue = Promise.resolve(),
  next = 0,
  pending = 0;
function fail(code, msg) {
  return Object.assign(new Error(msg), { statusCode: code });
}
async function request(path, params) {
  const apiKey = process.env.GEOAPIFY_API_KEY?.trim();
  const base = process.env.GEOCODER_BASE_URL;
  if (!base && !apiKey)
    throw fail(
      503,
      "Chưa cấu hình dịch vụ tra địa chỉ: thêm GEOAPIFY_API_KEY hoặc GEOCODER_BASE_URL vào Backend và khởi động lại.",
    );
  const useGeoapify = Boolean(apiKey);
  const url = useGeoapify
    ? new URL("https://api.geoapify.com/v1/geocode/" + path)
    : new URL(base.replace(/\/$/, "") + "/" + path);
  if (
    url.hostname === "nominatim.openstreetmap.org" ||
    !["http:", "https:"].includes(url.protocol)
  )
    throw fail(
      503,
      "Cần dùng dịch vụ định vị riêng được phép xử lý địa chỉ khách hàng.",
    );
  const query = useGeoapify
    ? path === "search"
      ? {
          text: params.q,
          filter: "countrycode:vn",
          limit: 3,
          lang: "vi",
          format: "json",
          apiKey,
        }
      : { lat: params.lat, lon: params.lon, lang: "vi", format: "json", apiKey }
    : { format: "jsonv2", addressdetails: "1", ...params };
  Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  if (pending >= 3)
    throw fail(429, "Dịch vụ địa chỉ đang bận. Vui lòng thử lại.");
  pending++;
  const task = queue.then(async () => {
    await new Promise((r) => setTimeout(r, Math.max(0, next - Date.now())));
    next = Date.now() + 1200;
    const headers = { "User-Agent": "coffeShop/1.0", "Accept-Language": "vi" };
    if (!useGeoapify && process.env.GEOCODER_BEARER_TOKEN)
      headers.Authorization = "Bearer " + process.env.GEOCODER_BEARER_TOKEN;
    try {
      const r = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(7500),
        redirect: "error",
      });
      if (!r.ok) throw new Error("provider");
      const body = await r.json();
      if (!useGeoapify) return body;
      const rows = Array.isArray(body.results) ? body.results : [];
      const mapped = rows
        .filter((x) => x.country_code === "vn")
        .map((x) => ({
          lat: x.lat,
          lon: x.lon,
          display_name: x.formatted,
          address: {
            country_code: x.country_code,
            state: x.state,
            city: x.city,
            province: x.county,
            ward: x.suburb,
            quarter: x.quarter,
            city_district: x.district,
            village: x.village,
            house_number: x.housenumber,
            road: x.street,
          },
          geoapify: true,
        }));
      return path === "search" ? mapped : mapped[0];
    } catch {
      throw fail(
        503,
        "Không tra được địa chỉ. Bạn vẫn có thể nhập địa chỉ thủ công.",
      );
    }
  });
  queue = task.catch(() => {});
  try {
    return await task;
  } finally {
    pending--;
  }
}
async function search(query) {
  const q = String(query || "").trim();
  if (q.length < 8 || q.length > 300)
    throw fail(400, "Địa chỉ cần từ 8 đến 300 ký tự.");
  const rows = await request("search", { q, limit: 3, countrycodes: "vn" });
  return (Array.isArray(rows) ? rows : [])
    .map((x) => ({
      ...area.parsePoint(x.lat, x.lon),
      label: String(x.display_name || "").slice(0, 400),
    }))
    .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
}
function addressFields(row) {
  const a = row?.address || {};
  if (a.country_code !== "vn")
    throw fail(
      422,
      "Chưa xác định được địa chỉ tại Việt Nam. Vui lòng nhập thủ công.",
    );
  const city = a.state || a.province || a.city || "";
  const candidates = [
    a.ward,
    a.quarter,
    a.suburb,
    a.village,
    a.town,
    a.municipality,
    a.city_district,
    a.neighbourhood,
  ].filter(Boolean);
  const ward =
    candidates.find((x) => x && /^(phường|xã|đặc khu)\s/i.test(x)) ||
    a.ward ||
    "";
  const street = [a.house_number, a.road || a.pedestrian || a.residential]
    .filter(Boolean)
    .join(" ");
  return {
    tinh_thanh: city.slice(0, 100),
    phuong_xa: ward.slice(0, 100),
    dia_chi_giao_hang: street.slice(0, 255),
    label: String(row.display_name || "").slice(0, 400),
    ...(row.geoapify || process.env.GEOCODE_CANDIDATES === "1"
      ? {
          city_candidates: [a.state, a.province, a.city].filter(Boolean),
          ward_candidates: candidates,
        }
      : {}),
  };
}
async function reverse(lat, lng) {
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !area.parsePoint(lat, lng)
  )
    throw fail(400, "Tọa độ không hợp lệ.");
  const row = await request("reverse", { lat, lon: lng, zoom: 18 });
  const fields = addressFields(row);
  const a = row.address || {};
  return {
    ...fields,
    city_candidates: [a.state, a.province, a.city].filter(Boolean),
    ward_candidates: [
      a.ward,
      a.quarter,
      a.suburb,
      a.village,
      a.town,
      a.municipality,
      a.city_district,
      a.neighbourhood,
    ].filter(Boolean),
  };
}
module.exports = {
  search,
  reverse,
  addressFields,
  configured: () =>
    Boolean(
      process.env.GEOAPIFY_API_KEY?.trim() || process.env.GEOCODER_BASE_URL,
    ),
  provider: () =>
    process.env.GEOAPIFY_API_KEY?.trim()
      ? "Geoapify"
      : process.env.GEOCODER_BASE_URL
        ? "Nominatim riêng"
        : null,
};
