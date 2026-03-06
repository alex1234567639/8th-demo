<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import BackButton from '@/components/BackButton.vue'
import XRCanvas from '@/components/XRCanvas.vue'
import { useAbsoluteScale } from '@/composables/useAbsoluteScale'

const xrCanvasRef = ref<InstanceType<typeof XRCanvas> | null>(null)
const { start, stop } = useAbsoluteScale()
const error = ref<string | null>(null)

onMounted(async () => {
  await nextTick()
  const canvas = xrCanvasRef.value?.canvasEl ?? null
  if (!canvas) {
    error.value = '無法取得 canvas 元素'
    return
  }
  try {
    await start(canvas)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '啟動 Absolute Scale 失敗'
  }
})

onUnmounted(() => stop())
</script>

<template>
  <div class="relative h-[100svh]">
    <BackButton class="absolute left-4 top-4 z-10" />
    <XRCanvas ref="xrCanvasRef" />
    <div v-if="error" class="pointer-events-none absolute inset-0 flex items-center justify-center">
      <p class="max-w-sm rounded bg-red-900/80 px-4 py-3 text-sm text-white">{{ error }}</p>
    </div>
    <div v-else class="pointer-events-none absolute bottom-6 left-0 right-0 flex justify-center">
      <p class="rounded bg-black/50 px-4 py-2 text-sm text-white">絕對尺度（後鏡頭）</p>
    </div>
  </div>
</template>
