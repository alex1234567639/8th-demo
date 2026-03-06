<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import BackButton from '@/components/BackButton.vue'
import XRCanvas from '@/components/XRCanvas.vue'
import { useFaceEffects, type FaceEffectType } from '@/composables/useFaceEffects'
import { getFaceState } from '@/composables/faceEffectPipelines'

const xrCanvasRef = ref<InstanceType<typeof XRCanvas> | null>(null)
const { start, stop, switchEffect } = useFaceEffects()
const error = ref<string | null>(null)
const loading = ref(true)
const activeEffect = ref<FaceEffectType>('filter')
const faceDetected = ref(false)
let facePollTimer: ReturnType<typeof setInterval> | null = null

const effects: { id: FaceEffectType; label: string; icon: string }[] = [
  { id: 'filter', label: '簡單濾鏡', icon: '🌅' },
  { id: 'sticker', label: '臉部貼紙', icon: '⭐' },
  { id: 'headwear', label: '虛擬頭飾', icon: '👑' },
]

function mapCameraError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  if (err instanceof Error) {
    if (err.name === 'NotAllowedError' || msg.includes('Permission')) {
      return '請允許相機權限以使用臉部追蹤'
    }
    if (err.name === 'NotFoundError') return '找不到相機裝置'
    if (err.name === 'NotReadableError') return '相機被其他程式使用中'
    if (msg.includes('session manager')) {
      return '目前使用的引擎檔可能非「自架用」版本。請從 https://github.com/8thwall/engine 下載 xr-standalone.zip，解壓後完整取代 public/lib/ 內檔案再試。'
    }
    return msg
  }
  return '啟動 Face Effects 失敗'
}

function selectEffect(id: FaceEffectType) {
  activeEffect.value = id
  switchEffect(id)
}

onMounted(async () => {
  await nextTick()
  const canvas = xrCanvasRef.value?.canvasEl ?? null
  if (!canvas) {
    error.value = '無法取得 canvas 元素'
    loading.value = false
    return
  }
  try {
    await start(canvas, { effect: activeEffect.value })
    facePollTimer = setInterval(() => {
      faceDetected.value = getFaceState().hasFace
    }, 300)
  } catch (e) {
    error.value = mapCameraError(e)
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  if (facePollTimer) clearInterval(facePollTimer)
  stop()
})
</script>

<template>
  <div class="relative h-[100svh]">
    <BackButton class="absolute left-4 top-4 z-10" />
    <XRCanvas ref="xrCanvasRef" />
    <div
      v-if="loading"
      class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60"
    >
      <span class="h-8 w-8 animate-spin rounded-full border-2 border-white border-t-transparent" />
      <p class="text-sm text-white">正在啟動鏡頭…</p>
      <p class="text-xs text-white/80">若出現權限提示，請點「允許」</p>
    </div>
    <div
      v-else-if="error"
      class="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
    >
      <p class="max-w-sm rounded-lg bg-red-900/90 px-4 py-3 text-sm text-white shadow-lg">
        {{ error }}
      </p>
    </div>
    <div v-else class="pointer-events-auto absolute bottom-0 left-0 right-0 flex flex-col items-center gap-2 p-4">
      <div
        v-if="activeEffect === 'sticker' || activeEffect === 'headwear'"
        class="flex flex-col items-center gap-1"
      >
        <span
          class="rounded-lg px-3 py-1.5 text-sm"
          :class="faceDetected ? 'bg-emerald-600/90 text-white' : 'bg-black/50 text-white/90'"
        >
          {{ faceDetected ? '✓ 臉部已偵測' : '請將臉對準鏡頭' }}
        </span>
      </div>
      <div class="flex justify-center gap-2 rounded-xl bg-black/60 p-2 backdrop-blur-sm">
        <button
          v-for="eff in effects"
          :key="eff.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg px-4 py-2 text-white transition"
          :class="activeEffect === eff.id ? 'bg-emerald-600/90' : 'hover:bg-white/20'"
          @click="selectEffect(eff.id)"
        >
          <span class="text-xl">{{ eff.icon }}</span>
          <span class="text-xs">{{ eff.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
