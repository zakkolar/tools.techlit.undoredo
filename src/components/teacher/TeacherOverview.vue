<script setup lang="ts">
import { t } from '@/i18n'
import ShopCounter from '../ShopCounter.vue'
import CustomizeSection from './CustomizeSection.vue'
import FaqItem from './FaqItem.vue'
import { SOURCE_URL } from './links'

/**
 * What teachers see when they open the site without any settings in the link.
 * Matches the overview pages of the mouse games (mouse.techlit.tools).
 */
</script>

<template>
  <div class="overview">
    <ShopCounter />

    <div class="scroller">
      <main class="card">
        <p class="text-xl font-bold tracking-wide text-shop-focus uppercase">Undo and redo practice</p>
        <div class="mt-1 flex flex-wrap items-center justify-between gap-4">
          <h1 class="text-4xl font-extrabold sm:text-5xl">{{ t('appTitle') }}</h1>
          <a href="#play" class="play-button">Play</a>
        </div>
        <p class="mt-4 max-w-lg text-xl">
          Make banners for silly customers who keep changing their minds. Use undo and redo to keep up!
        </p>

        <div class="mt-8 divide-y divide-control-border border-t border-control-border">
          <FaqItem question="Can I customize the game?">
            <CustomizeSection />
          </FaqItem>
          <FaqItem question="Is this privacy-friendly?">
            <p>Yes! This game runs entirely in your browser. No data is transmitted to me or any third parties.</p>
            <p>
              If you choose to customize the game, the URL parameters are all stored after the <code>#</code>. This information is
              kept in the browser. It is not sent back to the server.
            </p>
          </FaqItem>
          <FaqItem question="Is this open-source?">
            <p>Yes! The source code is <a :href="SOURCE_URL" target="_blank">here</a>.</p>
          </FaqItem>
          <FaqItem question="Who made this?">
            <p>
              My name is Zak Kolar and I'm an educator. See more information
              <a href="https://techlit.tools/about/" target="_blank">here</a>.
            </p>
          </FaqItem>
          <FaqItem question="Are there activities for other skills?">
            <p>Yes! Check out the collection <a href="https://techlit.tools/" target="_blank">here</a>.</p>
          </FaqItem>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
@reference "../../assets/main.css";

.overview {
  --counter-height: 8rem;
  @apply relative h-full overflow-hidden;
  /* The game turns this off, but teachers may want to copy the examples. */
  user-select: text;
}
.scroller {
  @apply absolute inset-0 overflow-y-auto px-4 py-10 sm:py-16;
}
.card {
  @apply mx-auto max-w-3xl rounded-[2rem] border-4 border-shop-border bg-white p-8 sm:p-10;
}
.play-button {
  @apply shrink-0 rounded-2xl bg-shop-accent px-8 py-3 text-2xl font-extrabold;
  transition: background-color 100ms;
}
.play-button:hover {
  @apply bg-shop-accent-strong;
}
.play-button:focus-visible {
  outline: 3px solid var(--color-shop-focus);
  outline-offset: 3px;
}
</style>
