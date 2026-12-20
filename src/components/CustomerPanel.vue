<script lang="ts">
export interface CustomerSize {
  /** From the bottom of the panel to the top of the speech bubble. */
  height: number
  /**
   * Space to leave for the customer and speech bubble, from the bottom of the panel.
   * The same for every customer, so the shelf above them doesn't move.
   */
  editingHeight: number
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Person } from '@/game/Customer'
import type { Phase, Speech, SpeechOpener } from '@/game/ShopGame'
import { t } from '@/i18n'
import CustomerAvatar from './CustomerAvatar.vue'
import SpeechBubble from './SpeechBubble.vue'

const props = defineProps<{
  /** The customer, or the shop owner. */
  person: Person | null
  speech: Speech | null
  phase: Phase
  /** On the opening screen: a wider speech bubble, for the shop owner's instructions. */
  isOpening: boolean
}>()

const emit = defineEmits<{
  /** The shop owner's Start or Play again. */
  openShop: []
  /** The reply to a customer's greeting. */
  start: []
  nextCustomer: []
  /** Layout sizes (ignoring transforms), so the shop sign can fit above the customer. */
  resize: [size: CustomerSize]
}>()

/** The short line before the instructions, while it's showing. */
const opener = ref<SpeechOpener | null>(null)

const mood = computed(() => opener.value?.mood ?? props.speech?.mood ?? 'neutral')
const avatarAnimation = computed(() => {
  if (props.phase === 'thanking') return 'happy'
  const openerMood = opener.value?.mood
  return openerMood === 'urgent' || openerMood === 'thinking' ? openerMood : null
})

/** The button in the speech bubble: the one that goes with what they're saying, or "next customer" when the banner is done. */
const button = computed(() => (props.phase === 'thanking' ? `${t('nextCustomer')} →` : (props.speech?.button ?? null)))
function onButtonPress() {
  if (props.phase === 'intro' || props.phase === 'gameOver') emit('openShop')
  else if (props.phase === 'greeting') emit('start')
  else if (props.phase === 'thanking') emit('nextCustomer')
}

const BUBBLE_GAP = 28 // px between the bubble and the avatar (gap-7)
const COUNTER_OVERLAP = 36 // px of the avatar that's behind the counter

/** The bubble, avatar and counter space together. */
const stackEl = ref<HTMLElement | null>(null)
const avatar = ref<{ $el: HTMLElement } | null>(null)
const counterSpaceEl = ref<HTMLElement | null>(null)
const stackResizeObserver = new ResizeObserver(() => {
  if (!stackEl.value || !counterSpaceEl.value || !avatar.value) return
  const avatarHeight = avatar.value.$el.offsetHeight
  const counterHeight = counterSpaceEl.value.offsetHeight
  const messageFont = parseFloat(getComputedStyle(stackEl.value).getPropertyValue('--message-size')) * 16
  const roomyBubbleHeight = 72 + 2.5 * messageFont // fits two lines, with a bit to spare
  emit('resize', {
    height: stackEl.value.offsetHeight,
    editingHeight: counterHeight + avatarHeight - COUNTER_OVERLAP + BUBBLE_GAP + roomyBubbleHeight,
  })
})
watch(stackEl, (el) => {
  stackResizeObserver.disconnect()
  if (el) stackResizeObserver.observe(el)
})
onBeforeUnmount(() => stackResizeObserver.disconnect())
</script>

<template>
  <!-- The customer stands at the bottom of the column, behind the shop counter. -->
  <section class="customer-panel flex min-h-0 flex-col items-center justify-end">
    <!-- appear: the shop owner also slides in from off screen when the page loads. -->
    <Transition name="customer" mode="out-in" appear>
      <div v-if="person && phase !== 'leaving'" :key="person.id" ref="stackEl" class="stack flex flex-col items-center gap-7" :class="{ opening: isOpening }">
        <SpeechBubble
          class="bubble-width w-full"
          :speech="speech"
          :button="button"
          @opener="opener = $event"
          @press="onButtonPress"
        />
        <div class="flex w-full flex-col items-center">
          <CustomerAvatar ref="avatar" :look="person.look" :mood="mood" :animation="avatarAnimation" />
        </div>

        <!-- The space taken up by the shop counter (see ShopCounter), which covers the bottom of the avatar. -->
        <div ref="counterSpaceEl" class="counter-space"></div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
@reference "../assets/main.css";

/* The speech bubble's text size. */
.customer-panel {
  --message-size: 1.25rem;
}

.stack {
  width: 100%;
}
.bubble-width {
  max-width: 24rem;
}
/* In the middle of the screen there's room to be wider than the column. */
.stack.opening {
  width: min(34rem, 80vw);
}
.stack.opening .bubble-width {
  max-width: none;
}

/* --counter-height comes from GameScreen. */
.counter-space {
  width: 100%;
  max-width: 22rem;
  height: var(--counter-height);
  /* Overlap the bottom of the avatar, so the customer stands behind the counter
     (-2.25rem past the avatar, after the 1.75rem gap above this). */
  margin-top: -4rem;
}

.customer-enter-active {
  transition:
    transform 500ms cubic-bezier(0.2, 1.4, 0.5, 1),
    opacity 300ms;
}
.customer-leave-active {
  transition:
    transform 450ms ease-in,
    opacity 450ms ease-in;
}
.customer-enter-from {
  transform: translateX(-120%);
  opacity: 0;
}
.customer-leave-to {
  transform: translateX(-120%) rotate(-8deg);
  opacity: 0;
}

/* Big screens: a bigger speech bubble, to fill the taller wall (see the matching rules in GameScreen and CustomerAvatar). */
@media (min-width: 1500px) and (min-height: 900px) {
  .bubble-width {
    max-width: 28rem;
  }
  .stack.opening {
    width: 42rem;
  }
  .customer-panel {
    --message-size: 1.5rem;
  }
}
</style>
