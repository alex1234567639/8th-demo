/**
 * 掃描圖卡觸發 3D 或影片。需 loadChunk('slam')，並以 imageTargetData 設定圖卡 JSON。
 */
import { useXR8 } from './useXR8'
import type { XR8RunConfig } from './useXR8'
import {
  createImageTargetOverlayPipelineModule,
  setImageTargetContentType,
  type ImageTargetContentType,
} from './imageTargetPipeline'

export type { ImageTargetContentType }

const IMAGE_TARGET_BASE = '/image-targets'
const DEFAULT_TARGET_FILES = ['target1.json']

/** 從 public/image-targets/ 載入圖卡 JSON 陣列 */
async function loadImageTargetData(): Promise<unknown[]> {
  const out: unknown[] = []
  for (const name of DEFAULT_TARGET_FILES) {
    try {
      const res = await fetch(`${IMAGE_TARGET_BASE}/${name}`)
      if (!res.ok) continue
      const json = await res.json()
      if (json && typeof json === 'object') out.push(json)
    } catch {
      // 單一檔案失敗不影響其他
    }
  }
  return out
}

/** 先請求相機權限 */
async function requestCameraPermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('此瀏覽器不支援相機，請使用 HTTPS 或 localhost。')
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  })
  stream.getTracks().forEach((t) => t.stop())
}

let imageTargetPipelinesAdded = false

export function useImageTargets() {
  const { loadChunk, run, whenReady, stop } = useXR8()

  const start = async (
    canvas: HTMLCanvasElement | null,
    options?: { content?: ImageTargetContentType }
  ) => {
    if (!canvas) return
    const content: ImageTargetContentType = options?.content ?? '3d'
    setImageTargetContentType(content)

    await requestCameraPermission()
    await whenReady()

    const XR8 = window.XR8
    if (!XR8) return

    await loadChunk('slam')

    const imageTargetData = await loadImageTargetData()
    if (XR8.XrController?.configure) {
      XR8.XrController.configure({
        disableWorldTracking: true,
        ...(imageTargetData.length > 0 ? { imageTargetData } : {}),
      })
    }

    if (!imageTargetPipelinesAdded && XR8.addCameraPipelineModules) {
      const modules: unknown[] = []
      if (XR8.XrController?.pipelineModule) modules.push(XR8.XrController.pipelineModule())
      if (XR8.GlTextureRenderer?.pipelineModule) modules.push(XR8.GlTextureRenderer.pipelineModule())
      modules.push(createImageTargetOverlayPipelineModule())
      XR8.addCameraPipelineModules(modules)
      imageTargetPipelinesAdded = true
    }

    const w = window.innerWidth
    const h = window.innerHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }

    const allowedDevices = XR8.XrConfig?.device?.().ANY ?? 'any'
    const config: XR8RunConfig = {
      canvas,
      webgl2: true,
      ownRunLoop: true,
      cameraConfig: { direction: 'environment' },
      allowedDevices,
    }
    run(config)
  }

  const switchContent = (content: ImageTargetContentType) => {
    setImageTargetContentType(content)
  }

  return { start, stop, switchContent }
}
