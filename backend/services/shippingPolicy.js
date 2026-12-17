"use strict";
const area = require("../config/deliveryArea");
const on = (v) => v === true || Number(v) === 1;
// '*' with drinks = local radius. '*' with packed-only = whole configured province.
function rank(zone, address, calc, point) {
  if (zone.dang_ap_dung != null && !on(zone.dang_ap_dung)) return 0;
  if (
    !address.tinh_thanh ||
    !address.phuong_xa ||
    !area.wardKey(address.phuong_xa)
  )
    return 0;
  if (area.cityKey(zone.tinh_thanh) !== area.cityKey(address.tinh_thanh))
    return 0;
  const drink = on(zone.cho_giao_do_uong),
    packed = on(zone.cho_giao_dong_goi);
  if ((calc.containsDrink && !drink) || (calc.containsPacked && !packed))
    return 0;
  const broad = String(zone.phuong_xa).trim() === "*";
  const local =
    area.cityKey(address.tinh_thanh) === "ho chi minh" &&
    area.configured &&
    point &&
    area.coverage(point).inside;
  if ((calc.containsDrink || (broad && drink)) && !local) return 0;
  if (
    !broad &&
    area.wardKey(zone.phuong_xa) !== area.wardKey(address.phuong_xa)
  )
    return 0;
  return broad ? (drink ? 2 : 1) : 3;
}
function select(zones, address, calc, point) {
  return (
    zones
      .map((zone) => ({ zone, rank: rank(zone, address, calc, point) }))
      .filter((x) => x.rank)
      .sort(
        (a, b) =>
          b.rank - a.rank ||
          Number(a.zone.phi_giao_hang) - Number(b.zone.phi_giao_hang) ||
          Number(a.zone.ma_khu_vuc) - Number(b.zone.ma_khu_vuc),
      )[0]?.zone || null
  );
}
module.exports = { rank, select };
