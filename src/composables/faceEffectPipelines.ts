/**
 * 8th Wall 臉部特效自訂 pipeline 模組：
 * - 簡單濾鏡：全螢幕色調疊加（暖色／復古）
 * - 臉部貼紙：在鼻尖或臉頰繪製貼紙
 * - 虛擬頭飾：在額頭繪製頭飾
 *
 * 依賴 FaceController 的 FACE_UPDATED 事件與 processCpuResult，以及 onProcessGpu 的 GL 環境。
 */

export type FaceEffectType = 'filter' | 'sticker' | 'headwear'

interface FaceAttachmentPoint {
  position: { x: number; y: number; z: number }
}
interface FaceEventDetail {
  id: number
  transform: { position: unknown; rotation: unknown; scale: unknown }
  vertices?: Array<{ x: number; y: number; z: number }>
  attachmentPoints?: Record<string, FaceAttachmentPoint>
}

// 供 pipeline 與事件共用的臉部狀態（由事件或 processCpuResult 寫入）
const faceState = {
  hasFace: false,
  attachmentPoints: null as Record<string, FaceAttachmentPoint> | null,
  transform: null as FaceEventDetail['transform'] | null,
}

/** 正規化為 { position: { x,y,z } }；支援已是 position 或直接 { x,y,z } */
function normalizeAttachmentPoints(raw: Record<string, unknown>): Record<string, FaceAttachmentPoint> | null {
  const out: Record<string, FaceAttachmentPoint> = {}
  for (const key of Object.keys(raw)) {
    const val = raw[key]
    if (!val || typeof val !== 'object') continue
    const o = val as Record<string, unknown>
    const pos = (o.position ?? o) as { x?: number; y?: number; z?: number }
    if (typeof pos.x === 'number' || typeof pos.y === 'number' || typeof pos.z === 'number') {
      out[key] = { position: { x: Number(pos.x) || 0, y: Number(pos.y) || 0, z: Number(pos.z) || 0 } }
    }
  }
  return Object.keys(out).length > 0 ? out : null
}

/** 從單一物件（如 facecontroller）取出臉部資料，成功回傳 true */
function tryExtractFaceFromValue(v: Record<string, unknown>): boolean {
  const faces = v.faces as Array<Record<string, unknown>> | undefined
  const first = faces?.[0] ?? v
  const rawPts = (first.attachmentPoints ?? v.attachmentPoints ?? first.landmarks ?? v.landmarks) as Record<string, unknown> | undefined
  const pts = rawPts && typeof rawPts === 'object' && !Array.isArray(rawPts) ? normalizeAttachmentPoints(rawPts) : null
  const transform = (first.transform ?? v.transform) as FaceEventDetail['transform'] | undefined
  const vertices = (first.vertices ?? v.vertices ?? first.mesh ?? v.mesh) as Array<{ x: number; y: number; z: number }> | undefined
  const hasPoints = pts && Object.keys(pts).length > 0
  const hasVertices = Array.isArray(vertices) && vertices.length > 0
  if (!hasPoints && !hasVertices) return false
  faceState.hasFace = true
  faceState.attachmentPoints = hasPoints ? pts : null
  faceState.transform = (transform && typeof transform === 'object') ? transform : null
  if (hasVertices && !hasPoints) {
    faceState.attachmentPoints = verticesToFakeAttachmentPoints(vertices)
  }
  return true
}

/** 從 XR8.FaceController 直接讀取臉部（pipeline 回傳 undefined 時的 fallback） */
function readFromFaceControllerAPI(): boolean {
  const fc = window.XR8?.FaceController as Record<string, unknown> | undefined
  if (!fc || typeof fc !== 'object') return false
  const getFirst = (): Record<string, unknown> | undefined => {
    const faces = fc.faces as Array<Record<string, unknown>> | undefined
    if (faces?.[0]) return faces[0]
    if (fc.currentFace) return fc.currentFace as Record<string, unknown>
    if (fc.lastFace) return fc.lastFace as Record<string, unknown>
    if (fc.face) return fc.face as Record<string, unknown>
    const res = fc.result as { faces?: Array<Record<string, unknown>> } | undefined
    if (res?.faces?.[0]) return res.faces[0]
    if (typeof fc.getCurrentFace === 'function') {
      const r = (fc.getCurrentFace as () => unknown)()
      return r as Record<string, unknown> | undefined
    }
    if (typeof fc.getFaces === 'function') {
      const arr = (fc.getFaces as () => unknown[])()
      return arr?.[0] as Record<string, unknown> | undefined
    }
    return undefined
  }
  const first = getFirst()
  return !!(first && typeof first === 'object' && tryExtractFaceFromValue(first))
}

/** 從 pipeline 的 processGpuResult 或 processCpuResult 取出臉部資料並寫入 faceState */
function updateFaceStateFromPipeline(
  result: Record<string, unknown> | undefined,
  _source?: 'processGpuResult' | 'processCpuResult' | 'frameStartResult'
): void {
  if (!result || typeof result !== 'object') return
  const fc = result.facecontroller as Record<string, unknown> | undefined
  if (fc && typeof fc === 'object' && tryExtractFaceFromValue(fc)) return
  for (const key of Object.keys(result)) {
    if (key === 'facecontroller') continue
    const val = result[key]
    if (!val || typeof val !== 'object') continue
    if (tryExtractFaceFromValue(val as Record<string, unknown>)) return
  }
  if (readFromFaceControllerAPI()) return
  faceState.hasFace = false
  faceState.attachmentPoints = null
  faceState.transform = null
}

/** 從 face mesh vertices 推算近似鼻尖／額頭位置（無 attachmentPoints 時使用） */
function verticesToFakeAttachmentPoints(vertices: Array<{ x: number; y: number; z: number }>): Record<string, FaceAttachmentPoint> {
  if (vertices.length === 0) return {}
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = -Infinity
  for (const v of vertices) {
    minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x)
    minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y)
    maxZ = Math.max(maxZ, v.z)
  }
  const cx = (minX + maxX) / 2
  const midY = (minY + maxY) / 2
  return {
    noseTip: { position: { x: cx, y: midY * 0.6, z: maxZ } },
    forehead: { position: { x: cx, y: maxY * 0.85, z: maxZ } },
  }
}

declare global {
  interface Window {
    __faceEffectType?: FaceEffectType
  }
}

/** 供 Vue 讀取：目前是否有偵測到臉部 */
export function getFaceState(): { hasFace: boolean } {
  return { hasFace: faceState.hasFace }
}

function applyFaceDetail(detail: FaceEventDetail | Record<string, unknown>): void {
  const d = detail as FaceEventDetail & Record<string, unknown>
  const pts = d.attachmentPoints as Record<string, unknown> | undefined
  const normalized = pts && typeof pts === 'object' && !Array.isArray(pts) ? normalizeAttachmentPoints(pts) : null
  const vertices = d.vertices as Array<{ x: number; y: number; z: number }> | undefined
  const hasPts = normalized && Object.keys(normalized).length > 0
  const hasVerts = Array.isArray(vertices) && vertices.length > 0
  faceState.hasFace = !!hasPts || !!hasVerts
  faceState.attachmentPoints = hasPts ? normalized : hasVerts ? verticesToFakeAttachmentPoints(vertices) : null
  faceState.transform = (d.transform ?? null) as FaceEventDetail['transform'] | null
}

function subscribeFaceUpdates(): void {
  const onFound = (detail: FaceEventDetail | Record<string, unknown>) => {
    applyFaceDetail(detail)
  }
  const onLost = () => {
    faceState.hasFace = false
    faceState.attachmentPoints = null
    faceState.transform = null
  }

  const fc = window.XR8?.FaceController as { addEventListener?: (e: string, cb: (d: unknown) => void) => void } | undefined
  if (fc?.addEventListener) {
    fc.addEventListener('FACE_FOUND', (d: unknown) => onFound(d as FaceEventDetail | Record<string, unknown>))
    fc.addEventListener('FACE_UPDATED', (d: unknown) => onFound(d as FaceEventDetail | Record<string, unknown>))
    fc.addEventListener('FACE_LOST', onLost)
  }

  const win = typeof window !== 'undefined' ? window : null
  if (win) {
    win.addEventListener('FACE_FOUND', ((e: CustomEvent) => { if (e.detail) onFound(e.detail) }) as EventListener)
    win.addEventListener('FACE_UPDATED', ((e: CustomEvent) => { if (e.detail) onFound(e.detail) }) as EventListener)
    win.addEventListener('FACE_LOST', (() => onLost()) as EventListener)
  }
}

// 將臉部空間的點轉成 NDC（-1～1），簡化：以臉部座標縮放後置中
function faceToNDC(
  point: { x: number; y: number; z: number },
  _transform: FaceEventDetail['transform'] | null
): { x: number; y: number } {
  const scale = 2.5
  return {
    x: point.x * scale,
    y: -point.y * scale,
  }
}

/** 簡單濾鏡：全螢幕暖色／復古色調疊加 */
export function createFilterPipelineModule(): Record<string, unknown> {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  let program: WebGLProgram | null = null
  let lastCtx: WebGLRenderingContext | WebGL2RenderingContext | null = null

  return {
    name: 'faceeffect-filter',
    onProcessGpu({ frameStartResult }: { frameStartResult?: { GLctx?: WebGLRenderingContext } }) {
      const ctx = frameStartResult?.GLctx
      if (!ctx || ctx === lastCtx) return
      lastCtx = ctx
      gl = ctx
      const vs = ctx.createShader(ctx.VERTEX_SHADER)!
      ctx.shaderSource(
        vs,
        'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);gl_PointSize=1.;}'
      )
      ctx.compileShader(vs)
      const fs = ctx.createShader(ctx.FRAGMENT_SHADER)!
      ctx.shaderSource(
        fs,
        'precision mediump float;void main(){gl_FragColor=vec4(1.,0.92,0.8,0.12);}'
      )
      ctx.compileShader(fs)
      program = ctx.createProgram()!
      ctx.attachShader(program, vs)
      ctx.attachShader(program, fs)
      ctx.linkProgram(program)
    },
    onRender() {
      if (!gl || !program || window.__faceEffectType !== 'filter') return
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(program)
      const loc = gl.getAttribLocation(program, 'p')
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.disableVertexAttribArray(loc)
      gl.disable(gl.BLEND)
    },
  }
}

/** 臉部貼紙：在鼻尖或臉頰畫圓形貼紙 */
export function createStickerPipelineModule(): Record<string, unknown> {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  let program: WebGLProgram | null = null
  let lastCtx: WebGLRenderingContext | WebGL2RenderingContext | null = null

  const tryFrame = (frame: Record<string, unknown> | undefined) => {
    if (frame && typeof frame === 'object') updateFaceStateFromPipeline(frame, 'frameStartResult')
  }

  return {
    name: 'faceeffect-sticker',
    onProcessCpu({ processGpuResult, frameStartResult }: { processGpuResult?: Record<string, unknown>; frameStartResult?: Record<string, unknown> }) {
      updateFaceStateFromPipeline(processGpuResult, 'processGpuResult')
      tryFrame(frameStartResult)
    },
    onUpdate({ processCpuResult, frameStartResult }: { processCpuResult?: Record<string, unknown>; frameStartResult?: Record<string, unknown> }) {
      updateFaceStateFromPipeline(processCpuResult, 'processCpuResult')
      tryFrame(frameStartResult)
    },
    onProcessGpu({ frameStartResult }: { frameStartResult?: Record<string, unknown> & { GLctx?: WebGLRenderingContext } }) {
      tryFrame(frameStartResult)
      const ctx = frameStartResult?.GLctx
      if (!ctx || ctx === lastCtx) return
      lastCtx = ctx
      gl = ctx
      const vs = ctx.createShader(ctx.VERTEX_SHADER)!
      ctx.shaderSource(
        vs,
        'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'
      )
      ctx.compileShader(vs)
      const fs = ctx.createShader(ctx.FRAGMENT_SHADER)!
      ctx.shaderSource(
        fs,
        'precision mediump float;varying vec2 v;uniform vec2 uCenter;void main(){float d=length(v-uCenter);float r=smoothstep(0.2,0.15,d);gl_FragColor=vec4(1.,0.35,0.45,r*0.95);}'
      )
      ctx.compileShader(fs)
      program = ctx.createProgram()!
      ctx.attachShader(program, vs)
      ctx.attachShader(program, fs)
      ctx.linkProgram(program)
    },
    onRender() {
      if (!gl || !program || window.__faceEffectType !== 'sticker') return
      if (!faceState.hasFace) return
      const pts = faceState.attachmentPoints
      const ptsAny = pts as Record<string, FaceAttachmentPoint> | undefined
      const pos =
        ptsAny?.['noseTip']?.position ??
        ptsAny?.['noseBridge']?.position ??
        ptsAny?.['NOSE_TIP']?.position ??
        ptsAny?.['leftCheek']?.position ??
        ptsAny?.['chin']?.position
      if (!pos) return
      const { x: cx, y: cy } = faceToNDC(pos, faceState.transform)
      const s = 0.2
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(program)
      const uCenter = gl.getUniformLocation(program, 'uCenter')
      if (uCenter) gl.uniform2f(uCenter, cx, cy)
      const loc = gl.getAttribLocation(program, 'p')
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      const verts = [cx - s, cy - s, cx + s, cy - s, cx - s, cy + s, cx + s, cy + s]
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.disableVertexAttribArray(loc)
      gl.disable(gl.BLEND)
    },
  }
}

/** 虛擬頭飾：在額頭畫一個簡易頭飾形狀 */
export function createHeadwearPipelineModule(): Record<string, unknown> {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  let program: WebGLProgram | null = null
  let lastCtx: WebGLRenderingContext | WebGL2RenderingContext | null = null

  return {
    name: 'faceeffect-headwear',
    onProcessCpu({ processGpuResult }: { processGpuResult?: Record<string, unknown> }) {
      updateFaceStateFromPipeline(processGpuResult, 'processGpuResult')
    },
    onUpdate({ processCpuResult }: { processCpuResult?: Record<string, unknown> }) {
      updateFaceStateFromPipeline(processCpuResult, 'processCpuResult')
    },
    onProcessGpu({ frameStartResult }: { frameStartResult?: { GLctx?: WebGLRenderingContext } }) {
      const ctx = frameStartResult?.GLctx
      if (!ctx || ctx === lastCtx) return
      lastCtx = ctx
      gl = ctx
      const vs = ctx.createShader(ctx.VERTEX_SHADER)!
      ctx.shaderSource(
        vs,
        'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'
      )
      ctx.compileShader(vs)
      const fs = ctx.createShader(ctx.FRAGMENT_SHADER)!
      ctx.shaderSource(
        fs,
        'precision mediump float;void main(){gl_FragColor=vec4(0.95,0.85,0.2,0.92);}'
      )
      ctx.compileShader(fs)
      program = ctx.createProgram()!
      ctx.attachShader(program, vs)
      ctx.attachShader(program, fs)
      ctx.linkProgram(program)
    },
    onRender() {
      if (!gl || !program || window.__faceEffectType !== 'headwear') return
      const pts = faceState.attachmentPoints
      const ptsAny = pts as Record<string, FaceAttachmentPoint> | undefined
      const pos = pts?.forehead?.position ?? ptsAny?.['forehead']?.position ?? ptsAny?.['FOREHEAD']?.position
      if (!pos || !faceState.hasFace) return
      const { x, y } = faceToNDC(pos, faceState.transform)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(program)
      const loc = gl.getAttribLocation(program, 'p')
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      const w = 0.22
      const h = 0.18
      const verts = [x - w, y, x + w, y, x - w, y + h, x + w, y + h]
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.disableVertexAttribArray(loc)
      gl.disable(gl.BLEND)
    },
  }
}

export function initFaceEffectPipelines(): void {
  subscribeFaceUpdates()
}

export function setFaceEffectType(type: FaceEffectType): void {
  window.__faceEffectType = type
}
