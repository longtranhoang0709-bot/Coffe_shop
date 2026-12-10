import api, { BACKEND_ORIGIN } from "./axios";

export const listSiteImages = async () => (await api.get("/site-images")).data;

export function siteImageUrl(value) {
  if (!value) return "";
  // Chi tao URL tu duong dan tin cay cua Backend hoac asset public cua frontend.
  if (value.startsWith("/uploads/site/")) return `${BACKEND_ORIGIN}${value}`;
  if (value.startsWith("/images/")) return value;
  return "";
}

export async function uploadSiteImage(slot, file, alt) {
  const form = new FormData();
  form.append("image", file);
  form.append("van_ban_thay_the", alt);
  const { data } = await api.post(
    `/site-images/${encodeURIComponent(slot)}`,
    form,
    {
      headers: { "Content-Type": undefined },
      timeout: 30000,
    },
  );
  return data;
}

export async function editSiteImageAlt(slot, alt) {
  const { data } = await api.patch(`/site-images/${encodeURIComponent(slot)}`, {
    van_ban_thay_the: alt,
  });
  return data;
}

export async function resetSiteImage(slot) {
  const { data } = await api.delete(`/site-images/${encodeURIComponent(slot)}`);
  return data;
}
