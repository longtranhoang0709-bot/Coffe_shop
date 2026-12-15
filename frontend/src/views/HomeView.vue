<script setup>
import { onMounted, ref } from "vue";
import { ArrowUpRight, Leaf, Truck, Coffee } from "lucide-vue-next";
import { getProducts } from "../api/products";
import { errorText } from "../api/axios";
import ProductCard from "../components/ProductCard.vue";
import FeaturedProducts from "../components/FeaturedProducts.vue";
import { useSiteImagesStore } from "../stores/siteImages";

const siteImages = useSiteImagesStore();
onMounted(() => siteImages.load());
const products = ref([]);
const loading = ref(true);
const error = ref("");
onMounted(async () => {
  try {
    products.value = (await getProducts({ limit: 8 })).products || [];
  } catch (e) {
    error.value = errorText(e);
  } finally {
    loading.value = false;
  }
});
</script>
<template>
  <div class="home-polished">
    <!-- Banner 16:9, giu hai nut dieu huong va khong chen tieu de. -->
    <section class="hero hero-fullbleed" aria-label="Banner coffeShop">
      <img
        class="hero-cover-photo"
        :class="{
          'is-illustration': siteImages
            .imageFor('TRANG_CHU_HERO')
            .endsWith('.svg'),
        }"
        :src="siteImages.imageFor('TRANG_CHU_HERO')"
        :alt="siteImages.altFor('TRANG_CHU_HERO')"
        fetchpriority="high"
      />
      <div class="hero-cover-shade" aria-hidden="true"></div>
      <div class="container hero-cover-actions">
        <RouterLink class="hero-cover-btn hero-cover-btn-primary" to="/menu">
          KHÁM PHÁ THỰC ĐƠN <ArrowUpRight :size="17" />
        </RouterLink>
        <RouterLink
          class="hero-cover-btn hero-cover-btn-secondary"
          :to="{ name: 'menu', query: { type: 'DONG_GOI' } }"
        >
          CÀ PHÊ HẠT &amp; BỘT <ArrowUpRight :size="17" />
        </RouterLink>
      </div>
    </section>
    <div class="trust-bar">
      <div class="container trust-inner">
        <div><Coffee :size="17" :stroke-width="1.6" /> PHA CHẾ MỖI NGÀY</div>
        <div>
          <Leaf :size="17" :stroke-width="1.6" /> CÀ PHÊ HẠT NGUYÊN CHẤT
        </div>
        <div><Truck :size="17" :stroke-width="1.6" /> GIAO HÀNG LINH HOẠT</div>
      </div>
    </div>
    <FeaturedProducts />
    <section class="container page-section">
      <div class="section-heading">
        <div>
          <span class="eyebrow">CHỌN HƯƠNG VỊ CỦA BẠN</span>
          <h2>Một tách dành riêng cho bạn.</h2>
        </div>
        <p>
          Thưởng thức một tách cà phê tại quán, mang đi hoặc chọn những hạt rang
          yêu thích để pha tại nhà.
        </p>
      </div>
      <div class="category-grid">
        <RouterLink
          :to="{ name: 'menu', query: { type: 'DO_UONG' } }"
          class="category-tile"
          ><img
            loading="lazy"
            :class="{
              'is-illustration': siteImages
                .imageFor('DANH_MUC_DO_UONG')
                .endsWith('.svg'),
            }"
            :src="siteImages.imageFor('DANH_MUC_DO_UONG')"
            :alt="siteImages.altFor('DANH_MUC_DO_UONG')" />
          <div class="tile-copy">
            <span>01 / SIGNATURE</span>
            <h3>Đồ uống pha chế</h3>
          </div>
          <ArrowUpRight class="tile-arrow" :size="23"
        /></RouterLink>
        <RouterLink
          :to="{ name: 'menu', query: { type: 'DONG_GOI' } }"
          class="category-tile"
          ><img
            loading="lazy"
            :class="{
              'is-illustration': siteImages
                .imageFor('DANH_MUC_DONG_GOI')
                .endsWith('.svg'),
            }"
            :src="siteImages.imageFor('DANH_MUC_DONG_GOI')"
            :alt="siteImages.altFor('DANH_MUC_DONG_GOI')" />
          <div class="tile-copy">
            <span>02 / PREMIUM</span>
            <h3>Hạt cà phê nguyên chất</h3>
          </div>
          <ArrowUpRight class="tile-arrow" :size="23"
        /></RouterLink>
        <RouterLink to="/menu" class="category-tile"
          ><img
            loading="lazy"
            :class="{
              'is-illustration': siteImages
                .imageFor('DANH_MUC_KHAM_PHA')
                .endsWith('.svg'),
            }"
            :src="siteImages.imageFor('DANH_MUC_KHAM_PHA')"
            :alt="siteImages.altFor('DANH_MUC_KHAM_PHA')" />
          <div class="tile-copy">
            <span>03 / DISCOVER</span>
            <h3>Khám phá mọi hương vị</h3>
          </div>
          <ArrowUpRight class="tile-arrow" :size="23"
        /></RouterLink>
      </div>
    </section>
    <section class="container page-section home-products-section">
      <div class="section-heading">
        <div>
          <span class="eyebrow">THE COFFESHOP COLLECTION</span>
          <h2>Lựa chọn hôm nay.</h2>
        </div>
        <RouterLink class="arrow-link" to="/menu"
          >Xem toàn bộ thực đơn <ArrowUpRight :size="16"
        /></RouterLink>
      </div>
      <div v-if="loading" class="busy">Đang tải thực đơn...</div>
      <div v-else-if="error" class="notice notice-error">{{ error }}</div>
      <div v-else-if="products.length" class="product-grid">
        <ProductCard
          v-for="product in products"
          :key="product.ma_san_pham"
          :product="product"
        />
      </div>
      <div v-else class="empty-state">
        <h3>Thực đơn đang được cập nhật</h3>
        <p>Hãy quay lại sau để khám phá những hương vị mới.</p>
      </div>
    </section>
    <!-- Banner ca phe hat: chi giu CTA, khong phu tieu de lon len anh. -->
    <section class="story-section story-fullbleed">
      <img
        class="story-cover-photo"
        :class="{
          'is-illustration': siteImages
            .imageFor('GIOI_THIEU_HAT')
            .endsWith('.svg'),
        }"
        :src="siteImages.imageFor('GIOI_THIEU_HAT')"
        :alt="siteImages.altFor('GIOI_THIEU_HAT')"
        loading="lazy"
      />
      <div class="story-cover-shade" aria-hidden="true"></div>
      <div class="container story-cover-content">
        <RouterLink
          class="hero-cover-btn hero-cover-btn-primary"
          :to="{ name: 'menu', query: { type: 'DONG_GOI' } }"
        >
          KHÁM PHÁ CÀ PHÊ NGUYÊN CHẤT <ArrowUpRight :size="16" />
        </RouterLink>
      </div>
    </section>
  </div>
</template>
