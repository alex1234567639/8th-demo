/**
 * 圖卡辨識後疊加 3D／影片的 pipeline 模組。
 * 訂閱 reality.imagefound / imageupdated / imagelost，在圖卡上繪製立方體或影片平面。
 */

export type ImageTargetContentType = '3d' | 'video'

interface ImageTargetPose {
  name: string
  position: { x: number; y: number; z: number }
  rotation: { w: number; x: number; y: number; z: number }
  scale: number
  scaledWidth?: number
  scaledHeight?: number
}

const currentTargets = new Map<string, ImageTargetPose>()

declare global {
  interface Window {
    __imageTargetContentType?: ImageTargetContentType
    __imageTargetVideoEl?: HTMLVideoElement | null
  }
}

function onImageFound(detail: unknown): void {
  const d = detail as { name?: string; scaledWidth?: number; scaledHeight?: number; scale?: number }
  if (!d?.name) return
  const name = String(d.name)
  const isNew = !currentTargets.has(name)
  currentTargets.set(name, {
    name,
    position: { x: 0, y: 0, z: 0 },
    rotation: { w: 1, x: 0, y: 0, z: 0 },
    scale: typeof d.scale === 'number' ? d.scale : 1,
    scaledWidth: typeof d.scaledWidth === 'number' ? d.scaledWidth : undefined,
    scaledHeight: typeof d.scaledHeight === 'number' ? d.scaledHeight : undefined,
  })
  if (isNew && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('IMAGETARGET_FOUND', { detail: { name } }))
  }
}

function onImageUpdated(detail: unknown): void {
  onImageFound(detail)
}

function onImageLost(detail: unknown): void {
  const d = detail as { name?: string }
  if (!d?.name) return
  const name = String(d.name)
  if (currentTargets.delete(name) && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('IMAGETARGET_LOST', { detail: { name } }))
  }
}

/** 四元數轉 4x4 旋轉矩陣（column-major） */
export function createImageTargetOverlayPipelineModule(): Record<string, unknown> {
  return {
    name: 'imagetarget-overlay',
    listeners: [
      { event: 'reality.imagefound', process: onImageFound },
      { event: 'reality.imageupdated', process: onImageUpdated },
      { event: 'reality.imagelost', process: onImageLost },
    ],
    onRender() {
      // 不在 WebGL 上畫任何覆蓋內容，改由 Vue UI 顯示 3D 風格 overlay 卡片。
      return
    },
  }
}

export function setImageTargetContentType(type: ImageTargetContentType): void {
  window.__imageTargetContentType = type
}

export function setImageTargetVideoElement(el: HTMLVideoElement | null): void {
  if (typeof window !== 'undefined') window.__imageTargetVideoEl = el
}

export function getImageTargetCount(): number {
  return currentTargets.size
}

export function resetImageTargetsState(): void {
  currentTargets.clear()
}
