<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, ArrowLeft } from "lucide-vue-next";
import { useSiteImagesStore } from "../stores/siteImages";
import { useAuthStore } from "../stores/auth";
import { useCartStore } from "../stores/cart";
import { resetPassword } from "../api/auth";
import { errorText } from "../api/axios";
const images = useSiteImagesStore(),
  route = useRoute(),
  router = useRouter(),
  auth = useAuthStore(),
  cart = useCartStore();
const rawToken = new URLSearchParams(route.hash.slice(1)).get("token") || "";
const token = /^[a-f0-9]{64}$/.test(rawToken) ? rawToken : "";
const password = ref(""),
  confirm = ref(""),
  visible = ref(false),
  loading = ref(false),
  error = ref("");
onMounted(() => {
  if (route.hash) router.replace({ path: "/reset-password", hash: "" });
  images.load();
});
async function submit() {
  if (loading.value || !token) return;
  error.value = "";
  if (password.value !== confirm.value) {
    error.value = "Mật khẩu xác nhận không khớp.";
    return;
  }
  if (
    password.value.length < 8 ||
    new TextEncoder().encode(password.value).length > 72
  ) {
    error.value = "Mật khẩu tối thiểu 8 ký tự và tối đa 72 byte.";
    return;
  }
  loading.value = true;
  try {
    await resetPassword(token, password.value);
    auth.logout();
    cart.reset();
    router.replace({ name: "login", query: { reset: "1" } });
  } catch (e) {
    error.value = errorText(e, "Chưa đổi được mật khẩu.");
  } finally {
    loading.value = false;
  }
}
</script>
<template>
  <div class="auth-wrap auth-polished">
    <div class="auth-art">
      <img
        :src="images.imageFor('DANG_NHAP_ANH')"
        :alt="images.altFor('DANG_NHAP_ANH')"
      />
    </div>
    <div class="auth-form-panel">
      <div class="auth-box auth-recovery-box">
        <span class="eyebrow">A FRESH START</span>
        <h1>Đặt lại mật khẩu.</h1>
        <p>
          Chọn mật khẩu mới, ít nhất 8 ký tự. Sau khi lưu, bạn cần đăng nhập
          lại.
        </p>
        <div v-if="!token" class="notice notice-error" role="alert">
          Liên kết không hợp lệ. Hãy mở lại email hoặc yêu cầu liên kết mới.
        </div>
        <form v-else @submit.prevent="submit">
          <div class="field">
            <label for="new-pass">Mật khẩu mới</label
            ><input
              id="new-pass"
              class="input"
              v-model="password"
              :type="visible ? 'text' : 'password'"
              minlength="8"
              autocomplete="new-password"
              required
            />
          </div>
          <div class="field">
            <label for="confirm-pass">Nhập lại mật khẩu</label
            ><input
              id="confirm-pass"
              class="input"
              v-model="confirm"
              :type="visible ? 'text' : 'password'"
              autocomplete="new-password"
              required
            />
          </div>
          <button
            type="button"
            class="text-button"
            style="justify-self: start"
            @click="visible = !visible"
          >
            {{ visible ? "Ẩn mật khẩu" : "Hiện mật khẩu" }}
          </button>
          <div v-if="error" class="notice notice-error" role="alert">
            {{ error }}
          </div>
          <button
            type="submit"
            class="btn btn-dark btn-block"
            :disabled="loading"
          >
            {{ loading ? "ĐANG LƯU…" : "LƯU MẬT KHẨU MỚI" }}
            <ArrowRight :size="17" />
          </button>
        </form>
        <RouterLink to="/forgot-password" class="auth-back-link"
          ><ArrowLeft :size="16" /> Yêu cầu liên kết mới</RouterLink
        >
      </div>
    </div>
  </div>
</template>
