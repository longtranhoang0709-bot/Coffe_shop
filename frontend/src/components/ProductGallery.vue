<script setup>
import { computed, ref, watch } from "vue";
import { productImage } from "../api/products";
const props = defineProps({
  images: { type: Array, default: () => [] },
  productType: String,
  name: String,
  productId: [Number, String],
});
const index = ref(0);
const imagesSorted = computed(() => {
  const rows = [...props.images]
    .filter((r) => r?.duong_dan_anh)
    .sort(
      (a, b) =>
        Number(b.la_anh_chinh || 0) - Number(a.la_anh_chinh || 0) ||
        Number(a.ma_hinh_anh) - Number(b.ma_hinh_anh),
    );
  return rows.length
    ? rows.map((r) => productImage(r.duong_dan_anh, props.productType))
    : [productImage(null, props.productType)];
});
watch([() => props.productId, imagesSorted], () => {
  index.value = 0;
});
function move(delta) {
  index.value =
    (index.value + delta + imagesSorted.value.length) %
    imagesSorted.value.length;
}
let touchX = null,
  touchY = null;
function start(e) {
  touchX = e.changedTouches[0]?.clientX;
  touchY = e.changedTouches[0]?.clientY;
}
function end(e) {
  const t = e.changedTouches[0];
  if (
    t &&
    touchX != null &&
    Math.abs(t.clientX - touchX) > 45 &&
    Math.abs(t.clientX - touchX) > Math.abs(t.clientY - touchY)
  )
    move(t.clientX < touchX ? 1 : -1);
  touchX = null;
  touchY = null;
}
function fallback(e) {
  const url = productImage(null, props.productType);
  if (!e.target.src.endsWith(url)) e.target.src = url;
}
</script>
<template>
  <section
    class="pg"
    aria-label="Hình ảnh sản phẩm"
    tabindex="0"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <div
      class="pg-stage detail-image"
      @touchstart.passive="start"
      @touchend.passive="end"
    >
      <img
        :key="imagesSorted[index]"
        :src="imagesSorted[index]"
        :alt="`${name} - ảnh ${index + 1}`"
        @error="fallback"
      />
      <template v-if="imagesSorted.length > 1">
        <button
          type="button"
          class="pg-arrow prev"
          aria-label="Ảnh trước"
          @click="move(-1)"
        >
          ‹
        </button>
        <button
          type="button"
          class="pg-arrow next"
          aria-label="Ảnh tiếp theo"
          @click="move(1)"
        >
          ›
        </button>
        <span class="pg-count" aria-live="polite"
          >{{ index + 1 }} / {{ imagesSorted.length }}</span
        >
      </template>
    </div>
    <div v-if="imagesSorted.length > 1" class="pg-thumbs" aria-label="Chọn ảnh">
      <button
        v-for="(src, i) in imagesSorted"
        :key="i"
        type="button"
        :class="{ active: index === i }"
        :aria-pressed="index === i"
        :aria-label="`Xem ảnh ${i + 1}`"
        @click="index = i"
      >
        <img :src="src" alt="" loading="lazy" @error="fallback" />
      </button>
    </div>
  </section>
</template>
<style scoped>
.pg {
  min-width: 0;
  align-self: start;
}
.pg-stage {
  position: relative;
  touch-action: pan-y;
}
.pg-stage img {
  object-fit: contain !important;
}
.pg-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 42px;
  height: 42px;
  border: 1px solid #d9d5cd;
  background: #fff;
  color: #24211e;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  border-radius: 50%;
  box-shadow: 0 2px 9px #0002;
}
.pg-arrow.prev {
  left: 12px;
}
.pg-arrow.next {
  right: 12px;
}
.pg-count {
  position: absolute;
  right: 12px;
  bottom: 12px;
  background: #222b;
  color: #fff;
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 20px;
}
.pg-thumbs {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 12px 2px;
  scrollbar-width: thin;
}
.pg-thumbs button {
  flex: 0 0 76px;
  height: 76px;
  border: 1px solid #d9d5cd;
  padding: 3px;
  background: #fff;
  cursor: pointer;
}
.pg-thumbs button.active {
  border: 2px solid #594430;
}
.pg-thumbs img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
