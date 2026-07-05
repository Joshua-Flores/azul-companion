<script setup lang="ts">
import { computed } from 'vue'
import { Undo2 } from 'lucide-vue-next'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import type { DescribedEvent } from '@/engine/describe'

const props = defineProps<{
  open: boolean
  history: DescribedEvent[]
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  undo: [index: number]
  abandon: []
}>()

function confirmAbandon() {
  if (window.confirm('Abandon this game? The log will be erased.')) {
    emit('abandon')
  }
}

/** Latest first; the GameStarted row stays but can't be undone. */
const rows = computed(() => [...props.history].reverse())
</script>

<template>
  <Drawer :open="open" @update:open="(v: boolean) => emit('update:open', v)">
    <DrawerContent class="max-h-[80svh]">
      <DrawerHeader class="pb-1">
        <DrawerTitle class="font-display">History</DrawerTitle>
        <DrawerDescription>Every logged action. Undo rewinds and recomputes.</DrawerDescription>
      </DrawerHeader>

      <ul class="overflow-y-auto px-4">
        <li
          v-for="row in rows"
          :key="row.index"
          class="flex items-center gap-3 border-b border-border/60 py-2 last:border-0"
        >
          <span class="w-8 shrink-0 text-xs tabular-nums text-muted-foreground">R{{ row.round }}</span>
          <span class="flex-1 text-sm">{{ row.text }}</span>
          <Button
            v-if="row.index > 0"
            variant="ghost"
            size="icon"
            class="shrink-0 text-muted-foreground"
            :aria-label="`Undo: ${row.text}`"
            @click="emit('undo', row.index)"
          >
            <Undo2 />
          </Button>
        </li>
      </ul>

      <div class="border-t border-border/60 px-4 py-2 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <Button
          variant="ghost"
          class="w-full text-muted-foreground hover:text-destructive"
          @click="confirmAbandon"
        >
          Abandon game
        </Button>
      </div>
    </DrawerContent>
  </Drawer>
</template>
