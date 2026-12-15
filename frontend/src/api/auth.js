import api from "./axios";

export const loginAccount = (payload) =>
  api.post("/auth/login", payload).then((r) => r.data);
export const registerAccount = (payload) =>
  api.post("/auth/register", payload).then((r) => r.data);
export const fetchMe = () => api.get("/auth/me").then((r) => r.data.user);

export const requestPasswordReset = (email) =>
  api.post("/auth/forgot-password", { email }).then((r) => r.data);
export const resetPassword = (token, mat_khau) =>
  api.post("/auth/reset-password", { token, mat_khau }).then((r) => r.data);
