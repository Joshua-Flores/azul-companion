import type { Directive } from 'vue'

interface LongPressState {
  destroy: () => void
}

const registry = new WeakMap<HTMLElement, LongPressState>()

/**
 * v-long-press="handler" — fires after a 500ms hold; suppresses the click that
 * would otherwise follow, so tap and hold can coexist on one element.
 */
export const vLongPress: Directive<HTMLElement, () => void> = {
  mounted(el, binding) {
    let timer: number | null = null
    let fired = false
    let startX = 0
    let startY = 0

    const clear = () => {
      if (timer !== null) {
        window.clearTimeout(timer)
        timer = null
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      fired = false
      startX = e.clientX
      startY = e.clientY
      clear()
      timer = window.setTimeout(() => {
        fired = true
        binding.value()
      }, 500)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) clear()
    }

    const onClickCapture = (e: MouseEvent) => {
      if (fired) {
        e.preventDefault()
        e.stopImmediatePropagation()
        fired = false
      }
    }

    const onContextMenu = (e: Event) => e.preventDefault()

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', clear)
    el.addEventListener('pointercancel', clear)
    el.addEventListener('pointerleave', clear)
    el.addEventListener('click', onClickCapture, true)
    el.addEventListener('contextmenu', onContextMenu)

    registry.set(el, {
      destroy() {
        clear()
        el.removeEventListener('pointerdown', onPointerDown)
        el.removeEventListener('pointermove', onPointerMove)
        el.removeEventListener('pointerup', clear)
        el.removeEventListener('pointercancel', clear)
        el.removeEventListener('pointerleave', clear)
        el.removeEventListener('click', onClickCapture, true)
        el.removeEventListener('contextmenu', onContextMenu)
      },
    })
  },
  unmounted(el) {
    registry.get(el)?.destroy()
    registry.delete(el)
  },
}
