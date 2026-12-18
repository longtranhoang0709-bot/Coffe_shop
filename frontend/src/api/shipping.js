import api from "./axios";

export const listDeliveryZones = () =>
  api.get("/shipping/zones").then((r) => r.data);
export const getDeliveryMapConfig = () =>
  api.get("/shipping/map-config").then((r) => r.data);
// Chi goi theo nhat nut cua khach hang, khong auto-complete.
export const findAddressOnMap = (q) =>
  api.post("/shipping/geocode", { q }, { timeout: 30000 }).then((r) => r.data);
export const reverseAddressOnMap = (point) =>
  api
    .post("/shipping/reverse-geocode", point, { timeout: 30000 })
    .then((r) => r.data);
