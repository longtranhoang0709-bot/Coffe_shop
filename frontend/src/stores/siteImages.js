import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { listSiteImages, siteImageUrl } from "../api/siteImages";

// Fallback khi backend chua khoi dong hoac chua chay migration.
export const FALLBACK_SITE_IMAGES = [
  [
    "TRANG_CHU_HERO",
    "Ảnh Hero trang chủ",
    "/images/hero-cup.svg",
    "Banner coffeShop",
    "16:9",
  ],
  [
    "DANG_NHAP_ANH",
    "Ảnh đăng nhập",
    "/images/hero-cup.svg",
    "Cà phê cho ngày mới",
    "Tỷ lệ gốc (4:3 hoặc 3:2)",
  ],
  [
    "DANG_KY_ANH",
    "Ảnh đăng ký",
    "/images/pack.svg",
    "Cà phê hạt nguyên chất",
    "Tỷ lệ gốc (4:3 hoặc 3:2)",
  ],
  [
    "DANH_MUC_DO_UONG",
    "Ảnh danh mục đồ uống",
    "/images/drink.svg",
    "Đồ uống pha chế",
    "3:2",
  ],
  [
    "DANH_MUC_DONG_GOI",
    "Ảnh danh mục cà phê đóng gói",
    "/images/pack.svg",
    "Cà phê hạt và bột",
    "3:2",
  ],
  [
    "DANH_MUC_KHAM_PHA",
    "Ảnh danh mục khám phá",
    "/images/beans.svg",
    "Hạt cà phê",
    "3:2",
  ],
  [
    "GIOI_THIEU_HAT",
    "Ảnh giới thiệu cà phê hạt",
    "/images/pack.svg",
    "Cà phê rang xay đóng gói",
    "16:9",
  ],
];

export const useSiteImagesStore = defineStore("siteImages", () => {
  const overrides = ref({});
  const loaded = ref(false);
  const loading = ref(false);
  const error = ref("");
  const slots = computed(() =>
    FALLBACK_SITE_IMAGES.map(
      ([
        vi_tri,
        ten_vi_tri,
        duong_dan_mac_dinh,
        van_ban_thay_the,
        ti_le_goi_y,
      ]) => ({
        vi_tri,
        ten_vi_tri,
        duong_dan_mac_dinh,
        ti_le_goi_y,
        duong_dan_anh:
          overrides.value[vi_tri]?.duong_dan_anh || duong_dan_mac_dinh,
        van_ban_thay_the:
          overrides.value[vi_tri]?.van_ban_thay_the || van_ban_thay_the,
        la_anh_mac_dinh: overrides.value[vi_tri]?.la_anh_mac_dinh ?? true,
      }),
    ),
  );
  async function load(force = false) {
    if (loading.value || (loaded.value && !force)) return;
    loading.value = true;
    error.value = "";
    try {
      const result = await listSiteImages();
      overrides.value = Object.fromEntries(
        (result.images || []).map((row) => [row.vi_tri, row]),
      );
      loaded.value = true;
    } catch (err) {
      error.value =
        err.response?.data?.message || "Chưa tải được hình ảnh từ máy chủ.";
    } finally {
      loading.value = false;
    }
  }
  function getRow(slot) {
    return slots.value.find((row) => row.vi_tri === slot);
  }
  function imageFor(slot) {
    return siteImageUrl(getRow(slot)?.duong_dan_anh || "");
  }
  function altFor(slot) {
    return getRow(slot)?.van_ban_thay_the || "";
  }
  return { slots, loaded, loading, error, load, imageFor, altFor };
});
