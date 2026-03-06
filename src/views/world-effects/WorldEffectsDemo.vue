<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import BackButton from '@/components/BackButton.vue'
import XRCanvas from '@/components/XRCanvas.vue'
import WorldAnchorsOverlay from '@/components/WorldAnchorsOverlay.vue'
import { useWorldEffects } from '@/composables/useWorldEffects'

const xrCanvasRef = ref<InstanceType<typeof XRCanvas> | null>(null)
const { start, stop, placeAnchorAtScreenPoint, resetWorldAnchors } = useWorldEffects()
const error = ref<string | null>(null)

function handleTap(e: MouseEvent) {
  const target = e.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  const xNorm = (e.clientX - rect.left) / rect.width
  const yNorm = (e.clientY - rect.top) / rect.height
  placeAnchorAtScreenPoint(xNorm, yNorm)
}

onMounted(async () => {
  await nextTick()
  resetWorldAnchors()
  const canvas = xrCanvasRef.value?.canvasEl ?? null
  if (!canvas) {
    error.value = '無法取得 canvas 元素'
    return
  }
  try {
    await start(canvas)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '啟動 World Effects 失敗'
  }
})

onUnmounted(() => {
  resetWorldAnchors()
  stop()
})
</script>

<template>
  <div class="relative h-[100svh]">
    <BackButton class="absolute left-4 top-4 z-10" />
    <XRCanvas ref="xrCanvasRef" />
    <WorldAnchorsOverlay />
    <!-- 點擊畫面放置 3D 物件 -->
    <div class="absolute inset-0" @click="handleTap" />
    <div v-if="error" class="pointer-events-none absolute inset-0 flex items-center justify-center">
      <p class="max-w-sm rounded bg-red-900/80 px-4 py-3 text-sm text-white">{{ error }}</p>
    </div>
    <div v-else class="pointer-events-none absolute bottom-6 left-0 right-0 flex flex-col items-center gap-1">
      <p class="rounded bg-black/60 px-4 py-2 text-sm text-white">
        World / SLAM：點一下畫面，在偵測到的地面 / 平面上放置 3D 機器人
      </p>
      <p class="text-xs text-white/60">
        使用 XR8.XrController.hitTest 依螢幕點對應到世界座標，優先命中 DETECTED_SURFACE / ESTIMATED_SURFACE。
      </p>
    </div>
  </div>
</template>
