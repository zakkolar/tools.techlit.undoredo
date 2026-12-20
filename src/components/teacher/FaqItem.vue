<script setup lang="ts">
defineProps<{ question: string }>()
</script>

<template>
  <details class="py-6">
    <summary class="cursor-pointer text-xl font-bold sm:text-2xl">{{ question }}</summary>
    <div class="answer mt-4 space-y-4 text-lg">
      <slot></slot>
    </div>
  </details>
</template>

<style scoped>
@reference "../../assets/main.css";

.answer :deep(a) {
  @apply font-bold underline;
}
.answer :deep(a:hover) {
  @apply no-underline;
}
.answer :deep(code) {
  @apply rounded bg-control-surface px-1.5 py-0.5 font-mono text-base text-control-text;
}
</style>
