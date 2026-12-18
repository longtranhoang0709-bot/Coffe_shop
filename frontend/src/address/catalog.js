let promise;
export function loadCatalog() {
  if (!promise)
    promise = fetch(`${import.meta.env.BASE_URL}vn-address.json`)
      .then(async (r) => {
        if (!r.ok) throw Error("Chưa có danh mục địa chỉ");
        const data = await r.json();
        if (
          !Array.isArray(data) ||
          data.length !== 34 ||
          data.reduce((n, p) => n + (p.wards?.length || 0), 0) !== 3321
        )
          throw Error("Danh mục địa chỉ không đầy đủ");
        return data;
      })
      .catch((e) => {
        promise = null;
        throw e;
      });
  return promise;
}
export function key(v) {
  return String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function cityKey(v) {
  const k = key(v);
  return /^(tp hcm|tphcm|hcm|sai gon|saigon|ho chi minh|ho chi minh city|tp ho chi minh|thanh pho ho chi minh)$/.test(
    k,
  )
    ? "ho chi minh"
    : k.replace(/^(tinh|thanh pho|tp) /, "").replace(/ (province|city)$/, "");
}
export function wardKey(v) {
  return key(v)
    .replace(/^(phuong|xa|thi tran|dac khu) /, "")
    .replace(/ (ward|commune)$/, "");
}
function unique(list, fn) {
  const a = list.filter(fn);
  return a.length === 1 ? a[0] : null;
}
export function matchProvince(data, value) {
  return unique(data, (p) => cityKey(p.name) === cityKey(value));
}
export function matchWard(province, value) {
  return (
    unique(province?.wards || [], (w) => key(w.name) === key(value)) ||
    unique(province?.wards || [], (w) => wardKey(w.name) === wardKey(value))
  );
}
export function matchGeocoded(data, a) {
  const province =
    matchProvince(data, a.tinh_thanh) ||
    (a.city_candidates || []).map((v) => matchProvince(data, v)).find(Boolean);
  const ward =
    matchWard(province, a.phuong_xa) ||
    (a.ward_candidates || []).map((v) => matchWard(province, v)).find(Boolean);
  return {
    city: province?.name || "",
    ward: ward?.name || "",
    street: a.dia_chi_giao_hang || "",
  };
}
