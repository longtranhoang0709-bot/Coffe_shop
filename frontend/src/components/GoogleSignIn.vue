<script>
// Load the official Google script once across route changes.
let scriptPromise;
function loadGoogle() {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id);
  if (!scriptPromise)
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      const timer = setTimeout(() => fail(), 15000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        scriptPromise = undefined;
        reject(new Error("Không tải được Google."));
      }
      script.onload = () => {
        clearTimeout(timer);
        if (window.google?.accounts?.id) resolve(window.google.accounts.id);
        else fail();
      };
      script.onerror = fail;
      document.head.appendChild(script);
    });
  return scriptPromise;
}
</script>
<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";
import { googleChallenge } from "../api/auth";
import { errorText } from "../api/axios";
const props = defineProps({
  mode: { type: String, default: "signin" },
  busy: Boolean,
  authenticate: { type: Function, required: true },
});
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const host = ref(null),
  loading = ref(false),
  error = ref(""),
  ready = ref(false),
  authenticating = ref(false);
let generation = 0,
  disposed = false;
async function setupButton() {
  if (!clientId || disposed) return;
  const run = ++generation;
  error.value = "";
  ready.value = false;
  loading.value = true;
  if (host.value) host.value.replaceChildren();
  try {
    const google = await loadGoogle();
    const { nonce } = await googleChallenge();
    if (disposed || run !== generation) return;
    google.initialize({
      client_id: clientId,
      nonce,
      ux_mode: "popup",
      auto_select: false,
      callback: async (response) => {
        if (
          disposed ||
          run !== generation ||
          authenticating.value ||
          props.busy
        )
          return;
        authenticating.value = true;
        error.value = "";
        try {
          await props.authenticate(response.credential);
        } catch (e) {
          if (!disposed) {
            ready.value = false;
            host.value?.replaceChildren();
            error.value = errorText(e, "Không đăng nhập được bằng Google.");
          }
        } finally {
          authenticating.value = false;
        }
      },
    });
    await nextTick();
    if (disposed || run !== generation || !host.value) return;
    google.renderButton(host.value, {
      theme: "outline",
      size: "large",
      shape: "rectangular",
      text: props.mode === "signup" ? "signup_with" : "signin_with",
      width: Math.min(400, Math.floor(host.value.clientWidth || 280)),
      locale: "vi",
    });
    ready.value = true;
  } catch (e) {
    if (!disposed && run === generation)
      error.value = e.response
        ? errorText(e)
        : "Không tải được Google. Vui lòng kiểm tra kết nối và cấu hình.";
  } finally {
    if (!disposed && run === generation) loading.value = false;
  }
}
onMounted(setupButton);
onBeforeUnmount(() => {
  disposed = true;
  generation++;
});
</script>
<template>
  <div class="auth-google-block" v-if="clientId">
    <div class="auth-divider"><span>hoặc tiếp tục với</span></div>
    <div
      ref="host"
      class="auth-google-host"
      :class="{ 'auth-google-disabled': busy || authenticating }"
      :inert="busy || authenticating"
      :aria-busy="loading || authenticating"
    ></div>
    <p v-if="loading" class="auth-google-hint" role="status">
      Đang tải Google…
    </p>
    <p v-if="authenticating" class="auth-google-hint" role="status">
      Đang xác thực tài khoản…
    </p>
    <div v-if="error" class="notice notice-error" role="alert">{{ error }}</div>
    <button
      v-if="!ready && !loading && !authenticating"
      type="button"
      class="btn btn-block auth-google-retry"
      @click="setupButton"
    >
      Thử lại Google
    </button>
  </div>
  <div v-else class="auth-google-block">
    <div class="auth-divider"><span>hoặc</span></div>
    <p class="auth-google-hint">Đăng nhập Google chưa được cấu hình.</p>
  </div>
</template>
