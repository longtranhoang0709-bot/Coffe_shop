"use strict";

// Vung giao noi thanh la CHINH SACH GIAO HANG CUA QUAN, khong phai ranh gioi hanh chinh.
// Cau hinh trong backend/.env; khong doan vi tri cua quan.
const lat = Number(process.env.SHOP_LAT);
const lng = Number(process.env.SHOP_LNG);
const radiusKm = Number(process.env.INNER_DELIVERY_RADIUS_KM);
const configured =
  process.env.SHOP_LAT !== undefined &&
  process.env.SHOP_LNG !== undefined &&
  process.env.INNER_DELIVERY_RADIUS_KM !== undefined &&
  Number.isFinite(lat) &&
  lat >= -90 &&
  lat <= 90 &&
  Number.isFinite(lng) &&
  lng >= -180 &&
  lng <= 180 &&
  Number.isFinite(radiusKm) &&
  radiusKm > 0 &&
  radiusKm <= 50;

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function cityKey(value) {
  const v = normalize(value);
  if (
    /^(tp hcm|tphcm|hcm|sai gon|saigon|ho chi minh|ho chi minh city|tp ho chi minh|thanh pho ho chi minh)$/.test(
      v,
    )
  ) {
    return "ho chi minh";
  }
  return v
    .replace(/^(tinh|thanh pho|tp)\s+/, "")
    .replace(/\s+(province|city)$/, "");
}

function wardKey(value) {
  return normalize(value)
    .replace(/^(phuong|xa|thi tran)\s+/, "")
    .replace(/\s+quan\s+\d+$/, "");
}

function parsePoint(latitude, longitude) {
  if (
    latitude === undefined ||
    latitude === null ||
    latitude === "" ||
    longitude === undefined ||
    longitude === null ||
    longitude === ""
  )
    return null;
  const a = Number(latitude),
    b = Number(longitude);
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    a < -90 ||
    a > 90 ||
    b < -180 ||
    b > 180
  )
    return null;
  return { lat: a, lng: b };
}

function distanceKm(from, to) {
  const rad = (n) => (n * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLon = rad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function coverage(point) {
  if (!configured)
    return { configured: false, inside: false, distance_km: null };
  const distance = point ? distanceKm({ lat, lng }, point) : null;
  return {
    configured: true,
    inside: distance !== null && distance <= radiusKm,
    distance_km: distance === null ? null : Math.round(distance * 100) / 100,
  };
}

function publicConfig() {
  return {
    configured,
    shop: configured ? { lat, lng } : null,
    radius_km: configured ? radiusKm : null,
    region_label: "Vung giao noi thanh do quan cau hinh (ban kinh tham khao)",
    distance_type: "duong_chim_bay",
    notice:
      "Khoang cach duong thang, khong phai quang duong lai xe. Vung ve khong phai ranh gioi hanh chinh TP.HCM.",
  };
}

module.exports = {
  configured,
  normalize,
  cityKey,
  wardKey,
  parsePoint,
  coverage,
  publicConfig,
};
