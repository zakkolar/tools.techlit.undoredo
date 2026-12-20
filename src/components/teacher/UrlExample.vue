<script setup lang="ts">
import { computed } from 'vue'

/** A link with the settings after the # in color. */
const props = defineProps<{ url: string }>()

const parts = computed(() => {
  const [base = '', hash = ''] = props.url.split('#')
  const settings = hash.split('&').map((setting) => {
    const [key = '', value = null] = setting.split('=')
    return { key, value }
  })
  return { base, settings }
})
</script>

<template>
  <!-- All on one line: spaces and line breaks show up inside <pre>. -->
  <pre class="overflow-x-auto rounded-xl bg-slate-800 px-4 py-3 font-mono text-base whitespace-pre text-slate-100"><span class="text-slate-400">{{ parts.base }}</span>#<template v-for="(setting, i) in parts.settings" :key="i"><template v-if="i > 0">&amp;</template><span class="font-semibold text-sky-300">{{ setting.key }}</span><template v-if="setting.value !== null">=<span class="text-emerald-300">{{ setting.value }}</span></template></template></pre>
</template>
