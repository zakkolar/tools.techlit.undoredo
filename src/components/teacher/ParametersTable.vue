<script setup lang="ts">
import { onMounted, ref } from 'vue'

/** Lists the settings in the manifest (the same file that makes the form at customize.techlit.tools). */
const props = defineProps<{ manifestUrl: string }>()

interface Setting {
  label: string
  key: string
  type: string
  default: unknown
  description: string
}

const settings = ref<Setting[] | null>(null)
const loadFailed = ref(false)

onMounted(async () => {
  try {
    const response = await fetch(props.manifestUrl)
    if (!response.ok) throw new Error(`Couldn't load ${props.manifestUrl}: ${response.status}`)
    const manifest = (await response.json()) as { fields: (Setting | { type: 'heading' })[] }
    settings.value = manifest.fields.filter((field): field is Setting => field.type !== 'heading')
  } catch {
    loadFailed.value = true
  }
})
</script>

<template>
  <section>
    <h3 class="text-xl font-bold">Available parameters</h3>

    <p v-if="loadFailed" class="mt-4">Couldn't load the parameter list. Please try refreshing the page.</p>
    <p v-else-if="!settings" class="mt-4">Loading parameter details&hellip;</p>

    <div v-else class="mt-4 overflow-x-auto">
      <table class="w-full min-w-[40rem] border-collapse text-left">
        <thead>
          <tr class="border-b-2 border-control-border text-sm tracking-wide text-control-muted uppercase">
            <th class="py-2 pr-4">Setting</th>
            <th class="py-2 pr-4">Key</th>
            <th class="py-2 pr-4">Type</th>
            <th class="py-2 pr-4">Default</th>
            <th class="py-2">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="setting in settings" :key="setting.key" class="border-b border-control-border align-baseline text-base leading-6 last:border-0">
            <td class="py-2.5 pr-4 font-semibold">{{ setting.label }}</td>
            <td class="py-2.5 pr-4 font-mono text-sm font-semibold text-shop-focus">{{ setting.key }}</td>
            <td class="py-2.5 pr-4">{{ setting.type }}</td>
            <td class="py-2.5 pr-4 font-mono text-sm text-emerald-700">{{ String(setting.default) }}</td>
            <td class="py-2.5">{{ setting.description }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
