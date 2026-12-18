import api from "./axios";
export const listAvailablePromotions = () =>
  api.get("/promotions/available").then((r) => r.data);
