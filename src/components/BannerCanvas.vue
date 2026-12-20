<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBannerSelection } from '@/composables/useBannerSelection'
import { BACKGROUND_COLORS, FONTS, TEXT_COLORS } from '@/data/palette'
import { t } from '@/i18n'
import type { BannerState, CharRange, TextFormat } from '@/game/banner/BannerState'
import { groupMarkedRuns } from '@/game/banner/markedRuns'
import type { MistakeMarks } from '@/game/ShopGame'

const props = defineProps<{
  state: BannerState
  done: boolean
  /** Letters (or the background) a wrong edit changed, outlined while the customer complains. */
  marks: MistakeMarks | null
}>()

const selection = defineModel<CharRange | null>('selection', { required: true })

const textEl = ref<HTMLElement | null>(null)
useBannerSelection(textEl, () => props.state, selection)

const groups = computed(() => groupMarkedRuns(props.state, props.marks?.ranges ?? []))

function styleFor(format: Readonly<TextFormat>) {
  return {
    fontFamily: FONTS[format.font].family,
    fontWeight: format.bold ? 700 : 400,
    fontStyle: format.italic ? 'italic' : 'normal',
    color: TEXT_COLORS[format.textColor].hex,
  }
}
</script>

<template>
  <div class="banner-wrap">
    <div
      class="banner"
      :class="{ 'marked-background': marks?.background }"
      :style="{ backgroundColor: BACKGROUND_COLORS[state.background].hex }"
    >
      <!-- Held on the wall by a peg through the hole in each corner. -->
      <span class="grommet top left" aria-hidden="true"></span>
      <span class="grommet top right" aria-hidden="true"></span>
      <span class="grommet bottom left" aria-hidden="true"></span>
      <span class="grommet bottom right" aria-hidden="true"></span>
      <!-- Each piece of text is a span with data-start (used to map the selection to letters).
           Marked pieces (a mistake) are wrapped together so they share one outline. -->
      <p ref="textEl" class="banner-text" @dragstart.prevent>
        <span
          v-for="group in groups"
          :key="`${group.runs[0]!.start}-${group.marked}`"
          :class="{ 'marked-letters': group.marked }"
        >
          <span
            v-for="run in group.runs"
            :key="`${run.start}-${run.end}`"
            :data-start="run.start"
            :class="{ 'format-underline': run.format.underline }"
            :style="styleFor(run.format)"
            >{{ run.text }}</span
          >
        </span>
      </p
      >
      <Transition name="stamp">
        <div v-if="done" class="stamp">{{ t('bannerDone') }}</div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.banner-wrap {
  /* Fills the space it's given (see .banner-space in GameScreen). */
  @apply relative flex w-full grow flex-col;
  container-type: inline-size;
}

.banner {
  @apply relative flex grow items-center justify-center rounded-lg border-4 border-shop-text;
  min-height: 15rem;
  padding: 2rem 3rem;
  /* Flat inner shading like the toolbar's; see-through black, so it darkens any background color. */
  box-shadow: inset 0 -5px 0 rgba(0, 0, 0, 0.12);
  transition: background-color 250ms;
}

.grommet {
  @apply absolute h-6 w-6 rounded-full border-4 border-shop-text bg-shop-highlight;
  box-shadow: inset 0 -3px 0 var(--color-shop-highlight-shade);
}
.grommet.top {
  top: 0.75rem;
}
.grommet.bottom {
  bottom: 0.75rem;
}
.grommet.left {
  left: 0.75rem;
}
.grommet.right {
  right: 0.75rem;
}

.banner-text {
  @apply text-center;
  /* Grows with the banner's width, but not so much that wrapped text won't fit on a short screen. */
  font-size: clamp(2.25rem, min(7.7cqw, 9.5vh), 8rem);
  /* Extra room below each line for the underline when the banner text wraps. */
  line-height: 1.4;
  user-select: text;
  cursor: text;
  overflow-wrap: anywhere;
}

.banner-text ::selection {
  background: rgba(59, 130, 246, 0.35);
}

/* Mistake marks: a pulsing red dashed outline around exactly what the wrong edit changed. */
.marked-letters {
  border-radius: 0.15em;
  outline: 0.06em dashed #dc2626;
  outline-offset: 0.06em;
  box-decoration-break: clone;
  animation: mark-pulse 0.5s ease-in-out 4 alternate;
}

.banner.marked-background {
  outline: 6px dashed #dc2626;
  outline-offset: 6px;
  animation: mark-pulse 0.5s ease-in-out 4 alternate;
}

@keyframes mark-pulse {
  from {
    outline-color: #dc2626;
  }
  to {
    outline-color: transparent;
  }
}

/* Kept clear of the bottom-right hole. */
.stamp {
  @apply absolute border-green-600 font-black text-green-600;
  /* Looks the same distance from the bottom edge as from the right one (the tilt makes it hang 0.29em lower).
     On short screens it's closer to the bottom, so it doesn't cover the text, and further from the right, to clear the hole. */
  right: clamp(2.25rem, 3rem - (100vh - 600px) * 0.06, 3rem);
  bottom: clamp(1.25rem, 1.25rem + (100vh - 600px) * 0.21, 2.25rem + 0.29em);
  /* Grows with the banner, like its text. The rest is in em, so it scales along. */
  font-size: clamp(1.875rem, min(5.5cqw, 6vh), 5rem);
  line-height: 1.2;
  padding: 0.12em 0.4em;
  border-width: 0.13em;
  border-radius: 0.27em;
  background: rgba(255, 255, 255, 0.85);
  transform: rotate(-12deg);
}

.stamp-enter-active {
  transition: all 300ms cubic-bezier(0.2, 1.8, 0.5, 1);
}
.stamp-enter-from {
  transform: rotate(-12deg) scale(3);
  opacity: 0;
}
</style>
