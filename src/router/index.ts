import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: '8th Wall 範例選單' },
    },
    {
      path: '/face-effects',
      name: 'face-effects',
      component: () => import('@/views/face-effects/FaceEffectsDemo.vue'),
      meta: { title: 'Face Effects 範例' },
    },
    {
      path: '/image-targets',
      name: 'image-targets',
      component: () => import('@/views/image-targets/ImageTargetsDemo.vue'),
      meta: { title: 'Image Targets 範例' },
    },
    {
      path: '/world-effects',
      name: 'world-effects',
      component: () => import('@/views/world-effects/WorldEffectsDemo.vue'),
      meta: { title: 'World Effects 範例' },
    },
    {
      path: '/sky-effects',
      name: 'sky-effects',
      component: () => import('@/views/sky-effects/SkyEffectsDemo.vue'),
      meta: { title: 'Sky Effects 範例' },
    },
    {
      path: '/absolute-scale',
      name: 'absolute-scale',
      component: () => import('@/views/absolute-scale/AbsoluteScaleDemo.vue'),
      meta: { title: 'Absolute Scale 範例' },
    },
  ],
})

router.afterEach((to) => {
  const title = (to.meta?.title as string) ?? '8th Wall WebAR'
  document.title = `${title} | 8th Wall WebAR 範例`
})

export default router
