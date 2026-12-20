<script setup lang="ts">
import { computed } from 'vue'
import { BACKGROUND_COLORS, FONTS, TEXT_COLORS } from '@/data/palette'
import type { HistoryEntry } from '@/game/banner/BannerEditor'
import type { Edit } from '@/game/banner/Edit'
import { currentLocale, t } from '@/i18n'
import type { UiStrings } from '@/i18n/types'

const props = defineProps<{ entry: HistoryEntry; undone: boolean }>()

const edit = computed(() => props.entry.edit)

/** Which caption (from the locale's `ui.captions`) goes under the step. */
function captionKey(edit: Edit | null): keyof UiStrings['captions'] {
  if (!edit) return 'original'
  switch (edit.kind) {
    case 'bold':
    case 'italic':
    case 'underline':
      return `${edit.kind}${edit.value ? 'On' : 'Off'}`
    default:
      return edit.kind
  }
}
const caption = computed(() => currentLocale.value.ui.captions[captionKey(edit.value)])
</script>

<template>
  <div class="step" :class="{ undone }">
    <div class="icon" aria-hidden="true">
      <template v-if="!edit">
        <span class="mini-banner">Abc</span>
      </template>
      <span v-else-if="edit.kind === 'bold'" class="text-3xl font-black" :class="{ 'line-through': !edit.value }">B</span>
      <span v-else-if="edit.kind === 'italic'" class="font-serif text-3xl font-bold italic" :class="{ 'line-through': !edit.value }"
        >I</span
      >
      <span v-else-if="edit.kind === 'underline'" class="text-3xl font-bold" :class="edit.value ? 'underline' : 'line-through'">U</span>
      <span v-else-if="edit.kind === 'font'" class="text-xl whitespace-nowrap" :style="{ fontFamily: FONTS[edit.value].family }">{{
        t('fontSample')
      }}</span>
      <span v-else-if="edit.kind === 'textColor'" class="color-letter" :style="{ color: TEXT_COLORS[edit.value].hex }">A</span>
      <span v-else-if="edit.kind === 'background'" class="swatch" :style="{ backgroundColor: BACKGROUND_COLORS[edit.value].hex }"></span>
    </div>
    <p class="caption">{{ caption }}</p>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.step {
  @apply flex flex-col items-center gap-0.5 rounded-lg border-2 border-control-border bg-white px-3 py-2;
  transition:
    opacity 300ms,
    filter 300ms,
    background-color 300ms;
}

.step.undone {
  @apply border-dashed bg-shop-surface;
  opacity: 0.45;
  filter: grayscale(1);
}

.icon {
  @apply flex h-10 items-center justify-center text-control-text;
}

.caption {
  @apply text-xs font-semibold tracking-wide text-control-muted;
}

.mini-banner {
  @apply rounded border-2 border-control-text bg-white px-2 text-sm font-bold;
}

.color-letter {
  @apply text-4xl font-black;
  /* An outline keeps light colors (white, yellow) visible. */
  -webkit-text-stroke: 1.5px #334155;
}

.swatch {
  @apply h-8 w-14 rounded-md border-2 border-control-text/40;
}
</style>
