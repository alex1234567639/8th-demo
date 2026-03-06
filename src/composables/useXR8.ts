/**
 * 載入 8th Wall XR8、preload chunks，並提供啟動 XR 的通用流程。
 * 各範例頁在掛載時依需求呼叫 loadChunk('slam') 或 loadChunk('face')，再啟動對應模組。
 */

declare global {
  interface Window {
    XR8?: {
      run: (config: XR8RunConfig) => void
      loadChunk: (chunk: 'slam' | 'face') => Promise<void>
      /** 完全停止 session 並關閉相機；之後需再呼叫 run() 才能重新啟動 */
      stop?: () => void
      /** 僅暫停追蹤，相機仍保持開啟 */
      pause?: () => void
      addCameraPipelineModules?: (modules: unknown[]) => void
      XrController?: {
        pipelineModule: () => unknown
        configure: (opts: {
          disableWorldTracking?: boolean
          /** 自架專案：圖卡定義陣列（來自 Image Target Processor 的 JSON） */
          imageTargetData?: unknown[]
          /** 雲端專案：圖卡名稱陣列 */
          imageTargets?: string[]
          /** 啟用 worldPoints（命中特徵點 / 平面用） */
          enableWorldPoints?: boolean
          /** 設為 'absolute' 以獲得公尺為單位的世界座標 */
          scale?: 'responsive' | 'absolute'
        }) => void
        /** 將螢幕座標（0~1）轉成世界座標的 hit test API */
        hitTest?: (
          x: number,
          y: number,
          includedTypes?: string[]
        ) => Array<{
          position: { x: number; y: number; z: number }
          rotation?: { x: number; y: number; z: number; w: number }
          type: string
          distance: number
        }>
      }
      XrConfig?: { device?: () => { ANY?: unknown } }
      GlTextureRenderer?: { pipelineModule: () => unknown }
      FaceController?: {
        pipelineModule: () => unknown
        addEventListener?: (event: string, cb: (detail: unknown) => void) => void
        removeEventListener?: (event: string, cb: (detail: unknown) => void) => void
      }
    }
    xrloaded?: () => void
  }
}

export interface XR8RunConfig {
  canvas?: HTMLCanvasElement | null
  webgl2?: boolean
  ownRunLoop?: boolean
  cameraConfig?: { direction?: 'user' | 'environment' }
  pipelineModules?: unknown[]
  /** 設為 any 可在桌機開啟相機，否則預設僅手機/頭盔會建立 session（桌機會出現 No valid session manager） */
  allowedDevices?: unknown
}

export function useXR8() {
  const isReady = (): boolean => typeof window !== 'undefined' && !!window.XR8

  const whenReady = (timeoutMs = 8000): Promise<void> => {
    if (isReady()) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(t)
        resolve()
      }
      window.xrloaded = done
      window.addEventListener('xrloaded', done, { once: true })
      const t = setTimeout(() => {
        window.removeEventListener('xrloaded', done)
        reject(new Error('8th Wall 引擎載入逾時，請確認 public/lib/xrweb.js 已存在且路徑正確。'))
      }, timeoutMs)
    })
  }

  const loadChunk = async (chunk: 'slam' | 'face'): Promise<void> => {
    await whenReady()
    if (window.XR8?.loadChunk) {
      await window.XR8.loadChunk(chunk)
    }
  }

  const run = (config: XR8RunConfig): void => {
    if (!window.XR8?.run) {
      console.warn('XR8.run not available. Ensure /lib/xrweb.js is loaded.')
      return
    }
    window.XR8.run(config)
  }

  const stop = (): void => {
    if (typeof window === 'undefined' || !window.XR8) return
    // 優先使用 stop() 以關閉相機；若引擎無 stop 則 fallback 到 pause()
    if (typeof window.XR8.stop === 'function') {
      window.XR8.stop()
    } else if (typeof window.XR8.pause === 'function') {
      window.XR8.pause()
    }
  }

  return { isReady, whenReady, loadChunk, run, stop }
}
