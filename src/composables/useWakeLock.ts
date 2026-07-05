import { onBeforeUnmount, watch, type Ref } from 'vue'

/** Hold a screen wake lock while `active` — the table shouldn't go dark mid-game. */
export function useWakeLock(active: Ref<boolean>) {
  let sentinel: WakeLockSentinel | null = null

  async function acquire() {
    try {
      sentinel = (await navigator.wakeLock?.request('screen')) ?? null
    } catch {
      // Denied (low battery, unsupported) — the app works fine without it.
    }
  }

  async function release() {
    try {
      await sentinel?.release()
    } catch {
      /* already released */
    }
    sentinel = null
  }

  // The lock is dropped automatically when the tab hides; re-acquire on return.
  const onVisibility = () => {
    if (active.value && document.visibilityState === 'visible') void acquire()
  }
  document.addEventListener('visibilitychange', onVisibility)

  watch(
    active,
    (on) => {
      if (on) void acquire()
      else void release()
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibility)
    void release()
  })
}
