<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{
  label: string
  /** Digits and colons, e.g. "001" or "3:00". */
  value: string
  /** Smaller digits with a bigger label, for a small display. */
  compact?: boolean
}>()

/** The seven bars of a digital-clock digit, drawn in a 12 x 20 box. */
const SEGMENTS = {
  top: 'M2.6 1H9.4L8 3.4H4Z',
  topLeft: 'M1 2.4L3.4 4.6V8.4L2.2 9.5L1 8.6Z',
  topRight: 'M11 2.4L8.6 4.6V8.4L9.8 9.5L11 8.6Z',
  middle: 'M3.2 10L4.4 8.8H7.6L8.8 10L7.6 11.2H4.4Z',
  bottomLeft: 'M1 17.6L3.4 15.4V11.6L2.2 10.5L1 11.4Z',
  bottomRight: 'M11 17.6L8.6 15.4V11.6L9.8 10.5L11 11.4Z',
  bottom: 'M2.6 19H9.4L8 16.6H4Z',
}
type Segment = keyof typeof SEGMENTS
const ALL: Segment[] = ['top', 'topLeft', 'topRight', 'middle', 'bottomLeft', 'bottomRight', 'bottom']
/** The bars that are OFF for each digit, 0 to 9. */
const UNLIT: Segment[][] = [
  ['middle'],
  ['top', 'topLeft', 'middle', 'bottomLeft', 'bottom'],
  ['topLeft', 'bottomRight'],
  ['topLeft', 'bottomLeft'],
  ['top', 'bottomLeft', 'bottom'],
  ['topRight', 'bottomLeft'],
  ['topRight'],
  ['topLeft', 'middle', 'bottomLeft', 'bottom'],
  [],
  ['bottomLeft'],
]

/** The bars of each digit, or null for a colon. */
const characters = computed(() =>
  [...props.value].map((c) =>
    c === ':' ? null : ALL.map((name) => ({ name, path: SEGMENTS[name], lit: !UNLIT[Number(c)]!.includes(name) })),
  ),
)
</script>

<template>
  <!-- A digital display on the wall: which customer this is, or the time left. -->
  <div class="digital-display" :class="{ compact }" role="img" :aria-label="`${label} ${value}`">
    <div class="display-screen">
      <span class="display-label">{{ label }}</span>
      <div class="display-digits">
        <template v-for="(segments, i) in characters" :key="i">
          <svg v-if="segments" viewBox="0 0 12 20">
            <path v-for="s in segments" :key="s.name" :d="s.path" class="segment" :class="{ lit: s.lit }" />
          </svg>
          <svg v-else viewBox="0 0 4.8 20">
            <path d="M1.4 5.4h2v2h-2zM1.4 12.6h2v2h-2z" class="segment lit" />
          </svg>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

/* As tall as its container. layOutWall works out the font size and the timer's width from these em sizes (DISPLAY_EM_HEIGHT and the ones after it). */
.digital-display {
  @apply h-full border-4 border-shop-border;
  padding: 0.35em 0.35em 0.6em;
  border-radius: 0.6em;
  background: #d67070;
  box-shadow: inset 0 -4px 0 #b95a5f;
}
.display-screen {
  @apply flex h-full flex-col items-center justify-center;
  padding: 0 0.5em;
  border-radius: 0.3em;
  background: #3a1c28;
}
.display-label {
  @apply block text-center leading-tight font-extrabold whitespace-nowrap text-white uppercase;
  font-size: max(0.62em, 11px);
  margin-bottom: 0.35em;
}
.display-digits {
  @apply flex justify-center;
  gap: 0.25em;
}
.display-digits svg {
  height: 2.9em;
  /* Digital digits lean a little. */
  transform: skewX(-5deg);
}
.compact .display-label {
  font-size: max(0.75em, 11px);
}
.compact .display-digits svg {
  height: 2em;
}
/* Unlit bars stay faintly visible, like on a real display. */
.segment {
  color: #4c2a37;
  fill: currentColor;
  /* Thickens the bars. */
  stroke: currentColor;
  stroke-width: 0.7;
  stroke-linejoin: round;
}
.segment.lit {
  color: var(--color-shop-highlight);
}
</style>
