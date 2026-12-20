<script setup lang="ts">
import { computed, ref } from 'vue'
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts'
import { useShopGame } from '@/composables/useShopGame'
import { CUSTOMER_SLIDE_MS, useWallLayout } from '@/composables/useWallLayout'
import type { GameConfig } from '@/game/config'
import { clockText } from '@/game/clockText'
import type { WallLayout } from '@/layout/wallLayout'
import { t } from '@/i18n'
import BannerCanvas from './BannerCanvas.vue'
import CustomerPanel from './CustomerPanel.vue'
import DigitalDisplay from './DigitalDisplay.vue'
import FormatToolbar from './FormatToolbar.vue'
import HistoryPanel from './HistoryPanel.vue'
import ShopCounter from './ShopCounter.vue'
import ShopSign from './ShopSign.vue'
import WallShelf from './WallShelf.vue'

const props = defineProps<{ config: GameConfig }>()

const {
  game,
  phase,
  customer,
  person,
  speech,
  bannerState,
  entries,
  currentIndex,
  canUndo,
  canRedo,
  canEdit,
  customerNumber,
  timeRemaining,
  lastAction,
  mistakeMarks,
  selection,
  selectionFormat,
  hint,
  actions,
} = useShopGame(props.config)

// Dev only: lets play-test scripts poke the game from the browser console (window.__shop).
if (import.meta.env.DEV) (window as unknown as { __shop: typeof game }).__shop = game

useKeyboardShortcuts(actions)

/**
 * The opening screen: a big shop sign, and the shop owner in the middle. Shown before a round and after
 * time runs out. During a round the shop stays set up, and just the customer and banner change.
 */
const isOpening = computed(() => phase.value === 'intro' || phase.value === 'gameOver')

/** The time left, or null without a timer. Always as wide as the starting time, so the display doesn't change size. */
const startingTime = clockText(props.config.timeLimit)
const timeText = computed(() =>
  props.config.timeLimit > 0 ? clockText(timeRemaining.value, startingTime.length) : null,
)

const layoutEl = ref<HTMLElement | null>(null)
const editorEl = ref<HTMLElement | null>(null)
const customerEl = ref<{ $el: HTMLElement } | null>(null)
const historyEl = ref<{ $el: HTMLElement } | null>(null)
const signEl = ref<{ $el: HTMLElement } | null>(null)
const { wall, centerOffset, signDropped, signDropping, signDropMs, onCustomerResize } = useWallLayout(
  { layout: layoutEl, editor: editorEl, customer: customerEl, history: historyEl, sign: signEl },
  isOpening,
  props.config.timeLimit > 0 ? startingTime.replace(':', '').length : null,
)

const screenStyle = computed(() => ({
  '--toolbar-top': `${wall.value?.toolbarTop ?? 0}px`,
  '--slide-ms': `${CUSTOMER_SLIDE_MS}ms`,
}))
const customerStyle = computed(() => ({
  transform: isOpening.value ? `translateX(${centerOffset.value}px) scale(var(--greeting-scale))` : 'none',
}))
const displayStyle = computed(() => placeDisplay(wall.value?.display))
const timerStyle = computed(() => placeDisplay(wall.value?.timer))
function placeDisplay(display: WallLayout['timer'] | undefined) {
  if (!display) return {}
  return {
    left: `${display.centerX}px`,
    top: `${display.top}px`,
    height: `${display.height}px`,
    fontSize: `${display.fontSize}px`,
  }
}
</script>

<template>
  <div class="screen" :style="screenStyle">
    <!-- ==== THE SHOP: everything here is a thing in the store (plum outlines, flat shading). ==== -->
    <!-- These arrive with the toolbar when a round starts, and leave when it ends. -->
    <Transition name="wall-display">
      <div v-if="wall?.shelf && !isOpening" class="shelf-position" :style="{ left: `${wall.shelf.left}px`, top: `${wall.shelf.top}px` }">
        <WallShelf :width="wall.shelf.width" :scale="wall.shelf.scale" />
      </div>
    </Transition>
    <Transition name="wall-display">
      <div v-if="!isOpening" class="wall-display hanging-strings" :style="displayStyle">
        <!-- At least three digits, like a real counter display: 1 shows as 001. -->
        <DigitalDisplay :label="t('nowServing')" :value="String(customerNumber).padStart(3, '0')" />
      </div>
    </Transition>
    <Transition name="wall-display">
      <div v-if="timeText && !isOpening" class="wall-display hanging-strings" :style="timerStyle">
        <DigitalDisplay :label="t('timeLeft')" :value="timeText" compact />
      </div>
    </Transition>
    <ShopSign ref="signEl" :position="wall?.sign ?? null" :waiting="!signDropped" :dropping="signDropping" :drop-ms="signDropMs" />

    <main ref="layoutEl" class="layout">
      <CustomerPanel
        ref="customerEl"
        class="customer-column"
        :style="customerStyle"
        :person="person"
        :speech="speech"
        :phase="phase"
        :is-opening="isOpening"
        @open-shop="actions.openShop"
        @start="actions.start"
        @next-customer="actions.nextCustomer"
        @resize="onCustomerResize"
      />

      <!-- The wall the banner hangs on. inert: can't be clicked or tabbed to on the opening screen. -->
      <section ref="editorEl" class="banner-wall" :class="{ 'is-hidden': isOpening }" :inert="isOpening">
        <div class="toolbar-and-banner">
          <div class="toolbar-position">
            <Transition name="fade">
              <p v-if="hint" class="hint">{{ hint }}</p>
            </Transition>
            <FormatToolbar
              :format="selectionFormat"
              :background="bannerState.background"
              :can-undo="canUndo"
              :can-redo="canRedo"
              :disabled="!canEdit"
              @toggle="actions.toggle"
              @font="actions.font"
              @text-color="actions.textColor"
              @background="actions.background"
              @undo="actions.undo"
              @redo="actions.redo"
            />
          </div>
          <div class="banner-space">
            <!-- The banner drops in with each new customer. -->
            <Transition name="banner" mode="out-in">
              <BannerCanvas
                v-if="customer && !isOpening && phase !== 'leaving'"
                :key="customer.id"
                v-model:selection="selection"
                :state="bannerState"
                :done="phase === 'thanking'"
                :marks="mistakeMarks"
              />
            </Transition>
          </div>
        </div>
      </section>
    </main>

    <ShopCounter class="z-10" />

    <!-- The history is a control, not a thing in the shop: attached to the screen's edge, with thin blue-gray lines like the toolbar. -->
    <HistoryPanel
      ref="historyEl"
      class="history-position"
      :class="{ 'is-hidden': isOpening }"
      :inert="isOpening"
      :entries="entries"
      :cleared="phase === 'leaving'"
      :current-index="currentIndex"
      :last-action="lastAction"
      :list-key="customer?.id ?? 0"
    />
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.screen {
  --history-width: clamp(13rem, 18vw, 16rem);
  /* Shorter on short screens (under 800px), like the avatar. */
  --counter-height: calc(1.15rem + clamp(3rem, 8rem - (800px - 100vh) * 0.45, 8rem));
  @apply relative h-full;
  overflow: clip;
}

/* The history is in front of this, so the last column leaves space for it. */
.layout {
  @apply absolute inset-0 grid gap-6 pl-6;
  grid-template-columns: minmax(16rem, 1fr) minmax(0, 2.4fr) var(--history-width);
  grid-template-rows: minmax(0, 1fr);
}
/* Big screens: a wider column, so the customer can grow (see the matching rule in CustomerPanel). */
@media (min-width: 1500px) and (min-height: 900px) {
  .layout {
    grid-template-columns: minmax(16rem, 1.3fr) minmax(0, 2.4fr) var(--history-width);
  }
}

/* On the opening screen the column is in the middle, with the shop owner. It glides back to its place as they walk off.
   A bit bigger in the middle, if the screen is tall enough for it to clear the shop sign. */
.customer-column {
  --greeting-scale: 1.12;
  position: relative;
  z-index: 1;
  /* Grow from the floor, so they stay behind the counter when scaled. */
  transform-origin: 50% 100%;
  transition: transform var(--slide-ms) cubic-bezier(0.45, 0, 0.2, 1);
}

@media (max-height: 720px) {
  .customer-column {
    --greeting-scale: 1;
  }
}

.banner-wall {
  @apply relative min-h-0 min-w-0;
}
.banner-wall.is-hidden {
  visibility: hidden;
  /* Stays until everything on it has left. */
  transition: visibility 0s 400ms;
}

/* Fills the wall from the toolbar's row down to just above the counter. */
.toolbar-and-banner {
  @apply absolute inset-x-0 flex flex-col gap-4;
  container-type: inline-size;
  top: var(--toolbar-top);
  bottom: calc(var(--counter-height) + 2.5rem);
}
/* The banner fills this. It can grow taller than the space if the text needs it, but isn't stretched past a banner shape. */
.banner-space {
  @apply relative flex shrink-0 grow flex-col;
  max-height: max(15rem, 60cqw);
}

/* Drops in from above the screen as the shop owner leaves. */
.toolbar-position {
  /* In front of the banner, so the menus can open over it. */
  @apply relative z-30;
  transition: transform 550ms cubic-bezier(0.3, 1.2, 0.5, 1) 250ms;
}
.banner-wall.is-hidden .toolbar-position {
  transform: translateY(-50vh);
  transition: transform 400ms ease-in;
}

/* The history slides in from the edge it's attached to as the shop owner leaves. */
.history-position {
  @apply absolute inset-y-0 right-0 z-20;
  width: var(--history-width);
  transition:
    transform 400ms cubic-bezier(0.2, 0.8, 0.3, 1) 450ms,
    visibility 0s;
}
.history-position.is-hidden {
  visibility: hidden;
  transform: translateX(100%);
  transition:
    transform 400ms ease-in,
    visibility 0s 400ms;
}

/* ---- the shop ---- */

.shelf-position {
  @apply pointer-events-none absolute;
}

.wall-display {
  @apply pointer-events-none absolute -translate-x-1/2;
}
/* The same drop as the toolbar beside it. */
.wall-display-enter-active {
  transition: transform 550ms cubic-bezier(0.3, 1.2, 0.5, 1) 250ms;
}
.wall-display-leave-active {
  transition: transform 400ms ease-in;
}
.wall-display-enter-from,
.wall-display-leave-to {
  transform: translateY(-50vh);
}
.hint {
  /* Over the top of the banner. Clicks go through it, so it never blocks selecting the text. */
  @apply pointer-events-none absolute top-full left-1/2 z-10 mt-2 -translate-x-1/2 rounded-full border-[3px] border-shop-border bg-shop-highlight px-4 py-0.5 font-bold whitespace-nowrap;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.banner-enter-active {
  transition:
    transform 450ms cubic-bezier(0.2, 1.3, 0.5, 1),
    opacity 300ms;
  transition-delay: 100ms;
}
.banner-leave-active {
  transition:
    transform 400ms ease-in,
    opacity 400ms;
}
.banner-enter-from {
  transform: translateY(-80px) rotate(-2deg);
  opacity: 0;
}
.banner-leave-to {
  transform: translateX(-60%) rotate(-4deg);
  opacity: 0;
}
</style>
