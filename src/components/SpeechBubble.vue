<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue'
import { BACKGROUND_COLORS, FONTS, TEXT_COLORS } from '@/data/palette'
import type { Speech, SpeechOpener } from '@/game/ShopGame'
import { parseSpeech } from '@/game/speechMarkup'
import { vFocus } from '@/directives/vFocus'
import HistoryArrowIcon from './HistoryArrowIcon.vue'
import { t } from '@/i18n'

const props = defineProps<{
  speech: Speech | null
  /** Label for a button under the text, if there is one. */
  button: string | null
}>()

const emit = defineEmits<{
  /** The opener being shown, or null once the instructions are up. */
  opener: [value: SpeechOpener | null]
  /** The button was clicked. */
  press: []
}>()

/** Which opener is showing ("Uh-oh!", or "Perfect!" then "Hmmmm..."). Past the last one, the instructions show. */
const openerIndex = ref(0)
const opener = computed(() => props.speech?.openers[openerIndex.value] ?? null)
let timer: ReturnType<typeof setTimeout> | undefined

function showOpener(index: number) {
  clearTimeout(timer)
  openerIndex.value = index
  if (opener.value) timer = setTimeout(() => showOpener(index + 1), opener.value.ms)
}

watch(() => props.speech?.id, () => showOpener(0), { immediate: true })
watch(opener, (value) => emit('opener', value), { immediate: true })
onBeforeUnmount(() => clearTimeout(timer))

const letters = computed(() => [...(opener.value?.text ?? '')])

const pieces = computed(() => parseSpeech(props.speech?.text ?? ''))

/**
 * The bubble is as tall as its text (at least two lines). CSS can't animate an automatic height, so this sets
 * the height in px whenever the text's height changes.
 */
const contentEl = ref<HTMLElement | null>(null)
const bubbleHeight = ref<number | null>(null)
const BUBBLE_EDGES = 40 // px: the padding and border, top and bottom together
const contentResizeObserver = new ResizeObserver(() => {
  if (contentEl.value?.offsetHeight) bubbleHeight.value = contentEl.value.offsetHeight + BUBBLE_EDGES
})
onMounted(() => {
  if (contentEl.value) contentResizeObserver.observe(contentEl.value)
})
onBeforeUnmount(() => contentResizeObserver.disconnect())

/** How [[marked]] words look: exactly like the change being asked for. */
const changeStyle = computed<CSSProperties>(() => {
  const h = props.speech?.highlight
  if (!h) return { fontWeight: 800 }
  switch (h.kind) {
    case 'bold':
      return { fontWeight: 900 }
    case 'italic':
      return { fontStyle: 'italic' }
    case 'underline':
      return {} // uses the .format-underline class, same as the banner
    case 'font':
      return { fontFamily: FONTS[h.value].family, fontWeight: 400, fontSize: '1.15em' }
    case 'textColor': {
      const color = TEXT_COLORS[h.value]
      // Normal weight, so it doesn't look like a bold request too.
      return {
        color: color.hex,
        // Light colors (white, yellow...) get a dark outline so they show up on the white bubble.
        ...(color.isLight ? { WebkitTextStroke: '0.6px var(--color-shop-border)', paintOrder: 'stroke fill' } : {}),
      }
    }
    case 'background': {
      // Backgrounds are all pale, so the chip always gets dark text.
      return {
        backgroundColor: BACKGROUND_COLORS[h.value].hex,
        color: '#1f2937',
        padding: '0 0.35em',
        borderRadius: '0.35em',
        boxShadow: 'inset 0 0 0 2px rgba(0, 0, 0, 0.25)',
      }
    }
  }
})
</script>

<template>
  <div
    class="bubble"
    :class="{ urgent: opener?.mood === 'urgent' }"
    :style="bubbleHeight === null ? {} : { height: `${bubbleHeight}px` }"
    aria-live="polite"
  >
    <div ref="contentEl" class="content">
      <Transition name="swap" mode="out-in">
        <p v-if="opener" :key="`opener-${speech?.id}-${openerIndex}`" class="opener" :class="opener.mood" :aria-label="opener.text">
          <span
            v-for="(ch, i) in letters"
            :key="i"
            class="letter"
            :style="{ '--letter-index': i }"
            aria-hidden="true"
            >{{ ch === ' ' ? '\u00a0' : ch }}</span
          >
        </p>
        <div v-else :key="`text-${speech?.id}`" class="flex flex-col items-center gap-3">
          <p class="message">
            <template v-for="(piece, i) in pieces" :key="i">
              <span v-if="piece.style === 'target'" class="target-word">{{ piece.text }}</span>
              <span
                v-else-if="piece.style === 'change'"
                class="change-word"
                :class="{ 'format-underline': speech?.highlight?.kind === 'underline' }"
                :style="changeStyle"
                >{{ piece.text }}</span>
              <!-- A look-alike of the toolbar's Undo/Redo button (not clickable). -->
              <span v-else-if="piece.style === 'button'" class="button-chip"
                ><HistoryArrowIcon v-if="piece.button === 'undo'" direction="undo" class="chip-icon" />{{ t(piece.button)
                }}<HistoryArrowIcon v-if="piece.button === 'redo'" direction="redo" class="chip-icon"
              /></span>
              <template v-else>{{ piece.text }}</template>
            </template>
          </p>
          <button v-if="button" v-focus type="button" class="primary-button wiggle" @click="emit('press')">
            {{ button }}
          </button>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.bubble {
  @apply relative rounded-3xl border-4 border-shop-text bg-white px-3 py-4;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 150ms,
    height 260ms cubic-bezier(0.3, 0.9, 0.4, 1);
}

/*
 * The tail pointing down at the customer, made of two triangles:
 * ::before is the dark outline, ::after a smaller white one on top that also
 * covers the bubble's bottom border where the tail joins, so there's no gap.
 * (top: 100% = the bubble's inner bottom edge, just above its 4px border.)
 */
.bubble::before,
.bubble::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.bubble::before {
  width: 36px;
  height: 26px;
  background: var(--color-shop-text);
}
.bubble::after {
  /* Same angle as the outline, 4px in from its slanted sides. It starts 2px up
     inside the bubble so no hairline shows between them while the bubble shakes. */
  top: calc(100% - 2px);
  width: 26px;
  height: 21px;
  background: white;
  clip-path: polygon(0 0, 100% 0, 100% 2px, 50% 100%, 0 2px);
}

/* Shakes during the exclamation; keeps its usual colors. */
.bubble.urgent {
  animation: bubble-shake 0.35s ease-in-out infinite;
}

/* At least two lines tall, so the bubble doesn't shrink for one-line messages. */
.content {
  --message-line-height: 1.625;
  @apply flex items-center justify-center;
  min-height: calc(2 * var(--message-line-height) * var(--message-size));
}

.message {
  @apply text-center font-medium;
  line-height: var(--message-line-height);
  font-size: var(--message-size); /* set in CustomerPanel */
}

.target-word {
  /* Neutral on purpose: it mustn't look like any formatting option (bold, a color...). */
  @apply mx-0.5 rounded-md border-2 border-slate-300 bg-slate-100 px-1.5 text-slate-800;
  /* Inline (not inline-block) so punctuation after it can't wrap onto its own line. */
  box-decoration-break: clone;
}

.button-chip {
  /* Looks like the toolbar's Undo/Redo button, shrunk to fit the sentence. */
  @apply mx-0.5 rounded-lg border-2 border-shop-accent-shade bg-white px-1.5 py-0.5 font-extrabold whitespace-nowrap text-control-text;
  /* Inline (not inline-block) so punctuation after it can't wrap onto its own line. */
  box-decoration-break: clone;
}
.chip-icon {
  @apply mx-0.5 inline size-[1.1em];
  vertical-align: -0.2em;
}

.change-word {
  box-decoration-break: clone;
}

.opener {
  @apply text-center text-3xl font-black text-shop-text;
  white-space: nowrap;
}

.letter {
  display: inline-block;
  animation: letter-pop 0.3s cubic-bezier(0.3, 1.8, 0.5, 1) both;
  animation-delay: calc(var(--letter-index) * 45ms);
}
/* A mistake: the letters wiggle frantically. */
.urgent .letter {
  animation:
    letter-pop 0.3s cubic-bezier(0.3, 1.8, 0.5, 1) both,
    letter-wiggle 0.5s ease-in-out infinite alternate;
  animation-delay: calc(var(--letter-index) * 45ms), calc(var(--letter-index) * 45ms + 250ms);
}
/* Thinking: the letters trail in slowly and drift in a lazy wave. */
.thinking .letter {
  animation:
    letter-fade 0.35s ease-out both,
    letter-drift 0.9s ease-in-out infinite alternate;
  animation-delay: calc(var(--letter-index) * 70ms);
}

@keyframes letter-fade {
  from {
    opacity: 0;
  }
}

@keyframes letter-drift {
  from {
    transform: translateY(2px);
  }
  to {
    transform: translateY(-3px);
  }
}

@keyframes letter-pop {
  from {
    transform: scale(0) translateY(20px);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes letter-wiggle {
  from {
    transform: translateY(-3px) rotate(-8deg);
  }
  to {
    transform: translateY(3px) rotate(8deg);
  }
}

@keyframes bubble-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px) rotate(-1deg);
  }
  75% {
    transform: translateX(3px) rotate(1deg);
  }
}

.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 180ms,
    transform 180ms;
}
.swap-enter-from,
.swap-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

</style>
