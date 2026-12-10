import api from "./axios";

export const listDeliveryZones = () =>
  api.get("/shipping/zones").then((r) => r.data);
export const getDeliveryMapConfig = () =>
  api.get("/shipping/map-config").then((r) => r.data);
// Chi goi theo nhat nut cua khach hang, khong auto-complete.
export const findAddressOnMap = (q) =>
  api
    .get("/shipping/geocode", { params: { q }, timeout: 12000 })
    .then((r) => r.data);
