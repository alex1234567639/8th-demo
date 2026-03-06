<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  AmbientLight,
  DirectionalLight,
  PlaneGeometry,
  Mesh,
  MeshBasicMaterial,
  VideoTexture,
  DoubleSide,
} from 'three'

const props = defineProps<{
  videoUrl: string
}>()

const containerRef = ref<HTMLDivElement | null>(null)

let renderer: WebGLRenderer | null = null
let scene: Scene | null = null
let camera: PerspectiveCamera | null = null
let frameId: number | null = null
let videoEl: HTMLVideoElement | null = null
let plane: Mesh | null = null

let isDragging = false
let lastX = 0
let lastY = 0
let dragMode: 'rotate' | 'move' | null = null
let currentScale = 1

function clampRotation() {
  if (!plane) return
  // 限制 X 軸旋轉在 [-70°, 70°]，避免影片翻到背面或超出視錐
  const maxX = (70 * Math.PI) / 180
  const minX = -maxX
  plane.rotation.x = Math.max(minX, Math.min(maxX, plane.rotation.x))
}

function onPointerDown(e: PointerEvent) {
  isDragging = true
  dragMode = e.shiftKey ? 'move' : 'rotate'
  lastX = e.clientX
  lastY = e.clientY
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging || !plane || !dragMode) return
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
  if (dragMode === 'rotate') {
    plane.rotation.y += dx * 0.01
    plane.rotation.x += dy * 0.01
    clampRotation()
  } else if (dragMode === 'move') {
    plane.position.x += dx * 0.01
    plane.position.y -= dy * 0.01
  }
}

function onPointerUp() {
  isDragging = false
  dragMode = null
}

function onWheel(e: WheelEvent) {
  if (!plane) return
  e.preventDefault()
  const delta = -e.deltaY * 0.001
  currentScale = Math.min(3, Math.max(0.3, currentScale + delta))
  plane.scale.setScalar(currentScale)
}

function initThree() {
  if (renderer || !containerRef.value) return

  const container = containerRef.value
  const width = container.clientWidth || window.innerWidth
  const height = container.clientHeight || window.innerHeight

  scene = new Scene()
  scene.background = null

  camera = new PerspectiveCamera(45, width / height, 0.1, 100)
  camera.position.set(0, 0, 3)

  renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(new Color(0x000000), 0)
  renderer.domElement.style.pointerEvents = 'auto'
  container.appendChild(renderer.domElement)

  const ambient = new AmbientLight(0xffffff, 0.9)
  scene.add(ambient)
  const dir = new DirectionalLight(0xffffff, 1.0)
  dir.position.set(2, 4, 5)
  scene.add(dir)

  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)

  // 建立影片元素與貼圖
  videoEl = document.createElement('video')
  videoEl.src = props.videoUrl
  videoEl.loop = true
  videoEl.muted = true
  videoEl.playsInline = true
  videoEl.autoplay = true

  const texture = new VideoTexture(videoEl)
  const geometry = new PlaneGeometry(1.8, 1.0)
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: DoubleSide,
  })
  plane = new Mesh(geometry, material)
  plane.position.set(0, 0, 0)
  scene.add(plane)

  const animate = () => {
    frameId = requestAnimationFrame(animate)
    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }
  // 等影片可以播放時再啟動動畫，以確保貼圖有內容
  videoEl.addEventListener(
    'canplay',
    () => {
      videoEl?.play().catch(() => {})
      animate()
    },
    { once: true }
  )
}

function disposeThree() {
  if (frameId != null) {
    cancelAnimationFrame(frameId)
    frameId = null
  }
  if (renderer) {
    renderer.domElement.removeEventListener('pointerdown', onPointerDown)
    renderer.domElement.removeEventListener('pointermove', onPointerMove)
    renderer.domElement.removeEventListener('wheel', onWheel)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
    renderer.dispose()
    const canvas = renderer.domElement
    canvas.parentElement?.removeChild(canvas)
  }
  if (videoEl) {
    videoEl.pause()
    videoEl.src = ''
    videoEl.load()
    videoEl = null
  }
  renderer = null
  scene = null
  camera = null
  plane = null
  isDragging = false
  dragMode = null
  currentScale = 1
}

onMounted(() => {
  try {
    initThree()
  } catch (err) {
    console.error('[VideoOverlay3D] init error:', err)
  }
})

onUnmounted(() => {
  disposeThree()
})
</script>

<template>
  <div
    ref="containerRef"
    class="absolute inset-0"
  />
</template>

