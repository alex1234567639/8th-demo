<script setup lang="ts">
/**
 * 全螢幕 8th Wall canvas 容器。
 * 提供 canvas 元素給 XR8.run({ canvas }) 使用，並在掛載/縮放時設定實際像素尺寸（WebGL 需要）。
 */
import { ref, onMounted, onUnmounted } from "vue";

const canvasWrapper = ref<HTMLElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);

function setCanvasSize() {
  const canvas = canvasEl.value;
  if (!canvas) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

onMounted(() => {
  setCanvasSize();
  window.addEventListener("resize", setCanvasSize);
});

onUnmounted(() => {
  window.removeEventListener("resize", setCanvasSize);
});

defineExpose({
  canvasWrapper,
  canvasEl,
  setCanvasSize,
});
</script>

<template>
  <div ref="canvasWrapper" class="absolute inset-0 w-full h-[100svh] bg-black">
    <canvas
      ref="canvasEl"
      class="absolute inset-0 block w-full h-full object-cover"
    />
  </div>
</template>
