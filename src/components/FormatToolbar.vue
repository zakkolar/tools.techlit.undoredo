<script setup lang="ts">
import { computed } from 'vue'
import {
  BACKGROUND_COLOR_IDS,
  BACKGROUND_COLORS,
  FONT_IDS,
  FONTS,
  TEXT_COLOR_IDS,
  TEXT_COLORS,
  type BackgroundColorId,
  type FontId,
  type TextColorId,
} from '@/data/palette'
import HistoryArrowIcon from './HistoryArrowIcon.vue'
import ToolbarMenu from './ToolbarMenu.vue'
import type { ToggleKind } from '@/game/banner/Edit'
import { currentLocale, t } from '@/i18n'

defineProps<{
  format: { hasSelection: boolean; bold: boolean; italic: boolean; underline: boolean; font: FontId | null; textColor: TextColorId | null }
  background: BackgroundColorId
  canUndo: boolean
  canRedo: boolean
  disabled: boolean
}>()

const emit = defineEmits<{
  toggle: [kind: ToggleKind]
  font: [value: FontId]
  textColor: [value: TextColorId]
  background: [value: BackgroundColorId]
  undo: []
  redo: []
}>()

const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
const mod = isMac ? '⌘' : 'Ctrl'
const tip = (label: string, keys: string) => t('withShortcut', { label, shortcut: `${mod}+${keys}` })

const toggles = computed(() => [
  { kind: 'bold' as const, label: t('bold'), keys: 'B', glyph: 'B', class: 'font-black' },
  { kind: 'italic' as const, label: t('italic'), keys: 'I', glyph: 'I', class: 'italic font-serif font-bold' },
  { kind: 'underline' as const, label: t('underline'), keys: 'U', glyph: 'U', class: 'underline font-bold' },
])

const fontNames = computed(() => currentLocale.value.fontNames)
const colorNames = computed(() => currentLocale.value.colorNames)
</script>

<template>
  <!-- mousedown.prevent everywhere keeps the banner text selected while using the toolbar. -->
  <div class="toolbar" role="toolbar" :aria-label="t('toolbarLabel')" @mousedown.prevent>
    <div class="group">
      <button
        v-for="item in toggles"
        :key="item.kind"
        type="button"
        class="tool square"
        :class="{ active: format[item.kind] }"
        :title="tip(item.label, item.keys)"
        :aria-label="item.label"
        :aria-pressed="format[item.kind]"
        :disabled="disabled"
        @click="emit('toggle', item.kind)"
      >
        <span class="text-2xl" :class="item.class">{{ item.glyph }}</span>
      </button>
    </div>

    <ToolbarMenu
      class="group"
      :label="t('font')"
      :options="FONT_IDS"
      :selected="format.font"
      :disabled="disabled"
      @choose="emit('font', $event)"
    >
      <template #button="{ button }">
        <button v-bind="button" class="tool font-picker">
          <span class="truncate text-lg" :style="{ fontFamily: format.font ? FONTS[format.font].family : undefined }">
            {{ format.font ? fontNames[format.font] : format.hasSelection ? t('mixedFont') : t('font') }}
          </span>
          <span aria-hidden="true">▾</span>
        </button>
      </template>
      <template #option="{ value }">
        <span class="block text-xl" :style="{ fontFamily: FONTS[value].family }">{{ fontNames[value] }}</span>
      </template>
    </ToolbarMenu>

    <ToolbarMenu
      class="group"
      :label="t('textColor')"
      :options="TEXT_COLOR_IDS"
      :selected="format.textColor"
      :disabled="disabled"
      @choose="emit('textColor', $event)"
    >
      <template #button="{ button }">
        <button v-bind="button" class="tool square flex-col">
          <span class="text-2xl leading-none font-black">A</span>
          <span class="color-bar" :style="{ backgroundColor: format.textColor ? TEXT_COLORS[format.textColor].hex : '#d1d5db' }"></span>
        </button>
      </template>
      <template #option="{ value, active }">
        <span class="color-option" :class="{ active }">
          <span class="swatch" :style="{ backgroundColor: TEXT_COLORS[value].hex }" aria-hidden="true"></span>
          <span>{{ colorNames[value] }}</span>
        </span>
      </template>
    </ToolbarMenu>

    <ToolbarMenu
      class="group"
      :label="t('background')"
      :options="BACKGROUND_COLOR_IDS"
      :selected="background"
      :disabled="disabled"
      @choose="emit('background', $event)"
    >
      <template #button="{ button }">
        <button v-bind="button" class="tool square flex-col">
          <!-- paint bucket -->
          <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 11 12 4l7 7-7 7-7-7Z" stroke-linejoin="round" />
            <path d="M5 11h14" />
            <path d="M20 15s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3Z" fill="currentColor" stroke="none" />
          </svg>
          <span class="color-bar" :style="{ backgroundColor: BACKGROUND_COLORS[background].hex }"></span>
        </button>
      </template>
      <template #option="{ value, active }">
        <span class="color-option" :class="{ active }">
          <span class="swatch" :style="{ backgroundColor: BACKGROUND_COLORS[value].hex }" aria-hidden="true"></span>
          <span>{{ colorNames[value] }}</span>
        </span>
      </template>
    </ToolbarMenu>

    <div class="group ml-auto">
      <button
        type="button"
        class="tool history-button"
        :title="tip(t('undo'), 'Z')"
        :disabled="disabled || !canUndo"
        @click="emit('undo')"
      >
        <HistoryArrowIcon direction="undo" class="size-6" />
        {{ t('undo') }}
      </button>
      <button
        type="button"
        class="tool history-button"
        :title="tip(t('redo'), 'Y')"
        :disabled="disabled || !canRedo"
        @click="emit('redo')"
      >
        {{ t('redo') }}
        <HistoryArrowIcon direction="redo" class="size-6" />
      </button>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.toolbar {
  @apply flex flex-wrap items-center gap-x-3 gap-y-1 border-2 border-control-border bg-white px-2 py-1.5 text-control-text;
}

.group {
  @apply flex items-center gap-1;
}
/* Thin dividers between groups. */
.group:not(:first-child, :last-child) {
  @apply border-l-2 border-control-border/60 pl-3;
}

.tool {
  @apply flex h-11 items-center justify-center gap-1 rounded-lg border-2 border-transparent text-control-text transition-colors;
}
.tool:hover:not(:disabled) {
  @apply bg-shop-accent-light;
}
.tool:disabled {
  @apply cursor-not-allowed opacity-40;
}
.tool.active {
  @apply border-shop-accent-shade bg-shop-accent-light;
}
.tool.square {
  @apply w-11;
}

.font-picker {
  @apply w-36 justify-between border-control-border px-3;
}

.history-button {
  @apply border-shop-accent-shade bg-white px-2.5 text-lg font-extrabold;
}
.history-button:hover:not(:disabled) {
  @apply bg-shop-accent-light;
}

.color-bar {
  @apply mt-0.5 h-1.5 w-7 rounded-full border border-black/20;
}

.color-option {
  @apply flex items-center gap-3 text-lg font-semibold;
}
.color-option.active {
  @apply font-bold;
}

.swatch {
  /* The border keeps white (and other light colors) visible against the white menu. */
  @apply h-7 w-7 shrink-0 rounded-md border-2 border-control-text/30;
}
</style>
