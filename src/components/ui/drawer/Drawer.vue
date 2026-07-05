<script setup lang="ts">
import { DrawerRoot, type DrawerRootEmits, type DrawerRootProps } from 'vaul-vue'
import { useForwardPropsEmits } from 'reka-ui'

const props = withDefaults(defineProps<DrawerRootProps>(), {
  shouldScaleBackground: true,
  // Drag-to-dismiss only from the handle. Otherwise vaul treats the tiny mouse
  // jitter between press and release as a drag and eats clicks inside the sheet,
  // making every button unresponsive on desktop.
  handleOnly: true,
})
const emits = defineEmits<DrawerRootEmits>()

const forwarded = useForwardPropsEmits(props, emits)
</script>

<template>
  <DrawerRoot v-bind="forwarded">
    <slot />
  </DrawerRoot>
</template>
