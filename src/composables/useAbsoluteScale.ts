/**
 * 絕對尺度。需 loadChunk('slam')，啟用絕對尺度後放置與真實尺寸一致的 3D 物件。
 * 待實作：run 時啟用 Absolute Scale 相關設定。
 */
import { useXR8 } from './useXR8'
import type { XR8RunConfig } from './useXR8'

export function useAbsoluteScale() {
  const { loadChunk, run, whenReady, stop } = useXR8()

  const start = async (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    await whenReady()
    await loadChunk('slam')
    run({ canvas, cameraConfig: { direction: 'environment' } } as XR8RunConfig)
  }

  return { start, stop }
}
