<script setup lang="ts" generic="T extends string">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

/** A toolbar button that opens a menu to choose one option from. */
const props = defineProps<{
  label: string
  options: readonly T[]
  selected: T | null
  disabled: boolean
}>()

const emit = defineEmits<{ choose: [value: T] }>()

defineSlots<{
  /** The button. Add `v-bind="button"` to it. */
  button(props: { button: Record<string, unknown> }): unknown
  option(props: { value: T; active: boolean }): unknown
}>()

const isOpen = ref(false)
const root = ref<HTMLElement | null>(null)

const button = computed(() => ({
  type: 'button',
  title: props.label,
  'aria-label': props.label,
  'aria-haspopup': 'listbox',
  'aria-expanded': isOpen.value,
  disabled: props.disabled,
  onClick: () => (isOpen.value = !isOpen.value),
}))

function choose(value: T) {
  isOpen.value = false
  emit('choose', value)
}

function closeIfOutside(e: MouseEvent) {
  if (!root.value?.contains(e.target as Node)) isOpen.value = false
}
// click as well as mousedown: opening another menu with the keyboard only sends a click.
const CLOSING_EVENTS = ['mousedown', 'click'] as const
onMounted(() => CLOSING_EVENTS.forEach((name) => document.addEventListener(name, closeIfOutside)))
onBeforeUnmount(() => CLOSING_EVENTS.forEach((name) => document.removeEventListener(name, closeIfOutside)))
</script>

<template>
  <div ref="root" class="relative">
    <slot name="button" :button="button"></slot>
    <ul v-if="isOpen" class="menu" role="listbox">
      <li v-for="value in options" :key="value">
        <button
          type="button"
          class="menu-item"
          :class="{ active: selected === value }"
          role="option"
          :aria-selected="selected === value"
          @click="choose(value)"
        >
          <slot name="option" :value="value" :active="selected === value"></slot>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.menu {
  @apply absolute top-full left-0 z-20 mt-2 w-44 border-2 border-control-border bg-white p-2 shadow-lg shadow-control-text/15;
}

.menu-item {
  @apply block w-full rounded-lg px-3 py-1.5 text-left hover:bg-shop-accent-light;
}
.menu-item.active {
  @apply bg-shop-accent-light font-bold;
}
</style>
