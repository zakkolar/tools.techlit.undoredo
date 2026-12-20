<script setup lang="ts">
import { ref } from 'vue'
import { CUSTOMIZE_URL, MANIFEST_PATH, SITE_URL } from './links'
import ParametersTable from './ParametersTable.vue'
import UrlExample from './UrlExample.vue'

const TABS = { builder: 'Link builder', manual: 'Build it yourself' } as const
const activeTab = ref<keyof typeof TABS>('builder')
</script>

<template>
  <section>
    <div class="flex gap-6 border-b border-control-border" role="tablist">
      <button
        v-for="(label, id) in TABS"
        :id="`tab-${id}`"
        :key="id"
        type="button"
        role="tab"
        :aria-selected="activeTab === id"
        aria-controls="customize-panel"
        class="tab-button"
        :class="{ active: activeTab === id }"
        @click="activeTab = id"
      >
        {{ label }}
      </button>
    </div>

    <div id="customize-panel" role="tabpanel" :aria-labelledby="`tab-${activeTab}`" class="mt-6 space-y-4">
      <p v-if="activeTab === 'builder'">
        Yes! Game settings, such as the time limit, are set in the URL. Use this <a :href="CUSTOMIZE_URL">link builder</a> to set
        up your game. Customize the settings on the form, click "Share link", and copy the URL to share the game with your
        settings.
      </p>
      <template v-else>
        <p>
          Add settings after a <code>#</code>, written as <code>settingName=settingValue</code>. For example, this sets the time
          limit to 120 seconds:
        </p>
        <UrlExample :url="`${SITE_URL}/#timeLimit=120`" />
        <p>Separate multiple parameters with <code>&amp;</code>:</p>
        <UrlExample :url="`${SITE_URL}/#timeLimit=120&showPlayAgain=true`" />
        <p>
          Any parameter you leave out uses its default value. For a link that plays with all defaults and skips this page
          entirely, use <code>#play</code> on its own:
        </p>
        <UrlExample :url="`${SITE_URL}/#play`" />
        <ParametersTable class="mt-6 border-t border-control-border pt-6" :manifest-url="MANIFEST_PATH" />
      </template>
    </div>
  </section>
</template>

<style scoped>
@reference "../../assets/main.css";

.tab-button {
  @apply -mb-px cursor-pointer border-b-[3px] border-transparent pb-3 font-semibold text-control-muted hover:text-shop-text;
}
.tab-button.active {
  @apply border-shop-accent-shade text-shop-text;
}
</style>
