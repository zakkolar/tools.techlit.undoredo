<script setup lang="ts">
/** The curved arrow on the Undo/Redo buttons (also shown in the customer's speech). */
defineProps<{ direction: 'undo' | 'redo' }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
    <template v-if="direction === 'undo'">
      <path d="M9 14 4 9l5-5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M4 9h10a6 6 0 0 1 0 12h-3" stroke-linecap="round" />
    </template>
    <template v-else>
      <path d="m15 14 5-5-5-5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M20 9H10a6 6 0 0 0 0 12h3" stroke-linecap="round" />
    </template>
  </svg>
</template>
