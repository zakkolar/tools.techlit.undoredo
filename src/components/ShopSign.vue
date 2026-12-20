<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'
import { SIGN_TILT_DEGREES, type SignPosition } from '@/layout/wallLayout'

/** The shop's own banner, with its name. Big on the opening screen, then smaller above the toolbar. */
const props = defineProps<{
  /** null until the wall has been measured. */
  position: SignPosition | null
  /** Page load: above the screen, waiting to drop in. */
  waiting: boolean
  /** Page load: dropping in. */
  dropping: boolean
  /** How long the drop takes. */
  dropMs: number
}>()

const style = computed(() => ({
  '--sign-tilt': `${-SIGN_TILT_DEGREES}deg`,
  '--drop-ms': `${props.dropMs}ms`,
  ...(props.position && {
    left: `${props.position.centerX}px`,
    top: `${props.position.centerY}px`,
    fontSize: `${props.position.fontSize}px`,
  }),
}))
</script>

<template>
  <div class="shop-sign hanging-strings" :class="{ waiting, dropping }" :style="style">
    <h1>{{ t('appTitle') }}</h1>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

/*
 * Sizes are in em, so everything scales along with the font size.
 * It glides together with the customer (--slide-ms comes from GameScreen) and the history panel.
 */
.shop-sign {
  @apply pointer-events-none absolute rounded-[0.25em] border-4 border-shop-border bg-shop-highlight;
  padding: 0.15em 0.8em;
  transform: translate(-50%, -50%) rotate(var(--sign-tilt));
  box-shadow: inset 0 max(-0.08em, -5px) 0 var(--color-shop-highlight-shade);
  transition:
    left var(--slide-ms) cubic-bezier(0.45, 0, 0.2, 1),
    top var(--slide-ms) cubic-bezier(0.45, 0, 0.2, 1),
    font-size var(--slide-ms) cubic-bezier(0.45, 0, 0.2, 1),
    transform 600ms cubic-bezier(0.45, 0, 0.2, 1);
}
/* Page load: drops with the same easing as the customer column, so they slow down and stop together. */
.shop-sign.dropping {
  transition: transform var(--drop-ms) cubic-bezier(0.45, 0, 0.2, 1);
}
.shop-sign.waiting {
  visibility: hidden;
  transform: translate(-50%, -100vh) rotate(var(--sign-tilt));
  transition: none;
}
.shop-sign h1 {
  @apply leading-none font-black tracking-tight whitespace-nowrap;
  font-size: 1em;
}
</style>
