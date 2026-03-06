/**
 * World / SLAM。需 loadChunk('slam')，再啟動 World 模組（平面偵測、點擊放置等）。
 * 這裡會掛上 XrController / GlTextureRenderer / world-anchors pipeline。
 */
import { useXR8 } from './useXR8'
import type { XR8RunConfig } from './useXR8'
import { createWorldAnchorsPipelineModule, addAnchorFromScreenPoint, resetWorldAnchors } from './worldAnchors'

export function useWorldEffects() {
  const { loadChunk, run, whenReady, stop } = useXR8()

  const start = async (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    await whenReady()
    await loadChunk('slam')

    const XR8 = window.XR8
    if (!XR8) return

    const modules: unknown[] = []
    if (XR8.XrController?.pipelineModule) modules.push(XR8.XrController.pipelineModule())
    if (XR8.GlTextureRenderer?.pipelineModule) modules.push(XR8.GlTextureRenderer.pipelineModule())
    modules.push(createWorldAnchorsPipelineModule())

    if (modules.length > 0 && XR8.addCameraPipelineModules) {
      XR8.addCameraPipelineModules(modules)
    }

    const allowedDevices = XR8.XrConfig?.device?.().ANY ?? 'any'
    const config: XR8RunConfig = {
      canvas,
      webgl2: true,
      ownRunLoop: true,
      cameraConfig: { direction: 'environment' },
      allowedDevices,
    }
    // 啟用 worldPoints / 絕對尺度，方便 hitTest 與真實高度
    if (XR8.XrController?.configure) {
      XR8.XrController.configure({ enableWorldPoints: true, scale: 'absolute' })
    }
    run(config)
  }

  const placeAnchorAtScreenPoint = (xNorm: number, yNorm: number): boolean => {
    return addAnchorFromScreenPoint(xNorm, yNorm)
  }

  return { start, stop, placeAnchorAtScreenPoint, resetWorldAnchors }
}
