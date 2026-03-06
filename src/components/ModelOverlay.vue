<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  AmbientLight,
  DirectionalLight,
  Object3D,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const props = defineProps<{
  modelUrl: string
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const loading = ref(true)
const loadProgress = ref(0)
const loadError = ref<string | null>(null)

let renderer: WebGLRenderer | null = null
let scene: Scene | null = null
let camera: PerspectiveCamera | null = null
let frameId: number | null = null
let modelRoot: Object3D | null = null
let isDragging = false
let lastX = 0
let lastY = 0

function onPointerDown(e: PointerEvent) {
  isDragging = true
  lastX = e.clientX
  lastY = e.clientY
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging || !modelRoot) return
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
  // 水平拖曳：繞 Y 軸旋轉；垂直拖曳：繞 X 軸旋轉
  modelRoot.rotation.y += dx * 0.01
  modelRoot.rotation.x += dy * 0.01
}

function onPointerUp() {
  isDragging = false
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
  const dir = new DirectionalLight(0xffffff, 1.2)
  dir.position.set(2, 4, 5)
  scene.add(dir)

  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)

  const loader = new GLTFLoader()
  loader.load(
    props.modelUrl,
    (gltf: any) => {
      loading.value = false
      loadError.value = null
      console.log('[ModelOverlay] GLB loaded:', props.modelUrl)
      const root = gltf.scene as Object3D
      modelRoot = root
      root.position.set(0, -0.4, 0)
      root.scale.set(1.2, 1.2, 1.2)
      scene?.add(root)

      const animate = () => {
        frameId = requestAnimationFrame(animate)
        if (renderer && scene && camera) {
          renderer.render(scene, camera)
        }
      }
      animate()
    },
    (progress) => {
      if (progress.total > 0) {
        loadProgress.value = Math.round((progress.loaded / progress.total) * 100)
      } else {
        loadProgress.value = progress.lengthComputable ? 100 : 50
      }
    },
    (err: unknown) => {
      loading.value = false
      loadError.value = err instanceof Error ? err.message : '模型載入失敗'
      console.error('[ModelOverlay] GLB load error:', err, 'url=', props.modelUrl)
    }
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
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
    renderer.dispose()
    const canvas = renderer.domElement
    canvas.parentElement?.removeChild(canvas)
  }
  renderer = null
  scene = null
  camera = null
  modelRoot = null
  isDragging = false
}

onMounted(() => {
  try {
    initThree()
  } catch (err) {
    console.error('[ModelOverlay] initThree error:', err)
  }
})

onUnmounted(() => {
  disposeThree()
})
</script>

<template>
  <div class="absolute inset-0">
    <div ref="containerRef" class="absolute inset-0" />
    <!-- 載入中：顯示進度 -->
    <div
      v-if="loading"
      class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50"
    >
      <span
        class="h-10 w-10 animate-spin rounded-full border-2 border-white border-t-transparent"
      />
      <p class="text-sm text-white">
        模型載入中… {{ loadProgress }}%
      </p>
    </div>
    <!-- 載入失敗 -->
    <div
      v-else-if="loadError"
      class="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-4"
    >
      <p class="text-sm text-red-300">{{ loadError }}</p>
    </div>
  </div>
</template>

