<script setup lang="ts">
import { RouterLink } from 'vue-router'

const demos = [
  { path: '/face-effects', icon: '👤', title: 'Face Effects', description: '臉部追蹤、濾鏡、貼紙、試妝' },
  { path: '/image-targets', icon: '🖼️', title: 'Image Targets', description: '掃描圖卡觸發 3D 或影片' },
  { path: '/world-effects', icon: '🌍', title: 'World Effects', description: '空間錨點、放置 3D 物件（SLAM）' },
  { path: '/sky-effects', icon: '🌤️', title: 'Sky Effects', description: '替換或疊加天空效果' },
  { path: '/absolute-scale', icon: '📐', title: 'Absolute Scale', description: '真實世界尺度的 3D 物件' },
]
</script>

<template>
  <div class="min-h-[100svh] h-[100svh] p-6 md:p-10 scroll">
    <header class="mb-10">
      <h1 class="text-3xl font-bold text-white md:text-4xl">
        8th Wall WebAR 範例
      </h1>
      <p class="mt-2 text-slate-400">
        選擇一種應用類型進入對應範例頁面
      </p>
    </header>

    <nav class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="item in demos"
        :key="item.path"
        :to="item.path"
        class="group rounded-xl border border-slate-700 bg-slate-800/50 p-5 transition hover:border-emerald-500/50 hover:bg-slate-800"
      >
        <span class="text-2xl" aria-hidden="true">{{ item.icon }}</span>
        <h2 class="mt-2 font-semibold text-white group-hover:text-emerald-400">
          {{ item.title }}
        </h2>
        <p class="mt-1 text-sm text-slate-400">
          {{ item.description }}
        </p>
      </RouterLink>
    </nav>

    <p class="mt-10 text-sm text-slate-500">
      請將 8th Wall 引擎（xr-standalone.zip）解壓至
      <code class="rounded bg-slate-700 px-1">public/lib/</code>
    </p>
  </div>
</template>
