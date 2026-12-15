<script setup>
import { onMounted, ref } from "vue";
import { ArrowRight, ArrowLeft } from "lucide-vue-next";
import { useSiteImagesStore } from "../stores/siteImages";
import { requestPasswordReset } from "../api/auth";
import { errorText } from "../api/axios";
const images = useSiteImagesStore(),
  email = ref(""),
  loading = ref(false),
  error = ref(""),
  success = ref("");
onMounted(() => images.load());
async function submit() {
  if (loading.value) return;
  loading.value = true;
  error.value = "";
  success.value = "";
  try {
    const data = await requestPasswordReset(email.value);
    success.value = data.message;
  } catch (e) {
    error.value = errorText(e, "Chưa gửi được yêu cầu. Vui lòng thử lại.");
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
        <span class="eyebrow">ACCOUNT RECOVERY</span>
        <h1>Quên mật khẩu?</h1>
        <p>Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>
        <form @submit.prevent="submit">
          <div class="field">
            <label for="reset-email">Email</label
            ><input
              id="reset-email"
              v-model.trim="email"
              class="input"
              type="email"
              autocomplete="email"
              maxlength="255"
              required
              placeholder="email@example.com"
            />
          </div>
          <div v-if="error" class="notice notice-error" role="alert">
            {{ error }}
          </div>
          <div v-if="success" class="notice notice-success" role="status">
            {{ success }} Liên kết có hiệu lực 15 phút.
          </div>
          <button
            type="submit"
            class="btn btn-dark btn-block"
            :disabled="loading"
          >
            {{
              loading
                ? "ĐANG GỬI…"
                : success
                  ? "GỬI LẠI LIÊN KẾT"
                  : "GỬI LIÊN KẾT"
            }}
            <ArrowRight :size="17" />
          </button>
        </form>
        <RouterLink to="/login" class="auth-back-link"
          ><ArrowLeft :size="16" /> Quay lại đăng nhập</RouterLink
        >
      </div>
    </div>
  </div>
</template>
