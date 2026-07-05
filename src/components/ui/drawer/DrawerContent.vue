<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { DrawerContent, DrawerHandle, DrawerPortal } from 'vaul-vue'
import DrawerOverlay from './DrawerOverlay.vue'
import { cn } from '@/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <DrawerPortal>
    <DrawerOverlay />
    <DrawerContent
      :class="
        cn(
          'fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto flex-col rounded-t-[10px] border bg-background',
          props.class,
        )
      "
    >
      <!-- The one drag-to-dismiss target (handle-only mode). Padded for a comfortable grab. -->
      <DrawerHandle class="mx-auto flex w-full cursor-grab justify-center px-4 py-3 active:cursor-grabbing">
        <span class="h-1.5 w-16 shrink-0 rounded-full bg-muted-foreground/30" />
      </DrawerHandle>
      <slot />
    </DrawerContent>
  </DrawerPortal>
</template>
