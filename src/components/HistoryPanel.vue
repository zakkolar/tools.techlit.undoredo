<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { HistoryEntry } from '@/game/banner/BannerEditor'
import type { LastAction } from '@/game/ShopGame'
import { t } from '@/i18n'
import HistoryStep from './HistoryStep.vue'

const props = defineProps<{
  entries: HistoryEntry[]
  currentIndex: number
  lastAction: LastAction
  /** Changes for each new banner, so the list re-mounts without animations. */
  listKey: number | string
  /** Between customers: the steps fade out until the next banner arrives. */
  cleared: boolean
}>()

/** Newest step on top, "original banner" at the bottom. */
const rows = computed(() =>
  props.entries.map((entry, index) => ({ entry, index, undone: index > props.currentIndex })).reverse(),
)
const currentId = computed(() => props.entries[props.currentIndex]?.id)

const scroller = ref<HTMLElement | null>(null)
const itemEls = new Map<number, HTMLElement>()
function setItemRef(id: number, el: unknown) {
  if (el instanceof HTMLElement) itemEls.set(id, el)
  else itemEls.delete(id)
}

// ---- the sliding "current step" frame ----

const frame = ref<{ top: number; height: number } | null>(null)
/** After an action, keep the current step in view while things settle, then let the student scroll freely. */
let scrollPending = false
let scrollTimer: ReturnType<typeof setTimeout> | undefined

function measure() {
  const id = currentId.value
  const el = id !== undefined ? itemEls.get(id) : undefined
  if (!el) {
    // Nothing to frame.
    if (props.entries.length === 0) frame.value = null
    return
  }
  frame.value = { top: el.offsetTop, height: el.offsetHeight }
  if (scrollPending) keepInView(el.offsetTop, el.offsetHeight)
}

function keepInView(top: number, height: number) {
  const box = scroller.value
  if (!box) return
  const margin = 12
  if (top - margin < box.scrollTop) {
    box.scrollTo({ top: top - margin, behavior: 'smooth' })
  } else if (top + height + margin > box.scrollTop + box.clientHeight) {
    box.scrollTo({ top: top + height + margin - box.clientHeight, behavior: 'smooth' })
  }
}

watch(
  () => props.lastAction.seq,
  () => {
    scrollPending = true
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => (scrollPending = false), 900)
  },
)

watch(
  () => [props.currentIndex, props.entries.length, props.listKey],
  () => nextTick(measure),
  { flush: 'post' },
)

let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  measure()
  resizeObserver = new ResizeObserver(() => measure())
  if (scroller.value) resizeObserver.observe(scroller.value)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  clearTimeout(scrollTimer)
})

const afterDrop = computed(() => props.lastAction.type === 'edit' && props.lastAction.droppedIds.length > 0)
</script>

<template>
  <aside class="panel">
    <h2 class="title">{{ t('historyTitle') }}</h2>
    <div ref="scroller" class="scroller">
      <div class="content" :class="{ cleared }">
        <div
          v-if="frame"
          class="frame"
          :style="{ transform: `translateY(${frame.top}px)`, height: `${frame.height}px` }"
          aria-hidden="true"
        >
          <span class="frame-tag">{{ t('historyCurrent') }}</span>
        </div>
        <TransitionGroup
          :key="listKey"
          tag="ol"
          name="step"
          :class="{ 'after-drop': afterDrop }"
          @after-enter="measure"
          @after-leave="measure"
        >
          <li
            v-for="row in rows"
            :key="row.entry.id"
            :ref="(el) => setItemRef(row.entry.id, el)"
            class="item"
            :aria-current="row.entry.id === currentId ? 'step' : undefined"
          >
            <HistoryStep :entry="row.entry" :undone="row.undone" />
          </li>
        </TransitionGroup>
      </div>
    </div>
  </aside>
</template>

<style scoped>
@reference "../assets/main.css";

.panel {
  @apply flex min-h-0 flex-col border-l-2 border-control-border bg-control-surface text-control-text;
}

.title {
  @apply border-b-2 border-control-border bg-shop-accent-light px-4 py-2 text-center text-base font-extrabold;
}

.scroller {
  @apply min-h-0 flex-1 overflow-y-auto;
  overscroll-behavior: contain;
}

.content {
  @apply relative px-3 pt-3 pb-1;
  transition:
    opacity 250ms,
    visibility 0s;
}
.content.cleared {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 250ms,
    visibility 0s linear 250ms;
}

.item {
  @apply relative mb-2;
}

.frame {
  /* Exactly covers the step: same edges (.content's px-3) and corner radius as .step, so its border hides the step's. */
  @apply pointer-events-none absolute top-0 right-3 left-3 z-10 rounded-lg border-4 border-shop-accent-shade;
  transition:
    transform 380ms cubic-bezier(0.3, 1.3, 0.5, 1),
    height 200ms;
}

.frame-tag {
  @apply absolute -top-3 right-2 rounded-full bg-control-text px-2 py-0.5 text-[0.65rem] font-black tracking-wider text-white uppercase;
}

/* A new step slides in from the top. */
.step-enter-active {
  transition:
    transform 400ms cubic-bezier(0.2, 1.2, 0.5, 1),
    opacity 300ms;
}
.step-enter-from {
  transform: translateY(-60px);
  opacity: 0;
}
/* If undone steps were thrown away, let them crumple first. */
.after-drop .step-enter-active {
  transition-delay: 450ms;
}

/* Thrown-away (undone, then replaced) steps crumple up and disappear. */
.step-leave-active {
  animation: crumple 500ms ease-in forwards;
  overflow: hidden;
}
.step-leave-active:nth-child(2) {
  animation-delay: 60ms;
}
.step-leave-active:nth-child(3) {
  animation-delay: 120ms;
}

.step-move {
  transition: transform 350ms ease;
}

@keyframes crumple {
  0% {
    max-height: 6rem;
    transform: none;
    opacity: 1;
  }
  40% {
    transform: scale(0.85, 0.7) rotate(-6deg);
    opacity: 0.8;
  }
  100% {
    max-height: 0;
    margin-bottom: 0;
    transform: scale(0.2) rotate(25deg) translateX(40px);
    opacity: 0;
  }
}
</style>
