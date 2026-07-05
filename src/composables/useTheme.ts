import { ref, watch } from 'vue'

const THEME_KEY = 'azul-companion:theme'

function initialDark(): boolean {
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'dark') return true
  if (stored === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const dark = ref(initialDark())

watch(
  dark,
  (on) => {
    document.documentElement.classList.toggle('dark', on)
    localStorage.setItem(THEME_KEY, on ? 'dark' : 'light')
  },
  { immediate: true },
)

/** Lamp-lit (dark) mode toggle, persisted; defaults to the system preference. */
export function useTheme() {
  return {
    dark,
    toggle: () => {
      dark.value = !dark.value
    },
  }
}
