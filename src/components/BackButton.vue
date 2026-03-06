<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function goBack() {
  router.push('/')
}
</script>

<template>
  <button
    type="button"
    class="flex items-center gap-2 rounded-lg bg-black/50 px-4 py-2 text-white backdrop-blur-sm transition hover:bg-black/70"
    aria-label="返回首頁"
    @click="goBack"
  >
    <span aria-hidden="true">←</span>
    <span>返回</span>
  </button>
</template>
