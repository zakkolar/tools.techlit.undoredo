<script setup lang="ts">
import { computed } from 'vue'
import { SHELF_HEIGHT } from '@/layout/wallLayout'

/**
 * Decoration: a shelf of banner-making supplies on the wall. layOutWall decides where it goes.
 */
const props = defineProps<{
  /** In px. */
  width: number
  /** Px per drawing unit. */
  scale: number
}>()

const BOARD_TOP = 81
const END_SPACE = 8 // units between the ends of the board and the first and last item

/** Each item's width in units, from left to right. */
const ITEM_WIDTHS = { cans: 46, brushes: 34, spools: 56, rolls: 44, bigCan: 46 }

/** Each spool's left edge and bottom, within the group. */
const SPOOLS = [
  { x: 1, y: 0, color: '#e9a6c9' },
  { x: 29, y: 0, color: '#8bd66b' },
  { x: 15, y: -28, color: '#fedc58' },
]

const boardWidth = computed(() => props.width / props.scale)
/** Each item's left edge, spread evenly along the board. */
const itemLeft = computed(() => {
  const widths = Object.values(ITEM_WIDTHS)
  const free = boardWidth.value - 2 * END_SPACE - widths.reduce((sum, w) => sum + w, 0)
  const gap = free / (widths.length - 1)
  let x = END_SPACE
  const left: Record<string, number> = {}
  for (const [name, w] of Object.entries(ITEM_WIDTHS)) {
    left[name] = x
    x += w + gap
  }
  return left as Record<keyof typeof ITEM_WIDTHS, number>
})
/** Moves an item to its place, standing on the board. In the drawings, y = 0 is the board and up is negative. */
const place = (name: keyof typeof ITEM_WIDTHS) => `translate(${itemLeft.value[name]} ${BOARD_TOP})`
</script>

<template>
  <svg class="wall-shelf" :width="width" :height="SHELF_HEIGHT * scale" :viewBox="`0 0 ${boardWidth} ${SHELF_HEIGHT}`" aria-hidden="true">
    <!-- Brackets and board -->
    <path v-for="x in [26, boardWidth - 38]" :key="x" :d="`M${x} ${BOARD_TOP + 10}h12v5q0 10 -6 10t-6 -10z`" fill="#b96fa6" />
    <rect x="2" :y="BOARD_TOP" :width="boardWidth - 4" height="11" rx="3" fill="#d69ac7" />
    <!-- Flat shading along the board's lower edge, then the outline again on top of it -->
    <rect x="3" :y="BOARD_TOP + 6.5" :width="boardWidth - 6" height="4" rx="1.5" class="board-shade" />
    <rect x="2" :y="BOARD_TOP" :width="boardWidth - 4" height="11" rx="3" fill="none" />

    <!-- Two small paint cans, stacked -->
    <g :transform="place('cans')">
      <rect x="2" y="-32" width="42" height="32" rx="3" fill="#f4f7fa" />
      <path d="M2 -29q0 -3 3 -3h36q3 0 3 3v9q-4 5 -8 0t-8 2q-4 6 -8 0t-9 -2q-5 5 -9 0z" fill="#85c5e5" />
      <rect x="7" y="-60" width="32" height="28" rx="3" fill="#f4f7fa" />
      <path d="M7 -57q0 -3 3 -3h26q3 0 3 3v8q-4 5 -8 0t-8 2q-4 5 -8 0t-8 -1z" fill="#d67070" />
    </g>

    <!-- A jar of paintbrushes -->
    <g :transform="place('brushes')">
      <path d="M10 -28L5 -58M17 -28V-64M24 -28L30 -56" class="brush-handle" />
      <path d="M2 -57q-1 -11 1 -15q5 4 6 13z" fill="#fedc58" />
      <path d="M13 -63q0 -11 4 -16q4 5 4 16z" fill="#85c5e5" />
      <path d="M26 -57q3 -10 8 -13q2 6 0 15z" fill="#8bd66b" />
      <rect x="3" y="-34" width="28" height="34" rx="5" fill="#d6edf8" />
    </g>

    <!-- Spools of ribbon: two with one on top -->
    <g :transform="place('spools')">
      <g v-for="spool in SPOOLS" :key="spool.color" :transform="`translate(${spool.x} ${spool.y})`">
        <rect x="3.5" y="-24" width="19" height="20" :fill="spool.color" />
        <path d="M4 -11L22 -17" class="ribbon-line" />
        <rect x="0" y="-28" width="26" height="6" rx="2.5" fill="#f4f7fa" />
        <rect x="0" y="-6" width="26" height="6" rx="2.5" fill="#f4f7fa" />
      </g>
    </g>

    <!-- A bin of rolled-up banners -->
    <g :transform="place('rolls')">
      <rect x="5" y="-66" width="12" height="50" rx="4" fill="#ffffff" transform="rotate(-7 11 -20)" />
      <rect x="27" y="-62" width="12" height="46" rx="4" fill="#e9a6c9" transform="rotate(8 33 -20)" />
      <rect x="16" y="-74" width="12" height="56" rx="4" fill="#fedc58" />
      <path d="M2 -32h40l-4 29q0 3 -3 3h-26q-3 0 -3 -3z" fill="#85c5e5" />
    </g>

    <!-- A big paint can -->
    <g :transform="place('bigCan')">
      <rect x="2" y="-44" width="42" height="44" rx="3" fill="#f4f7fa" />
      <path d="M2 -41q0 -3 3 -3h36q3 0 3 3v12q-4 6 -8 0t-8 5q-4 7 -8 0t-9 -6q-5 6 -9 0z" fill="#fedc58" />
    </g>
  </svg>
</template>

<style scoped>
.wall-shelf {
  display: block;
  stroke: var(--color-shop-border);
  stroke-width: 3;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.board-shade {
  fill: var(--color-shop-counter-shade);
  stroke: none;
}
.ribbon-line {
  fill: none;
  stroke-width: 2;
}
.brush-handle {
  fill: none;
  stroke-width: 4;
}
</style>
