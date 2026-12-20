<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import GameScreen from './components/GameScreen.vue'
import TeacherOverview from './components/teacher/TeacherOverview.vue'
import { configFromHash, isGameHash } from './game/config'

/** Everything is set in the link, after the #: nothing shows the teacher overview; #play or any settings start the game. */
const hash = ref(window.location.hash)
const config = computed(() => configFromHash(hash.value))

function readHash() {
  hash.value = window.location.hash
}
onMounted(() => window.addEventListener('hashchange', readHash))
onBeforeUnmount(() => window.removeEventListener('hashchange', readHash))
</script>

<template>
  <!-- key: new settings start a new game. -->
  <GameScreen v-if="isGameHash(hash)" :key="hash" :config="config" />
  <TeacherOverview v-else />
</template>
