/**
 * World Anchors：管理世界座標中的 3D 錨點，以及 XR8.XrController 提供的 reality（相機姿態）。
 * 目前簡化為：使用相機前方一段距離作為錨點位置。
 */

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface Quat {
  w: number
  x: number
  y: number
  z: number
}

export interface WorldAnchor {
  id: string
  position: Vec3
  rotation: Quat
}

interface RealityData {
  position?: Vec3
  rotation?: Quat
  intrinsics?: number[]
}

const anchors: WorldAnchor[] = []
let latestReality: RealityData | null = null
let anchorCounter = 0

export function createWorldAnchorsPipelineModule(): Record<string, unknown> {
  return {
    name: 'world-anchors',
    onUpdate({ processCpuResult }: { processCpuResult?: { reality?: RealityData } }) {
      const r = processCpuResult?.reality
      latestReality = r && typeof r === 'object' ? r : null
    },
  }
}

export function resetWorldAnchors(): void {
  anchors.length = 0
  anchorCounter = 0
}

export function getWorldAnchors(): WorldAnchor[] {
  return anchors.slice()
}

export function getLatestReality(): RealityData | null {
  return latestReality
}

/** 計算相機前方 direction（從 rotation 四元數推算） */
function getCameraForward(rotation: Quat | undefined): Vec3 {
  if (!rotation) {
    // 無 rotation 時，預設鏡頭朝 -Z
    return { x: 0, y: 0, z: -1 }
  }
  const { x, y, z, w } = rotation
  // 由四元數推導 forward 向量 (0,0,-1) 旋轉後的結果
  const fx = 2 * (x * z + w * y)
  const fy = 2 * (y * z - w * x)
  const fz = 1 - 2 * (x * x + y * y)
  return { x: fx, y: fy, z: -fz }
}

/** 以目前相機姿態在前方建立一個錨點（距離為 distance 公尺） */
export function addAnchorInFront(distance = 2): void {
  const r = latestReality
  const camPos = r?.position ?? { x: 0, y: 0, z: 0 }
  const camRot = r?.rotation ?? { w: 1, x: 0, y: 0, z: 0 }
  const forward = getCameraForward(r?.rotation)

  const pos: Vec3 = {
    x: camPos.x + forward.x * distance,
    y: camPos.y + forward.y * distance,
    z: camPos.z + forward.z * distance,
  }

  const id = `anchor-${anchorCounter++}`
  anchors.push({
    id,
    position: pos,
    rotation: camRot,
  })
}

/** 使用 XR8.XrController.hitTest 依螢幕座標建立錨點（優先命中地面 / 平面），x,y 為 0~1 範圍 */
export function addAnchorFromScreenPoint(x: number, y: number): boolean {
  const XR8 = window.XR8
  if (!XR8?.XrController || typeof XR8.XrController.hitTest !== 'function') {
    // 若無 hitTest，退而求其次：放在前方
    addAnchorInFront(2)
    return false
  }
  // 依官方建議優先使用地面/平面與特徵點
  const results =
    XR8.XrController.hitTest(x, y, ['DETECTED_SURFACE', 'ESTIMATED_SURFACE', 'FEATURE_POINT']) ?? []
  if (!results.length) return false
  const hit = results[0] as {
    position: Vec3
    rotation?: { x: number; y: number; z: number; w: number }
  }
  const id = `anchor-${anchorCounter++}`
  const rot = hit.rotation
    ? { w: rotFix(hit.rotation).w, x: hit.rotation.x, y: hit.rotation.y, z: hit.rotation.z }
    : { w: 1, x: 0, y: 0, z: 0 }
  anchors.push({
    id,
    position: { x: hit.position.x, y: hit.position.y, z: hit.position.z },
    rotation: rot,
  })
  return true
}

// 某些實作 rotation 可能 w 不在 0..1 範圍，這裡先保守處理
function rotFix(r: { x: number; y: number; z: number; w: number }): { w: number } {
  if (Number.isFinite(r.w)) return { w: r.w }
  return { w: 1 }
}

