<script setup lang="ts">
import { vLongPress } from '@/composables/longPress'

defineProps<{
  score: number
  interactive?: boolean
}>()

const emit = defineEmits<{
  longScore: []
}>()
</script>

<template>
  <div
    v-long-press="() => interactive && emit('longScore')"
    class="glaze-numeral select-none text-center font-display font-semibold tabular-nums leading-none text-foreground"
    aria-live="polite"
    :aria-label="`Score ${score}`"
  >
    {{ score }}
  </div>
</template>

<style scoped>
.glaze-numeral {
  font-size: clamp(4rem, 22vw, 6.5rem);
  font-variation-settings: 'SOFT' 60, 'WONK' 0;
  text-shadow:
    0 1px 0 rgb(255 255 255 / 0.55),
    0 3px 10px rgb(30 58 138 / 0.22);
}
:global(.dark) .glaze-numeral {
  text-shadow:
    0 1px 0 rgb(0 0 0 / 0.5),
    0 3px 12px rgb(240 235 220 / 0.18);
}
</style>
