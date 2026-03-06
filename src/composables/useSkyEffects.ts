/**
 * 天空特效。需 loadChunk('slam')，相機對天空時替換或疊加天空紋理。
 * 待實作：與 8th Wall Sky 模組 API 對接。
 */
import { useXR8 } from './useXR8'
import type { XR8RunConfig } from './useXR8'

export function useSkyEffects() {
  const { loadChunk, run, whenReady, stop } = useXR8()

  const start = async (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    await whenReady()
    await loadChunk('slam')
    run({ canvas, cameraConfig: { direction: 'environment' } } as XR8RunConfig)
  }

  return { start, stop }
}
