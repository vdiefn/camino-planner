import { readonly, ref } from 'vue'

const isRouteLoading = ref(false)
let delayTimer: ReturnType<typeof setTimeout> | null = null

export function useRouteLoading() {
  const startRouteLoading = () => {
    if (delayTimer) clearTimeout(delayTimer)
    // 超過 100ms 才顯示進度條，避免本機或快網速切換時畫面閃爍
    delayTimer = setTimeout(() => {
      isRouteLoading.value = true
    }, 100)
  }

  const finishRouteLoading = () => {
    if (delayTimer) {
      clearTimeout(delayTimer)
      delayTimer = null
    }
    isRouteLoading.value = false
  }

  return {
    isRouteLoading: readonly(isRouteLoading),
    startRouteLoading,
    finishRouteLoading,
  }
}
