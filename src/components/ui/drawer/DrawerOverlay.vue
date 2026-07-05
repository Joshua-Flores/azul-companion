<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { DrawerOverlay } from 'vaul-vue'
import { cn } from '@/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <DrawerOverlay :class="cn('fixed inset-0 z-50 bg-black/60', props.class)" />
</template>
