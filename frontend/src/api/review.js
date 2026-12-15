import api from "./axios";
export const getReviews = (params = {}) =>
  api.get("/reviews", { params }).then((r) => r.data);
export const getEligibleReviews = (params = {}) =>
  api.get("/reviews/eligible", { params }).then((r) => r.data);
export const createReview = (body) =>
  api.post("/reviews", body).then((r) => r.data);
