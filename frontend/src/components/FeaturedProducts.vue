<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-vue-next";
import { getProducts } from "../api/products";
import { errorText } from "../api/axios";
import ProductCard from "./ProductCard.vue";

const products = ref([]),
  loading = ref(true),
  error = ref("");
const rail = ref(null),
  canPrev = ref(false),
  canNext = ref(false);
let observer;
let pointer = null,
  suppressClick = false;
const dragging = ref(false);
function pointerDown(e) {
  if (e.pointerType !== "mouse" || e.button !== 0 || !rail.value) return;
  suppressClick = false;
  pointer = { id: e.pointerId, x: e.clientX, start: rail.value.scrollLeft };
}
function pointerMove(e) {
  if (!pointer || pointer.id !== e.pointerId || !rail.value) return;
  if (!(e.buttons & 1)) {
    pointerEnd(e);
    return;
  }
  const delta = e.clientX - pointer.x;
  if (!dragging.value && Math.abs(delta) < 7) return;
  if (!dragging.value) {
    dragging.value = true;
    suppressClick = true;
    rail.value.setPointerCapture?.(e.pointerId);
  }
  e.preventDefault();
  rail.value.scrollLeft = pointer.start - delta;
}
function pointerEnd(e) {
  if (!pointer || pointer.id !== e.pointerId) return;
  pointer = null;
  dragging.value = false;
  if (rail.value?.hasPointerCapture?.(e.pointerId))
    rail.value.releasePointerCapture(e.pointerId);
  updateScroll();
}
function pointerLeave(e) {
  if (!dragging.value) pointerEnd(e);
}
function blockDraggedClick(e) {
  if (suppressClick) {
    e.preventDefault();
    e.stopPropagation();
    suppressClick = false;
  }
}
function updateScroll() {
  const el = rail.value;
  canPrev.value = !!el && el.scrollLeft > 2;
  canNext.value = !!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
}
function move(direction) {
  const el = rail.value;
  if (!el) return;
  const first = el.firstElementChild;
  const step = first
    ? first.getBoundingClientRect().width +
      parseFloat(getComputedStyle(el).columnGap || "0")
    : el.clientWidth;
  el.scrollBy({
    left: direction * step,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  });
}
async function load() {
  loading.value = true;
  error.value = "";
  observer?.disconnect();
  try {
    const data = await getProducts({ limit: 6, sort: "ban_chay" });
    products.value = (data.products || []).slice(0, 6);
  } catch (e) {
    error.value = errorText(e);
  } finally {
    loading.value = false;
  }
  await nextTick();
  if (rail.value) {
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScroll);
      observer.observe(rail.value);
    }
    updateScroll();
  }
}
onMounted(() => {
  load();
  window.addEventListener("resize", updateScroll);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener("resize", updateScroll);
});
</script>
<template>
  <section
    class="container page-section cs-featured"
    aria-labelledby="featured-heading"
  >
    <div class="cs-featured-heading">
      <div>
        <span class="eyebrow">THE COFFESHOP SELECTION</span>
        <h2 id="featured-heading">Sản phẩm nổi bật.</h2>
        <p>Những hương vị được yêu thích, dành cho mỗi khoảnh khắc.</p>
      </div>
      <div class="cs-featured-controls">
        <RouterLink class="arrow-link" to="/menu"
          >Xem thực đơn <ArrowUpRight :size="15"
        /></RouterLink>
        <button
          type="button"
          class="cs-slide-button"
          aria-label="Sản phẩm trước"
          aria-controls="featured-rail"
          :disabled="!canPrev"
          @click="move(-1)"
        >
          <ArrowLeft :size="18" />
        </button>
        <button
          type="button"
          class="cs-slide-button"
          aria-label="Sản phẩm tiếp theo"
          aria-controls="featured-rail"
          :disabled="!canNext"
          @click="move(1)"
        >
          <ArrowRight :size="18" />
        </button>
      </div>
    </div>
    <div v-if="loading" class="busy">Đang tải sản phẩm nổi bật...</div>
    <div v-else-if="error" class="notice notice-error">
      {{ error }}
      <button type="button" class="cs-text-action" @click="load">
        Thử lại
      </button>
    </div>
    <div v-else-if="!products.length" class="empty-state">
      Sản phẩm đang được cập nhật.
    </div>
    <div
      v-else
      id="featured-rail"
      ref="rail"
      class="cs-featured-rail"
      :class="{ 'is-dragging': dragging }"
      tabindex="0"
      aria-label="Danh sách sản phẩm nổi bật, cuộn ngang"
      @scroll.passive="updateScroll"
      @pointerdown="pointerDown"
      @pointermove="pointerMove"
      @pointerup="pointerEnd"
      @pointercancel="pointerEnd"
      @pointerleave="pointerLeave"
      @lostpointercapture="pointerEnd"
      @dragstart.prevent
      @click.capture="blockDraggedClick"
      @keydown.left.self.prevent="move(-1)"
      @keydown.right.self.prevent="move(1)"
    >
      <ProductCard
        v-for="product in products"
        :key="product.ma_san_pham"
        :product="product"
      />
    </div>
    <div v-if="products.length && !loading && !error" class="cs-featured-foot">
      <span>{{ products.length }} sản phẩm tuyển chọn</span
      ><span>Kéo ngang để khám phá <ArrowRight :size="13" /></span>
    </div>
  </section>
</template>
