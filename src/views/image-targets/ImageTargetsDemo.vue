<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from "vue";
import BackButton from "@/components/BackButton.vue";
import XRCanvas from "@/components/XRCanvas.vue";
import ModelOverlay from "@/components/ModelOverlay.vue";
import VideoOverlay3D from "@/components/VideoOverlay3D.vue";
import {
  useImageTargets,
  type ImageTargetContentType,
} from "@/composables/useImageTargets";
import {
  getImageTargetCount,
  resetImageTargetsState,
} from "@/composables/imageTargetPipeline";

const xrCanvasRef = ref<InstanceType<typeof XRCanvas> | null>(null);
const { start, stop, switchContent } = useImageTargets();
const error = ref<string | null>(null);
const loading = ref(true);
const activeContent = ref<ImageTargetContentType>("3d");
const targetCount = ref(0);
const hasActiveTarget = ref(false);
const lastTargetName = ref<string | null>(null);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const MODEL_URL = "/models/robot.glb";

const contentOptions: {
  id: ImageTargetContentType;
  label: string;
  icon: string;
}[] = [
  { id: "3d", label: "3D", icon: "📦" },
  { id: "video", label: "影片", icon: "🎬" },
];

let preloadLink: HTMLLinkElement | null = null;

function addModelPreload() {
  if (typeof document === "undefined" || document.querySelector(`link[href="${MODEL_URL}"]`)) return;
  preloadLink = document.createElement("link");
  preloadLink.rel = "preload";
  preloadLink.href = MODEL_URL;
  preloadLink.as = "fetch";
  document.head.appendChild(preloadLink);
}

function removeModelPreload() {
  if (preloadLink?.parentNode) {
    preloadLink.parentNode.removeChild(preloadLink);
    preloadLink = null;
  }
}

function handleTargetFound(e: Event) {
  const ev = e as CustomEvent<{ name?: string }>;
  lastTargetName.value = ev.detail?.name ?? null;
  hasActiveTarget.value = true;
  // 在這裡可以啟動你的 3D 邏輯（Three.js / A-Frame 等）
}

function handleTargetLost() {
  hasActiveTarget.value = false;
}

onMounted(async () => {
  // 進入頁面即預先載入 3D 模型，對準圖卡時可更快顯示
  addModelPreload();

  // 每次進入頁面時重置本地與 pipeline 狀態
  hasActiveTarget.value = false;
  lastTargetName.value = null;
  targetCount.value = 0;
  resetImageTargetsState();

  window.addEventListener(
    "IMAGETARGET_FOUND",
    handleTargetFound as EventListener
  );
  window.addEventListener(
    "IMAGETARGET_LOST",
    handleTargetLost as EventListener
  );

  await nextTick();
  const canvas = xrCanvasRef.value?.canvasEl ?? null;
  if (!canvas) {
    error.value = "無法取得 canvas 元素";
    loading.value = false;
    return;
  }
  try {
    await start(canvas, { content: activeContent.value });
    pollTimer = setInterval(() => {
      targetCount.value = getImageTargetCount();
    }, 200);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "啟動 Image Targets 失敗";
  } finally {
    loading.value = false;
  }
});

onUnmounted(() => {
  removeModelPreload();
  if (pollTimer) clearInterval(pollTimer);
  window.removeEventListener(
    "IMAGETARGET_FOUND",
    handleTargetFound as EventListener
  );
  window.removeEventListener(
    "IMAGETARGET_LOST",
    handleTargetLost as EventListener
  );
  stop();
});

watch(activeContent, (content) => {
  switchContent(content);
});

function selectContent(id: ImageTargetContentType) {
  activeContent.value = id;
}
</script>

<template>
  <div class="relative h-[100svh] w-full">
    <BackButton class="absolute left-4 top-4 z-10" />
    <XRCanvas ref="xrCanvasRef" />

    <!-- 偵測到圖卡時顯示 3D 模型 overlay（robot.glb） -->
    <ModelOverlay
      v-if="hasActiveTarget && activeContent === '3d'"
      :model-url="MODEL_URL"
    />

    <!-- 影片模式：偵測到圖卡時在 3D 平面上顯示本地影片（public/videos/lol.mp4） -->
    <VideoOverlay3D
      v-if="activeContent === 'video' && hasActiveTarget"
      video-url="/videos/lol.mp4"
    />
    <div
      v-if="loading"
      class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60"
    >
      <span
        class="h-8 w-8 animate-spin rounded-full border-2 border-white border-t-transparent"
      />
      <p class="text-sm text-white">正在啟動鏡頭…</p>
    </div>
    <div
      v-else-if="error"
      class="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
    >
      <p
        class="max-w-sm rounded-lg bg-red-900/90 px-4 py-3 text-sm text-white shadow-lg"
      >
        {{ error }}
      </p>
    </div>
    <div
      v-else
      class="pointer-events-auto absolute bottom-0 left-0 right-0 flex flex-col items-center gap-2 p-4"
    >
      <div class="flex flex-col items-center gap-1">
        <span
          class="rounded-lg px-3 py-1.5 text-sm"
          :class="
            targetCount > 0
              ? 'bg-emerald-600/90 text-white'
              : 'bg-black/50 text-white/90'
          "
        >
          {{ targetCount > 0 ? `已偵測到圖卡` : "請對準圖卡" }}
        </span>
        <span v-if="hasActiveTarget" class="text-xs text-emerald-300">
          已觸發 3D：{{ lastTargetName ?? "未知圖卡" }}
        </span>
        <span class="text-xs text-white/60">
          圖卡 JSON 放
          <code class="rounded bg-black/40 px-1"
            >public/image-targets/target1.json</code
          >；影片模式需在程式內設定 video src
        </span>
      </div>
      <div
        class="flex justify-center gap-2 rounded-xl bg-black/60 p-2 backdrop-blur-sm"
      >
        <button
          v-for="opt in contentOptions"
          :key="opt.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg px-4 py-2 text-white transition"
          :class="
            activeContent === opt.id ? 'bg-emerald-600/90' : 'hover:bg-white/20'
          "
          @click="selectContent(opt.id)"
        >
          <span class="text-xl">{{ opt.icon }}</span>
          <span class="text-xs">{{ opt.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
