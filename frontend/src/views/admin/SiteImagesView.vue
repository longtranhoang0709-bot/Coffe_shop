<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import {
  ImagePlus,
  RotateCcw,
  Save,
  ExternalLink,
  Upload,
} from "lucide-vue-next";
import { useSiteImagesStore } from "../../stores/siteImages";
import {
  uploadSiteImage,
  editSiteImageAlt,
  resetSiteImage,
} from "../../api/siteImages";
import { errorText } from "../../api/axios";

const images = useSiteImagesStore();
const files = reactive({});
const previews = reactive({});
const descriptions = reactive({});
const fileKeys = reactive({});
const busy = ref("");
const message = ref("");
const error = ref("");
const rows = computed(() => images.slots);

onMounted(async () => {
  await refresh();
});
onBeforeUnmount(() => {
  for (const url of Object.values(previews)) URL.revokeObjectURL(url);
});

async function refresh() {
  await images.load(true);
  for (const row of images.slots)
    descriptions[row.vi_tri] = row.van_ban_thay_the;
  if (images.error) error.value = images.error;
}
function selectFile(event, slot) {
  const file = event.target.files?.[0];
  if (previews[slot]) {
    URL.revokeObjectURL(previews[slot]);
    delete previews[slot];
  }
  delete files[slot];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    error.value = "Chỉ nhận ảnh JPG, PNG hoặc WebP.";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    error.value = "Tệp ảnh không được vượt quá 5 MB.";
    return;
  }
  files[slot] = file;
  previews[slot] = URL.createObjectURL(file);
  message.value = "";
  error.value = "";
}
function clearLocal(slot) {
  if (previews[slot]) URL.revokeObjectURL(previews[slot]);
  delete previews[slot];
  delete files[slot];
  fileKeys[slot] = (fileKeys[slot] || 0) + 1;
}
async function save(slot) {
  const file = files[slot];
  if (!file) {
    error.value = "Hãy chọn ảnh mới trước khi tải lên.";
    return;
  }
  busy.value = slot;
  error.value = "";
  message.value = "";
  try {
    await uploadSiteImage(
      slot,
      file,
      descriptions[slot] || "Hình ảnh coffeShop",
    );
    clearLocal(slot);
    await refresh();
    message.value =
      "Đã cập nhật hình ảnh. Trang chủ sẽ hiển thị ảnh mới khi tải lại.";
  } catch (e) {
    error.value = errorText(e);
  } finally {
    busy.value = "";
  }
}
async function saveDescription(row) {
  busy.value = row.vi_tri;
  error.value = "";
  message.value = "";
  try {
    await editSiteImageAlt(
      row.vi_tri,
      descriptions[row.vi_tri] || row.ten_vi_tri,
    );
    await refresh();
    message.value = "Đã cập nhật mô tả ảnh.";
  } catch (e) {
    error.value = errorText(e);
  } finally {
    busy.value = "";
  }
}
async function restore(row) {
  if (!window.confirm(`Khôi phục ảnh mặc định cho “${row.ten_vi_tri}”?`))
    return;
  busy.value = row.vi_tri;
  error.value = "";
  message.value = "";
  try {
    await resetSiteImage(row.vi_tri);
    clearLocal(row.vi_tri);
    await refresh();
    message.value = "Đã khôi phục ảnh mặc định.";
  } catch (e) {
    error.value = errorText(e);
  } finally {
    busy.value = "";
  }
}
</script>
<template>
  <div class="admin-page">
    <div class="admin-page-heading">
      <div>
        <div class="admin-eyebrow">WEBSITE CONTENT / MEDIA</div>
        <h1>Hình ảnh & banner</h1>
        <p>
          Ảnh xem trước giữ tỷ lệ gốc. Banner nên dùng ảnh ngang 16:9, danh mục
          3:2; ảnh đăng nhập và đăng ký hiển thị theo tỷ lệ gốc.
        </p>
      </div>
      <a
        class="admin-btn outline"
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        >Xem trang chủ <ExternalLink :size="15"
      /></a>
    </div>
    <div v-if="error" class="admin-alert danger" role="alert">{{ error }}</div>
    <div v-if="message" class="admin-alert success" role="status">
      {{ message }}
    </div>
    <div v-if="images.loading" class="admin-hint">
      Đang tải dữ liệu hình ảnh...
    </div>
    <section class="siteimg-grid" aria-label="Danh sách hình ảnh giao diện">
      <article v-for="row in rows" :key="row.vi_tri" class="siteimg-card">
        <div class="siteimg-thumb">
          <img
            :src="previews[row.vi_tri] || images.imageFor(row.vi_tri)"
            :alt="descriptions[row.vi_tri] || row.ten_vi_tri"
          />
          <span class="siteimg-badge">{{
            previews[row.vi_tri]
              ? "ĐANG XEM TRƯỚC"
              : row.la_anh_mac_dinh
                ? "ẢNH MẶC ĐỊNH"
                : "ĐÃ TÙY CHỈNH"
          }}</span>
        </div>
        <div class="siteimg-details">
          <div class="siteimg-row">
            <h2>{{ row.ten_vi_tri }}</h2>
            <span>{{ row.ti_le_goi_y }}</span>
          </div>
          <p class="siteimg-key">
            {{ row.vi_tri }} · Khung hiển thị: ảnh phủ kín (cover)
          </p>
          <label class="admin-field">
            <span>Mô tả ảnh (alt text)</span>
            <input
              v-model="descriptions[row.vi_tri]"
              type="text"
              maxlength="180"
              :disabled="!!busy"
              placeholder="Mô tả hình ảnh"
            />
          </label>
          <label class="siteimg-file">
            <Upload :size="16" />
            <span>{{
              files[row.vi_tri]?.name ||
              "Chọn ảnh JPG / PNG / WebP (tối đa 5 MB)"
            }}</span>
            <input
              :key="fileKeys[row.vi_tri] || 0"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              :disabled="!!busy"
              @change="(e) => selectFile(e, row.vi_tri)"
            />
          </label>
          <div class="siteimg-actions">
            <button
              class="admin-btn dark"
              type="button"
              :disabled="!!busy || !files[row.vi_tri]"
              @click="save(row.vi_tri)"
            >
              <ImagePlus :size="15" />{{
                busy === row.vi_tri ? "Đang xử lý..." : "Tải ảnh lên"
              }}
            </button>
            <button
              class="admin-btn outline"
              type="button"
              :disabled="!!busy || row.la_anh_mac_dinh"
              @click="saveDescription(row)"
            >
              <Save :size="15" />Lưu mô tả
            </button>
            <button
              class="admin-btn outline"
              type="button"
              :disabled="!!busy || row.la_anh_mac_dinh"
              @click="restore(row)"
            >
              <RotateCcw :size="15" />Mặc định
            </button>
          </div>
        </div>
      </article>
    </section>
    <p class="admin-hint">
      Ảnh sản phẩm được quản lý riêng ở mục <strong>Sản phẩm</strong>. Banner
      tại đây là hình minh họa giao diện, không ảnh hưởng dữ liệu đơn hàng hay
      VNPay.
    </p>
  </div>
</template>
