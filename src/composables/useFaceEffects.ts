/**
 * 臉部追蹤 / 濾鏡。需先取得相機權限、loadChunk('face')，再啟動 XR。
 * 可選 effect：'filter' | 'sticker' | 'headwear' 切換三種範例特效。
 */
import { useXR8 } from './useXR8'
import type { XR8RunConfig } from './useXR8'
import {
  initFaceEffectPipelines,
  setFaceEffectType,
  createFilterPipelineModule,
  createStickerPipelineModule,
  createHeadwearPipelineModule,
  type FaceEffectType,
} from './faceEffectPipelines'

export type { FaceEffectType }

// 避免重複將相同的 pipeline modules 一直加進 XR8（離開頁面再回來時只需重跑 run 即可）
let basePipelinesAdded = false
let facePipelinesAdded = false

/** 先請求相機權限，避免 8th Wall 啟動後無畫面或靜默失敗 */
async function requestCameraPermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('此瀏覽器不支援相機，請使用 HTTPS 或 localhost。')
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
  })
  stream.getTracks().forEach((t) => t.stop())
}

export function useFaceEffects() {
  const { loadChunk, run, whenReady, stop } = useXR8()

  const start = async (canvas: HTMLCanvasElement | null, options?: { effect?: FaceEffectType }) => {
    if (!canvas) return
    const effect: FaceEffectType = options?.effect ?? 'filter'
    setFaceEffectType(effect)

    await requestCameraPermission()
    await whenReady()

    const XR8 = window.XR8
    if (!XR8) return

    if (!basePipelinesAdded) {
      const baseModules: unknown[] = []
      if (XR8.XrController?.pipelineModule) baseModules.push(XR8.XrController.pipelineModule())
      if (XR8.GlTextureRenderer?.pipelineModule) baseModules.push(XR8.GlTextureRenderer.pipelineModule())
      if (baseModules.length > 0 && XR8.addCameraPipelineModules) {
        XR8.addCameraPipelineModules(baseModules)
      }
      basePipelinesAdded = true
    }
    if (XR8.XrController?.configure) {
      XR8.XrController.configure({ disableWorldTracking: true })
    }

    await loadChunk('face')
    const fc = XR8.FaceController as { configure?: (opts: Record<string, unknown>) => void } | undefined
    if (fc?.configure) {
      try {
        fc.configure({})
      } catch {
        // 忽略 configure 參數錯誤
      }
    }
    initFaceEffectPipelines()

    if (!facePipelinesAdded && XR8.FaceController?.pipelineModule && XR8.addCameraPipelineModules) {
      XR8.addCameraPipelineModules([XR8.FaceController.pipelineModule()])
      XR8.addCameraPipelineModules([
        createFilterPipelineModule(),
        createStickerPipelineModule(),
        createHeadwearPipelineModule(),
      ])
      facePipelinesAdded = true
    }

    const w = window.innerWidth
    const h = window.innerHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }

    // 桌機預設被視為不相容，會出現 "No valid session manager"；設 allowedDevices 為 any 即可在桌機開啟
    const allowedDevices = XR8.XrConfig?.device?.().ANY ?? 'any'
    const config: XR8RunConfig = {
      canvas,
      webgl2: true,
      ownRunLoop: true,
      cameraConfig: { direction: 'user' },
      allowedDevices,
    }
    run(config)
  }

  const switchEffect = (effect: FaceEffectType) => {
    setFaceEffectType(effect)
  }

  return { start, stop, switchEffect }
}
