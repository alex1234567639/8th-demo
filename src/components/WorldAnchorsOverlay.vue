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
import { getWorldAnchors, getLatestReality } from '@/composables/worldAnchors'

const containerRef = ref<HTMLDivElement | null>(null)

let renderer: WebGLRenderer | null = null
let scene: Scene | null = null
let camera: PerspectiveCamera | null = null
let frameId: number | null = null
let baseModel: Object3D | null = null
const anchorObjects = new Map<string, Object3D>()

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
  renderer.domElement.style.pointerEvents = 'none'
  container.appendChild(renderer.domElement)

  const ambient = new AmbientLight(0xffffff, 0.9)
  scene.add(ambient)
  const dir = new DirectionalLight(0xffffff, 1.1)
  dir.position.set(2, 4, 5)
  scene.add(dir)

  const loader = new GLTFLoader()
  loader.load(
    '/models/robot.glb',
    (gltf: any) => {
      baseModel = gltf.scene as Object3D
      baseModel.traverse((child: any) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
    },
    undefined,
    (err: unknown) => {
      console.error('[WorldAnchorsOverlay] GLB load error:', err)
    }
  )

  const animate = () => {
    frameId = requestAnimationFrame(animate)

    const reality = getLatestReality()
    if (reality?.position && reality.rotation && camera) {
      const p = reality.position
      const r = reality.rotation
      camera.position.set(p.x, p.y, p.z)
      camera.quaternion.set(r.x, r.y, r.z, r.w)
    }

    // 同步 anchors 陣列與場景中的物件
    const anchors = getWorldAnchors()
    const existingIds = new Set(anchorObjects.keys())
    for (const a of anchors) {
      existingIds.delete(a.id)
      if (!anchorObjects.has(a.id) && baseModel && scene) {
        const clone = baseModel.clone(true)
        clone.scale.set(0.4, 0.4, 0.4)
        scene.add(clone)
        anchorObjects.set(a.id, clone)
      }
      const obj = anchorObjects.get(a.id)
      if (obj) {
        obj.position.set(a.position.x, a.position.y, a.position.z)
      }
    }
    // 移除已不存在的 anchors
    for (const id of existingIds) {
      const obj = anchorObjects.get(id)
      if (obj && scene) scene.remove(obj)
      anchorObjects.delete(id)
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }

  animate()
}

function disposeThree() {
  if (frameId != null) {
    cancelAnimationFrame(frameId)
    frameId = null
  }
  if (renderer) {
    renderer.dispose()
    const canvas = renderer.domElement
    canvas.parentElement?.removeChild(canvas)
  }
  renderer = null
  scene = null
  camera = null
  anchorObjects.clear()
  baseModel = null
}

onMounted(() => {
  try {
    initThree()
  } catch (err) {
    console.error('[WorldAnchorsOverlay] init error:', err)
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

