<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Beanhead, type EyebrowsType, type EyeType, type MouthType } from 'beanheads-vue'
import type { AvatarLook, Mood } from '@/game/Customer'

/**
 * The customer's picture. Make a new one for each customer (with a key), so it's measured again.
 */
defineProps<{
  look: AvatarLook
  /** Sets the face. */
  mood: Mood
  animation: 'urgent' | 'thinking' | 'happy' | null
}>()

/** Face props that change with the customer's mood. */
const MOOD_FACES: Record<Mood, { eye: EyeType; eyebrows: EyebrowsType; mouth: MouthType }> = {
  neutral: { eye: 'normal-eyes', eyebrows: 'normal', mouth: 'grin' },
  urgent: { eye: 'normal-eyes', eyebrows: 'concerned', mouth: 'open' },
  thinking: { eye: 'squint-eyes', eyebrows: 'left-lowered', mouth: 'lips' },
  happy: { eye: 'happy-eyes', eyebrows: 'normal', mouth: 'grin' },
  thrilled: { eye: 'heart-eyes', eyebrows: 'normal', mouth: 'open' },
}

/**
 * The avatar art has empty space above the head, and how much depends on the
 * hair/hat (an afro nearly fills it, a bald head leaves lots). Measure it and
 * pull the avatar up so the head sits just under the bubble's tail.
 */
const SPACE_KEPT = 6 // px of empty space to keep above the hair/hat
const avatarEl = ref<HTMLElement | null>(null)
const pullUp = ref(0)

function measure() {
  const box = avatarEl.value
  if (!box) return
  const boxRect = box.getBoundingClientRect()
  let artTop = Infinity
  for (const shape of box.querySelectorAll('svg *')) {
    if (!(shape instanceof SVGGeometryElement)) continue
    const r = shape.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) artTop = Math.min(artTop, r.top)
  }
  if (!Number.isFinite(artTop)) return
  // The rects include CSS scaling (the customer is scaled up during the greeting).
  const scale = boxRect.height / box.offsetHeight || 1
  pullUp.value = Math.max(0, (artTop - boxRect.top) / scale - SPACE_KEPT)
}

// The avatar's size depends on the window, so measure again when it changes.
const resizeObserver = new ResizeObserver(measure)
onMounted(() => {
  measure()
  if (avatarEl.value) resizeObserver.observe(avatarEl.value)
})
onBeforeUnmount(() => resizeObserver.disconnect())
</script>

<template>
  <div ref="avatarEl" class="avatar" :class="animation" :style="{ marginTop: `-${pullUp}px` }">
    <Beanhead v-bind="{ ...look, ...MOOD_FACES[mood] }" clothing-graphic="none" />
  </div>
</template>

<style scoped>
.avatar {
  position: relative;
  /* The empty space above the head overlaps the speech bubble: let clicks through to its button. */
  pointer-events: none;
  /* Grows and shrinks with the screen's height, so the speech bubble clears the things on the wall. */
  width: min(26rem, 100%, 30vh);
  aspect-ratio: 1;
}
.avatar :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
.avatar.urgent {
  animation: hop 0.3s ease-in-out infinite alternate;
}
/* A slow head tilt while changing their mind. */
.avatar.thinking {
  transform-origin: 50% 90%;
  animation: ponder 1.8s ease-in-out;
}
.avatar.happy {
  animation: happy-jump 0.45s ease-out infinite alternate;
}

@keyframes hop {
  from {
    transform: translateY(0) rotate(-2deg);
  }
  to {
    transform: translateY(-10px) rotate(2deg);
  }
}
@keyframes ponder {
  0%,
  100% {
    transform: rotate(0);
  }
  30% {
    transform: rotate(-4deg);
  }
  70% {
    transform: rotate(4deg);
  }
}
/*
 * Keep this well under 60px: that's how much of the body is hidden behind the
 * counter, and any higher shows where the art is cut off.
 * (Not named "bounce": Tailwind has one, which would replace it.)
 */
@keyframes happy-jump {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-32px);
  }
}

/* Narrow screens: messages wrap onto more lines, so the bubble needs more height. */
@media (max-width: 1100px) {
  .avatar {
    width: min(26rem, 100%, 28vh);
  }
}

/* Big screens: a bigger customer, to fill the taller wall (see the matching rules in GameScreen and CustomerPanel). */
@media (min-width: 1500px) and (min-height: 900px) {
  .avatar {
    width: min(34rem, 100%, 37vh);
  }
}
</style>
