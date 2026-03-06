/**
 * 8th Wall 全域型別（選用）。
 * 實際 API 以 8th Wall 文件為準，此處僅作 IDE 提示用。
 */
declare global {
  interface Window {
    XR8?: {
      run: (config: object) => void
      loadChunk: (chunk: 'slam' | 'face') => Promise<void>
    }
    xrloaded?: () => void
  }
}

export {}
