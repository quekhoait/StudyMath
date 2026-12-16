'use client'

import React, { useState, useRef, useMemo } from 'react'
import { RotateCcw, Download, Copy, Tag, Ruler, Sparkles, Upload, Loader2, Box, Shapes } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'
import { hasKeyForProvider } from '@/components/ai/AiProviderSelector'
import { useMathKeyboard } from './MathKeyboardContext'

export type GeometryDimension = '3d' | '2d'

export type Shape3DId =
  | 'pyramid4'
  | 'tetrahedron'
  | 'prism3'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'sphere'

export type Shape2DId =
  | 'triangle_right'
  | 'triangle_acute'
  | 'circle_tangent'
  | 'trapezoid'
  | 'parallelogram'
  | 'oxy_parabola'

export type AnyShapeId = Shape3DId | Shape2DId

interface Point3D {
  x: number
  y: number
  z: number
  label?: string
}

interface ProjectedPoint {
  x: number
  y: number
  z: number
  label?: string
}

interface ShapeConfig {
  id: AnyShapeId
  dim: GeometryDimension
  name: string
  shortName: string
  notationLatex: string
  formulaLatex: string
  formulaLabel: string
}

const SHAPES_3D: ShapeConfig[] = [
  {
    id: 'pyramid4',
    dim: '3d',
    name: 'Hình chóp tứ giác đều',
    shortName: 'Chóp 4 cạnh',
    notationLatex: 'S.ABCD \\text{ có } SO \\perp (ABCD)',
    formulaLatex: 'V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h',
    formulaLabel: 'V chóp',
  },
  {
    id: 'tetrahedron',
    dim: '3d',
    name: 'Hình chóp tam giác (Tứ diện)',
    shortName: 'Chóp 3 cạnh',
    notationLatex: 'S.ABC \\text{ có } SH \\perp (ABC)',
    formulaLatex: 'V = \\frac{1}{3} S_{\\triangle ABC} \\cdot h',
    formulaLabel: 'V tứ diện',
  },
  {
    id: 'prism3',
    dim: '3d',
    name: 'Lăng trụ đứng tam giác',
    shortName: 'Lăng trụ',
    notationLatex: "ABC.A'B'C'",
    formulaLatex: 'V = S_{\\text{đáy}} \\cdot h, \\; S_{xq} = 2p \\cdot h',
    formulaLabel: 'V, Sxq',
  },
  {
    id: 'cuboid',
    dim: '3d',
    name: 'Hình hộp chữ nhật / Lập phương',
    shortName: 'Hình hộp',
    notationLatex: "ABCD.A'B'C'D'",
    formulaLatex: 'V = a \\cdot b \\cdot c, \\; S_{tp} = 2(ab + bc + ca)',
    formulaLabel: 'V, Stp',
  },
  {
    id: 'cylinder',
    dim: '3d',
    name: 'Hình trụ',
    shortName: 'Hình trụ',
    notationLatex: '\\text{Hình trụ bán kính } R, \\text{ chiều cao } h',
    formulaLatex: 'S_{xq} = 2\\pi R h, \\; V = \\pi R^2 h',
    formulaLabel: 'Sxq, V trụ',
  },
  {
    id: 'cone',
    dim: '3d',
    name: 'Hình nón',
    shortName: 'Hình nón',
    notationLatex: '\\text{Hình nón đỉnh } S, \\text{ bán kính } R, \\text{ đường sinh } l',
    formulaLatex: 'S_{xq} = \\pi R l, \\; V = \\frac{1}{3}\\pi R^2 h',
    formulaLabel: 'Sxq, V nón',
  },
  {
    id: 'sphere',
    dim: '3d',
    name: 'Hình cầu',
    shortName: 'Hình cầu',
    notationLatex: '\\text{Mặt cầu } (O; R)',
    formulaLatex: 'S = 4\\pi R^2, \\; V = \\frac{4}{3}\\pi R^3',
    formulaLabel: 'S, V cầu',
  },
]

const SHAPES_2D: ShapeConfig[] = [
  {
    id: 'triangle_right',
    dim: '2d',
    name: 'Tam giác vuông & đường cao',
    shortName: 'Δ Vuông',
    notationLatex: '\\triangle ABC \\text{ vuông tại } A, \\; AH \\perp BC',
    formulaLatex: 'AB^2 + AC^2 = BC^2, \\; \\frac{1}{AH^2} = \\frac{1}{AB^2} + \\frac{1}{AC^2}',
    formulaLabel: 'Pytago & h',
  },
  {
    id: 'triangle_acute',
    dim: '2d',
    name: 'Tam giác thường & đường cao',
    shortName: 'Δ Thường',
    notationLatex: '\\triangle ABC, \\; AH \\perp BC',
    formulaLatex: 'S_{\\triangle ABC} = \\frac{1}{2} BC \\cdot AH',
    formulaLabel: 'S tam giác',
  },
  {
    id: 'circle_tangent',
    dim: '2d',
    name: 'Đường tròn & Tiếp tuyến',
    shortName: 'Đường tròn',
    notationLatex: '\\text{Đường tròn } (O; R), \\text{ tiếp tuyến } MA',
    formulaLatex: 'C = 2\\pi R, \\; S = \\pi R^2',
    formulaLabel: 'C, S tròn',
  },
  {
    id: 'trapezoid',
    dim: '2d',
    name: 'Hình thang',
    shortName: 'Hình thang',
    notationLatex: '\\text{Hình thang } ABCD \\; (AB \\parallel CD)',
    formulaLatex: 'S = \\frac{(a + b) \\cdot h}{2}',
    formulaLabel: 'S thang',
  },
  {
    id: 'parallelogram',
    dim: '2d',
    name: 'Hình bình hành / Chữ nhật',
    shortName: 'Hình BH/CN',
    notationLatex: '\\text{Hình bình hành } ABCD',
    formulaLatex: 'S = a \\cdot h',
    formulaLabel: 'S hbh',
  },
  {
    id: 'oxy_parabola',
    dim: '2d',
    name: 'Hệ trục Oxy & Parabol',
    shortName: 'Đồ thị Oxy',
    notationLatex: '(P): y = ax^2 \\text{ và } (d): y = mx + n',
    formulaLatex: 'y = ax^2 \\; (a \\neq 0)',
    formulaLabel: 'PT (P)',
  },
]

interface SpatialGeometry3DProps {
  onInsertLatex: (latex: string) => void
}

function projectPoint(
  p: Point3D,
  yawDeg: number,
  pitchDeg: number,
  cx: number,
  cy: number,
  scaleFactor = 50
): ProjectedPoint {
  const yaw = (yawDeg * Math.PI) / 180
  const pitch = (pitchDeg * Math.PI) / 180

  const x1 = p.x * Math.cos(yaw) + p.z * Math.sin(yaw)
  const z1 = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw)
  const y1 = p.y

  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch)
  const x2 = x1

  const fov = 9
  const perspective = fov / (fov + z2)
  return {
    x: cx + x2 * scaleFactor * perspective,
    y: cy - y2 * scaleFactor * perspective,
    z: z2,
    label: p.label,
  }
}

function parseGeometryDescription(raw: string): {
  dim: GeometryDimension
  shape: AnyShapeId
  customLabels?: string[]
  note?: string
} {
  const txt = raw.trim()
  const lower = txt.toLowerCase()

  // Trích xuất chú thích kích thước (vd: R=3, h=4, a=5)
  const dimMatches = txt.match(/\b([Rrahbc])\s*=\s*\d+(?:[.,]\d+)?/g)
  const note = dimMatches ? dimMatches.join(', ') : undefined

  // Nhận diện tên đỉnh dạng S.ABCD hoặc ABC.A'B'C' hoặc tam giác MNP
  let customLabels: string[] | undefined
  const pyramidMatch = txt.match(/([A-Z])\s*\.\s*([A-Z]{3,4})/)
  if (pyramidMatch) {
    customLabels = [pyramidMatch[1], ...pyramidMatch[2].split('')]
  } else {
    const polyMatch = txt.match(/(?:tam\s+giác|tứ\s+giác|hình\s+thang|hình\s+bình\s+hành|hình\s+vuông|hình\s+chữ\s+nhật)\s+([A-Z]{3,4})/i)
    if (polyMatch) {
      customLabels = polyMatch[1].toUpperCase().split('')
    }
  }

  // Ưu tiên khớp hình 3D
  if (/(hình\s*cầu|mặt\s*cầu|cầu\s*\()/.test(lower)) {
    return { dim: '3d', shape: 'sphere', note }
  }
  if (/(hình\s*nón|khối\s*nón)/.test(lower)) {
    return { dim: '3d', shape: 'cone', note }
  }
  if (/(hình\s*trụ|khối\s*trụ)/.test(lower)) {
    return { dim: '3d', shape: 'cylinder', note }
  }
  if (/(lăng\s*trụ)/.test(lower)) {
    return { dim: '3d', shape: 'prism3', note }
  }
  if (/(hình\s*hộp|lập\s*phương)/.test(lower)) {
    return { dim: '3d', shape: 'cuboid', note }
  }
  if (/(tứ\s*diện|chóp\s*tam\s*giác|chóp\s*[a-z]\s*\.\s*[a-z]{3}\b)/.test(lower)) {
    return { dim: '3d', shape: 'tetrahedron', customLabels, note }
  }
  if (/(hình\s*chóp|chóp\s*tứ\s*giác|chóp\s*đều|chóp\s*[a-z]\s*\.\s*[a-z]{4}\b)/.test(lower)) {
    return { dim: '3d', shape: 'pyramid4', customLabels, note }
  }

  // Khớp hình 2D
  if (/(parabol|đồ\s*thị|hệ\s*trục|oxy|hàm\s*số)/.test(lower)) {
    return { dim: '2d', shape: 'oxy_parabola', note }
  }
  if (/(đường\s*tròn|tiếp\s*tuyến|dây\s*cung|cung\s*tròn)/.test(lower)) {
    return { dim: '2d', shape: 'circle_tangent', note }
  }
  if (/(hình\s*thang)/.test(lower)) {
    return { dim: '2d', shape: 'trapezoid', customLabels, note }
  }
  if (/(hình\s*bình\s*hành|hình\s*chữ\s*nhật|hình\s*vuông|hình\s*thoi)/.test(lower)) {
    return { dim: '2d', shape: 'parallelogram', customLabels, note }
  }
  if (/(tam\s*giác\s*vuông|vuông\s*tại)/.test(lower)) {
    return { dim: '2d', shape: 'triangle_right', customLabels, note }
  }
  if (/(tam\s*giác)/.test(lower)) {
    return { dim: '2d', shape: 'triangle_acute', customLabels, note }
  }

  // Mặc định nếu không khớp rõ từ khóa: chọn theo số đỉnh hoặc giữ 2D/3D
  if (customLabels && customLabels.length === 3) {
    return { dim: '2d', shape: 'triangle_right', customLabels, note }
  }
  return { dim: '3d', shape: 'pyramid4', customLabels, note }
}

export function SpatialGeometry3D({ onInsertLatex }: SpatialGeometry3DProps) {
  const { hasImageTarget, importImageToTarget } = useMathKeyboard()
  const user = useAuthStore((s) => s.user)
  const provider = user?.ai_provider ?? 'gemini'

  const hasApiKey = hasKeyForProvider(user, provider)

  const [dim, setDim] = useState<GeometryDimension>('3d')
  const [shape, setShape] = useState<AnyShapeId>('pyramid4')
  const [yaw, setYaw] = useState<number>(-28)
  const [pitch, setPitch] = useState<number>(20)
  const [showLabels, setShowLabels] = useState(true)
  const [showHeight, setShowHeight] = useState(true)
  const [promptText, setPromptText] = useState('')
  const [customLabels, setCustomLabels] = useState<string[] | undefined>(undefined)
  const [dimensionNote, setDimensionNote] = useState<string | undefined>(undefined)
  const [isImporting, setIsImporting] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasDrawnFromPrompt, setHasDrawnFromPrompt] = useState(false)
  const [aiSvgInner, setAiSvgInner] = useState<string | null>(null)
  const [aiTitle, setAiTitle] = useState<string | null>(null)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; startYaw: number; startPitch: number }>({
    active: false,
    startX: 0,
    startY: 0,
    startYaw: -28,
    startPitch: 20,
  })

  const activeList = dim === '3d' ? SHAPES_3D : SHAPES_2D
  const activeConfig = activeList.find((s) => s.id === shape) || activeList[0]

  const width = 360
  const height = 165
  const cx = width / 2
  const cy = height / 2 + 4

  const handleSwitchDim = (nextDim: GeometryDimension) => {
    setDim(nextDim)
    setCustomLabels(undefined)
    if (nextDim === '3d' && !SHAPES_3D.some((s) => s.id === shape)) {
      setShape('pyramid4')
    } else if (nextDim === '2d' && !SHAPES_2D.some((s) => s.id === shape)) {
      setShape('triangle_right')
    }
  }

  const handleDrawFromPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!hasApiKey) {
      toast.warning('Vui lòng cấu hình API Key trong Hồ sơ để dùng tính năng vẽ hình từ mô tả.')
      return
    }
    if (!promptText.trim()) {
      toast.warning('Nhập mô tả hình cần vẽ (ví dụ: Chóp S.ABCD đường cao SO hoặc Tam giác ABC vuông tại A)')
      return
    }

    setIsGenerating(true)
    try {
      const res = await apiClient.post('/ai/generate-geometry', {
        description: promptText.trim(),
      }, { timeout: 70000 })
      const spec = res.data?.data
      if (spec?.shape && (spec?.dim === '2d' || spec?.dim === '3d')) {
        setDim(spec.dim)
        setShape(spec.shape)
        setCustomLabels(Array.isArray(spec.customLabels) ? spec.customLabels : undefined)
        setDimensionNote(spec.note || undefined)
        setShowHeight(Boolean(spec.showHeight ?? true))
        setShowLabels(true)
        setAiSvgInner(spec.svgInner || null)
        setAiTitle(spec.title || null)
        setHasDrawnFromPrompt(true)
        toast.success(
          `AI đã dựng hình: ${spec.title || [...SHAPES_3D, ...SHAPES_2D].find((s) => s.id === spec.shape)?.name}`
        )
        return
      }
      throw new Error('Dữ liệu AI không hợp lệ')
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message
      const parsed = parseGeometryDescription(promptText)
      setDim(parsed.dim)
      setShape(parsed.shape)
      setCustomLabels(parsed.customLabels)
      setDimensionNote(parsed.note)
      setShowHeight(true)
      setShowLabels(true)
      setAiSvgInner(null)
      setAiTitle(null)
      setHasDrawnFromPrompt(true)
      if (serverMsg) {
        toast.warning(`${serverMsg} (Đã dựng hình dự phòng theo từ khóa)`)
      } else {
        toast.success(`Đã dựng hình: ${[...SHAPES_3D, ...SHAPES_2D].find((s) => s.id === parsed.shape)?.name}`)
      }
    } finally {
      setIsGenerating(false)
    }
  }

  // Tính toán toàn bộ hình chiếu 2D / 3D
  const geometryData = useMemo(() => {
    const p = (pt: Point3D) => projectPoint(pt, yaw, pitch, cx, cy)

    const solidEdges: Array<{ a: ProjectedPoint; b: ProjectedPoint }> = []
    const dashedEdges: Array<{ a: ProjectedPoint; b: ProjectedPoint }> = []
    const heightEdges: Array<{ a: ProjectedPoint; b: ProjectedPoint }> = []
    const labels: Array<{ x: number; y: number; text: string; dy?: number; dx?: number }> = []
    const circles: Array<{ cx: number; cy: number; r: number }> = []
    const paths: Array<{ d: string; dashed?: boolean; color?: string }> = []
    const rightAngles: Array<{ d: string }> = []

    const addRightAngleMark = (vx: number, vy: number, ax: number, ay: number, bx: number, by: number, size = 8) => {
      const lenA = Math.hypot(ax - vx, ay - vy) || 1
      const lenB = Math.hypot(bx - vx, by - vy) || 1
      const ux = ((ax - vx) / lenA) * size
      const uy = ((ay - vx * 0 - vy) / lenA) * size
      const vx2 = ((bx - vx) / lenB) * size
      const vy2 = ((by - vy) / lenB) * size
      rightAngles.push({
        d: `M${(vx + ux).toFixed(1)},${(vy + uy).toFixed(1)} L${(vx + ux + vx2).toFixed(1)},${(vy + uy + vy2).toFixed(1)} L${(vx + vx2).toFixed(1)},${(vy + vy2).toFixed(1)}`,
      })
    }

    const lblAt = (idx: number, fallback: string) =>
      customLabels && customLabels[idx] ? customLabels[idx] : fallback

    // ==================== CHẾ ĐỘ 2D ====================
    if (dim === '2d') {
      if (shape === 'triangle_right') {
        const A = { x: 115, y: 128, z: 0 }
        const B = { x: 115, y: 26, z: 0 }
        const C = { x: 265, y: 128, z: 0 }
        solidEdges.push({ a: A, b: B }, { a: B, b: C }, { a: C, b: A })
        addRightAngleMark(A.x, A.y, B.x, B.y, C.x, C.y)
        labels.push(
          { x: A.x, y: A.y, text: lblAt(0, 'A'), dx: -14, dy: 10 },
          { x: B.x, y: B.y, text: lblAt(1, 'B'), dx: -14, dy: 2 },
          { x: C.x, y: C.y, text: lblAt(2, 'C'), dx: 6, dy: 10 }
        )
        if (showHeight) {
          // Chân đường cao H từ A xuống BC
          const dx = C.x - B.x
          const dy = C.y - B.y
          const t = ((A.x - B.x) * dx + (A.y - B.y) * dy) / (dx * dx + dy * dy)
          const H = { x: B.x + t * dx, y: B.y + t * dy, z: 0 }
          heightEdges.push({ a: A, b: H })
          addRightAngleMark(H.x, H.y, A.x, A.y, C.x, C.y, 7)
          labels.push({ x: H.x, y: H.y, text: 'H', dx: 6, dy: -6 })
        }
      } else if (shape === 'triangle_acute') {
        const A = { x: 165, y: 24, z: 0 }
        const B = { x: 92, y: 132, z: 0 }
        const C = { x: 268, y: 132, z: 0 }
        solidEdges.push({ a: A, b: B }, { a: B, b: C }, { a: C, b: A })
        labels.push(
          { x: A.x, y: A.y, text: lblAt(0, 'A'), dx: 4, dy: -6 },
          { x: B.x, y: B.y, text: lblAt(1, 'B'), dx: -14, dy: 10 },
          { x: C.x, y: C.y, text: lblAt(2, 'C'), dx: 6, dy: 10 }
        )
        if (showHeight) {
          const H = { x: A.x, y: B.y, z: 0 }
          heightEdges.push({ a: A, b: H })
          addRightAngleMark(H.x, H.y, A.x, A.y, C.x, C.y, 7)
          labels.push({ x: H.x, y: H.y, text: 'H', dx: 4, dy: 12 })
        }
      } else if (shape === 'circle_tangent') {
        const O = { x: 145, y: 84, z: 0 }
        const R = 54
        circles.push({ cx: O.x, cy: O.y, r: R })
        const A = { x: O.x + R * Math.cos(-Math.PI / 4), y: O.y + R * Math.sin(-Math.PI / 4), z: 0 }
        const M = { x: 280, y: 112, z: 0 }
        // Tiếp tuyến từ M qua A
        const B = { x: O.x + R * Math.cos(Math.PI / 3), y: O.y + R * Math.sin(Math.PI / 3), z: 0 }
        solidEdges.push({ a: A, b: M }, { a: O, b: A }, { a: A, b: B })
        if (showHeight) {
          heightEdges.push({ a: O, b: M })
          addRightAngleMark(A.x, A.y, O.x, O.y, M.x, M.y, 7)
        }
        labels.push(
          { x: O.x, y: O.y, text: 'O', dx: -13, dy: 4 },
          { x: A.x, y: A.y, text: 'A', dx: 4, dy: -8 },
          { x: B.x, y: B.y, text: 'B', dx: 4, dy: 12 },
          { x: M.x, y: M.y, text: 'M', dx: 6, dy: 4 }
        )
      } else if (shape === 'trapezoid') {
        const A = { x: 125, y: 34, z: 0 }
        const B = { x: 225, y: 34, z: 0 }
        const C = { x: 270, y: 128, z: 0 }
        const D = { x: 90, y: 128, z: 0 }
        solidEdges.push({ a: A, b: B }, { a: B, b: C }, { a: C, b: D }, { a: D, b: A })
        labels.push(
          { x: A.x, y: A.y, text: lblAt(0, 'A'), dx: -12, dy: -4 },
          { x: B.x, y: B.y, text: lblAt(1, 'B'), dx: 5, dy: -4 },
          { x: C.x, y: C.y, text: lblAt(2, 'C'), dx: 6, dy: 10 },
          { x: D.x, y: D.y, text: lblAt(3, 'D'), dx: -14, dy: 10 }
        )
        if (showHeight) {
          const H = { x: A.x, y: D.y, z: 0 }
          heightEdges.push({ a: A, b: H })
          addRightAngleMark(H.x, H.y, A.x, A.y, C.x, C.y, 7)
          labels.push({ x: H.x, y: H.y, text: 'H', dx: 4, dy: 12 })
        }
      } else if (shape === 'parallelogram') {
        const A = { x: 125, y: 36, z: 0 }
        const B = { x: 265, y: 36, z: 0 }
        const C = { x: 235, y: 128, z: 0 }
        const D = { x: 95, y: 128, z: 0 }
        solidEdges.push({ a: A, b: B }, { a: B, b: C }, { a: C, b: D }, { a: D, b: A })
        dashedEdges.push({ a: A, b: C }, { a: B, b: D })
        labels.push(
          { x: A.x, y: A.y, text: lblAt(0, 'A'), dx: -12, dy: -4 },
          { x: B.x, y: B.y, text: lblAt(1, 'B'), dx: 6, dy: -4 },
          { x: C.x, y: C.y, text: lblAt(2, 'C'), dx: 6, dy: 10 },
          { x: D.x, y: D.y, text: lblAt(3, 'D'), dx: -14, dy: 10 }
        )
        if (showHeight) {
          const H = { x: A.x, y: D.y, z: 0 }
          heightEdges.push({ a: A, b: H })
          addRightAngleMark(H.x, H.y, A.x, A.y, C.x, C.y, 7)
          labels.push({ x: H.x, y: H.y, text: 'H', dx: 4, dy: 12 })
        }
      } else if (shape === 'oxy_parabola') {
        // Hệ trục Oxy + Parabol y = 0.025 x^2 + đường thẳng
        const ox1 = { x: 65, y: 124, z: 0 }
        const ox2 = { x: 295, y: 124, z: 0 }
        const oy1 = { x: 180, y: 150, z: 0 }
        const oy2 = { x: 180, y: 16, z: 0 }
        solidEdges.push({ a: ox1, b: ox2 }, { a: oy1, b: oy2 })
        // Mũi tên trục
        solidEdges.push(
          { a: ox2, b: { x: 288, y: 120, z: 0 } },
          { a: ox2, b: { x: 288, y: 128, z: 0 } },
          { a: oy2, b: { x: 176, y: 23, z: 0 } },
          { a: oy2, b: { x: 184, y: 23, z: 0 } }
        )
        // Đường cong Parabol
        let parD = ''
        for (let px = -72; px <= 72; px += 4) {
          const sx = 180 + px
          const sy = 124 - 0.019 * px * px
          parD += `${px === -72 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)} `
        }
        paths.push({ d: parD, color: '#4f46e5' })
        // Đường thẳng (d)
        heightEdges.push({ a: { x: 95, y: 104, z: 0 }, b: { x: 268, y: 38, z: 0 } })
        labels.push(
          { x: 180, y: 124, text: 'O', dx: -12, dy: 12 },
          { x: 295, y: 124, text: 'x', dx: 4, dy: 4 },
          { x: 180, y: 16, text: 'y', dx: 8, dy: 4 },
          { x: 248, y: 34, text: '(P)', dx: 6, dy: -2 }
        )
      }

      return { solidEdges, dashedEdges, heightEdges, labels, circles, paths, rightAngles }
    }

    // ==================== CHẾ ĐỘ 3D ====================
    const buildPolyhedron = (verts: Point3D[], faces: number[][]) => {
      const proj = verts.map(p)
      const faceFront = faces.map((f) => {
        const p0 = proj[f[0]]
        const p1 = proj[f[1]]
        const p2 = proj[f[2]]
        const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x)
        return cross < 0
      })

      const edgeMap = new Map<string, { u: number; v: number; visible: boolean }>()
      faces.forEach((f, fIdx) => {
        const isFront = faceFront[fIdx]
        for (let i = 0; i < f.length; i++) {
          const u = f[i]
          const v = f[(i + 1) % f.length]
          const key = u < v ? `${u}-${v}` : `${v}-${u}`
          const existing = edgeMap.get(key)
          if (existing) {
            existing.visible = existing.visible || isFront
          } else {
            edgeMap.set(key, { u: Math.min(u, v), v: Math.max(u, v), visible: isFront })
          }
        }
      })

      edgeMap.forEach(({ u, v, visible }) => {
        if (visible) solidEdges.push({ a: proj[u], b: proj[v] })
        else dashedEdges.push({ a: proj[u], b: proj[v] })
      })

      proj.forEach((pt) => {
        if (pt.label) {
          const dx = pt.x >= cx ? 6 : -12
          const dy = pt.y <= cy ? -5 : 12
          labels.push({ x: pt.x, y: pt.y, text: pt.label, dx, dy })
        }
      })

      return proj
    }

    if (shape === 'pyramid4') {
      const verts: Point3D[] = [
        { x: 0, y: 1.2, z: 0, label: lblAt(0, 'S') },
        { x: -1, y: -0.82, z: 1, label: lblAt(1, 'A') },
        { x: 1, y: -0.82, z: 1, label: lblAt(2, 'B') },
        { x: 1, y: -0.82, z: -1, label: lblAt(3, 'C') },
        { x: -1, y: -0.82, z: -1, label: lblAt(4, 'D') },
      ]
      const faces = [
        [1, 2, 0],
        [2, 3, 0],
        [3, 4, 0],
        [4, 1, 0],
        [4, 3, 2, 1],
      ]
      const proj = buildPolyhedron(verts, faces)
      if (showHeight) {
        const oPt = p({ x: 0, y: -0.82, z: 0, label: 'O' })
        heightEdges.push({ a: proj[0], b: oPt })
        dashedEdges.push({ a: proj[1], b: proj[3] }, { a: proj[2], b: proj[4] })
        labels.push({ x: oPt.x, y: oPt.y, text: 'O', dx: 5, dy: 11 })
      }
    } else if (shape === 'tetrahedron') {
      const verts: Point3D[] = [
        { x: 0, y: 1.2, z: 0, label: lblAt(0, 'S') },
        { x: -1.05, y: -0.82, z: 0.75, label: lblAt(1, 'A') },
        { x: 1.05, y: -0.82, z: 0.75, label: lblAt(2, 'B') },
        { x: 0, y: -0.82, z: -1.05, label: lblAt(3, 'C') },
      ]
      const faces = [
        [1, 2, 0],
        [2, 3, 0],
        [3, 1, 0],
        [3, 2, 1],
      ]
      const proj = buildPolyhedron(verts, faces)
      if (showHeight) {
        const hPt = p({ x: 0, y: -0.82, z: 0.15, label: 'H' })
        heightEdges.push({ a: proj[0], b: hPt })
        labels.push({ x: hPt.x, y: hPt.y, text: 'H', dx: 6, dy: 10 })
      }
    } else if (shape === 'prism3') {
      const verts: Point3D[] = [
        { x: -0.95, y: -0.85, z: 0.65, label: 'A' },
        { x: 0.95, y: -0.85, z: 0.65, label: 'B' },
        { x: 0, y: -0.85, z: -0.9, label: 'C' },
        { x: -0.95, y: 0.9, z: 0.65, label: "A'" },
        { x: 0.95, y: 0.9, z: 0.65, label: "B'" },
        { x: 0, y: 0.9, z: -0.9, label: "C'" },
      ]
      const faces = [
        [0, 1, 4, 3],
        [1, 2, 5, 4],
        [2, 0, 3, 5],
        [3, 4, 5],
        [2, 1, 0],
      ]
      buildPolyhedron(verts, faces)
    } else if (shape === 'cuboid') {
      const verts: Point3D[] = [
        { x: -0.95, y: -0.82, z: 0.82, label: 'A' },
        { x: 0.95, y: -0.82, z: 0.82, label: 'B' },
        { x: 0.95, y: -0.82, z: -0.82, label: 'C' },
        { x: -0.95, y: -0.82, z: -0.82, label: 'D' },
        { x: -0.95, y: 0.82, z: 0.82, label: "A'" },
        { x: 0.95, y: 0.82, z: 0.82, label: "B'" },
        { x: 0.95, y: 0.82, z: -0.82, label: "C'" },
        { x: -0.95, y: 0.82, z: -0.82, label: "D'" },
      ]
      const faces = [
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
        [4, 5, 6, 7],
        [3, 2, 1, 0],
      ]
      buildPolyhedron(verts, faces)
    } else if (shape === 'cylinder') {
      const r = 0.95
      const yTop = 0.88
      const yBot = -0.88
      const steps = 48
      const topPts: ProjectedPoint[] = []
      const botPts: ProjectedPoint[] = []
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2
        topPts.push(p({ x: r * Math.cos(theta), y: yTop, z: r * Math.sin(theta) }))
        botPts.push(p({ x: r * Math.cos(theta), y: yBot, z: r * Math.sin(theta) }))
      }
      let minTop = topPts[0], maxTop = topPts[0]
      let minBot = botPts[0], maxBot = botPts[0]
      topPts.forEach((pt) => {
        if (pt.x < minTop.x) minTop = pt
        if (pt.x > maxTop.x) maxTop = pt
      })
      botPts.forEach((pt) => {
        if (pt.x < minBot.x) minBot = pt
        if (pt.x > maxBot.x) maxBot = pt
      })
      solidEdges.push({ a: minTop, b: minBot }, { a: maxTop, b: maxBot })

      const topPath = topPts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')
      paths.push({ d: topPath, dashed: pitch < 0 })

      let botFront = ''
      let botBack = ''
      for (let i = 0; i < botPts.length - 1; i++) {
        const p1 = botPts[i]
        const p2 = botPts[i + 1]
        const seg = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)} `
        if (p1.z <= 0) botFront += seg
        else botBack += seg
      }
      if (botFront) paths.push({ d: botFront, dashed: false })
      if (botBack) paths.push({ d: botBack, dashed: true })

      const oTop = p({ x: 0, y: yTop, z: 0 })
      const oBot = p({ x: 0, y: yBot, z: 0 })
      if (showHeight) {
        heightEdges.push({ a: oTop, b: oBot })
        const rEdge = p({ x: r, y: yBot, z: 0 })
        dashedEdges.push({ a: oBot, b: rEdge })
        labels.push(
          { x: oTop.x, y: oTop.y, text: "O'", dx: -12, dy: -4 },
          { x: oBot.x, y: oBot.y, text: 'O', dx: -12, dy: 10 },
          { x: (oBot.x + rEdge.x) / 2, y: (oBot.y + rEdge.y) / 2, text: 'R', dx: 0, dy: 12 },
          { x: oTop.x, y: (oTop.y + oBot.y) / 2, text: 'h', dx: 5, dy: 4 }
        )
      }
    } else if (shape === 'cone') {
      const r = 1.0
      const yBot = -0.85
      const sPt = p({ x: 0, y: 1.15, z: 0, label: 'S' })
      const oPt = p({ x: 0, y: yBot, z: 0, label: 'O' })
      const steps = 48
      const botPts: ProjectedPoint[] = []
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2
        botPts.push(p({ x: r * Math.cos(theta), y: yBot, z: r * Math.sin(theta) }))
      }
      let minBot = botPts[0], maxBot = botPts[0]
      botPts.forEach((pt) => {
        if (pt.x < minBot.x) minBot = pt
        if (pt.x > maxBot.x) maxBot = pt
      })
      solidEdges.push({ a: sPt, b: minBot }, { a: sPt, b: maxBot })

      let botFront = ''
      let botBack = ''
      for (let i = 0; i < botPts.length - 1; i++) {
        const p1 = botPts[i]
        const p2 = botPts[i + 1]
        const seg = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)} `
        if (p1.z <= 0) botFront += seg
        else botBack += seg
      }
      if (botFront) paths.push({ d: botFront, dashed: false })
      if (botBack) paths.push({ d: botBack, dashed: true })

      labels.push({ x: sPt.x, y: sPt.y, text: 'S', dx: 6, dy: -4 })
      if (showHeight) {
        heightEdges.push({ a: sPt, b: oPt })
        dashedEdges.push({ a: oPt, b: maxBot })
        labels.push(
          { x: oPt.x, y: oPt.y, text: 'O', dx: -12, dy: 10 },
          { x: oPt.x, y: (sPt.y + oPt.y) / 2, text: 'h', dx: 5, dy: 3 },
          { x: (oPt.x + maxBot.x) / 2, y: (oPt.y + maxBot.y) / 2, text: 'R', dx: 0, dy: 12 },
          { x: (sPt.x + maxBot.x) / 2, y: (sPt.y + maxBot.y) / 2, text: 'l', dx: 6, dy: -2 }
        )
      }
    } else if (shape === 'sphere') {
      const radiusPx = 62
      circles.push({ cx, cy: cy - 2, r: radiusPx })
      const oPt = { x: cx, y: cy - 2, z: 0 }
      const steps = 48
      const eqPts: ProjectedPoint[] = []
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2
        eqPts.push(projectPoint({ x: 1.24 * Math.cos(theta), y: -0.05, z: 1.24 * Math.sin(theta) }, yaw, pitch, cx, cy - 2, 50))
      }
      let eqFront = ''
      let eqBack = ''
      for (let i = 0; i < eqPts.length - 1; i++) {
        const p1 = eqPts[i]
        const p2 = eqPts[i + 1]
        const seg = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)} `
        if (p1.z <= 0) eqFront += seg
        else eqBack += seg
      }
      if (eqFront) paths.push({ d: eqFront, dashed: false })
      if (eqBack) paths.push({ d: eqBack, dashed: true })

      if (showHeight) {
        const rEnd = { x: cx + radiusPx * 0.85, y: cy - 2 - radiusPx * 0.35, z: 0 }
        solidEdges.push({ a: oPt, b: rEnd })
        labels.push(
          { x: oPt.x, y: oPt.y, text: 'O', dx: -12, dy: 10 },
          { x: (oPt.x + rEnd.x) / 2, y: (oPt.y + rEnd.y) / 2, text: 'R', dx: -2, dy: -6 }
        )
      }
    }

    return { solidEdges, dashedEdges, heightEdges, labels, circles, paths, rightAngles }
  }, [dim, shape, yaw, pitch, showHeight, customLabels, cx, cy])

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation()
    if (dim !== '3d') return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yaw,
      startPitch: pitch,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || dim !== '3d') return
    e.stopPropagation()
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setYaw(dragRef.current.startYaw + dx * 0.6)
    setPitch(Math.max(-65, Math.min(75, dragRef.current.startPitch + dy * 0.45)))
  }

  const handleCanvasPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current.active = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }

  const exportSvgToPngBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      if (!svgRef.current) return reject(new Error('SVG not ready'))
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

      // Đảm bảo text hiển thị màu đen sắc nét trên nền trắng khi xuất PNG
      clone.querySelectorAll('text').forEach((t) => {
        t.setAttribute('fill', '#0f172a')
      })

      const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      bgRect.setAttribute('width', String(width))
      bgRect.setAttribute('height', String(height))
      bgRect.setAttribute('fill', '#ffffff')
      clone.insertBefore(bgRect, clone.firstChild)

      const svgData = new XMLSerializer().serializeToString(clone)
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(svgBlob)
      const img = new Image()
      img.onload = () => {
        const scale = 2
        const canvas = document.createElement('canvas')
        canvas.width = width * scale
        canvas.height = height * scale
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          return reject(new Error('No canvas context'))
        }
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(url)
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Failed to create PNG'))
        }, 'image/png')
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Image load error'))
      }
      img.src = url
    })
  }

  const handleImportToExam = async () => {
    if (!hasImageTarget) {
      toast.info('Hãy bấm nút "Vẽ hình 2D / 3D" trong câu hỏi cần chèn ảnh để gắn trực tiếp vào đề!')
      return
    }
    try {
      setIsImporting(true)
      const blob = await exportSvgToPngBlob()
      const file = new File([blob], `hinh-${dim}-${shape}-${Date.now()}.png`, { type: 'image/png' })
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/geometry')

      let finalUrl = ''
      try {
        const res = await apiClient.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000,
        })
        finalUrl = res.data?.data?.url || ''
      } catch {
        // Fallback sang base64 Data URL nếu upload cloud tạm thời gián đoạn
        finalUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(String(reader.result || ''))
          reader.readAsDataURL(blob)
        })
      }

      if (finalUrl) {
        importImageToTarget(finalUrl)
        toast.success(`Đã import hình ${dim.toUpperCase()} vào câu hỏi thành công!`)
      }
    } catch {
      toast.error('Không thể xuất và import hình vẽ.')
    } finally {
      setIsImporting(false)
    }
  }

  const handleDownloadPng = async () => {
    try {
      const blob = await exportSvgToPngBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `hinh-${dim}-${shape}.png`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Đã tải ảnh ${activeConfig.name} (.png)`)
    } catch {
      toast.error('Không thể xuất ảnh PNG.')
    }
  }

  const handleCopyPng = async () => {
    try {
      const blob = await exportSvgToPngBlob()
      if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        toast.success('Đã sao chép ảnh vào Clipboard!')
      } else {
        handleDownloadPng()
      }
    } catch {
      toast.error('Trình duyệt không hỗ trợ copy ảnh trực tiếp, hãy dùng nút Tải PNG.')
    }
  }

  return (
    <div className="flex flex-col h-full gap-1.5">
      {/* Thanh mô tả hình cần vẽ + chọn chế độ 2D / 3D */}
      <form onSubmit={handleDrawFromPrompt} className="flex items-center gap-1 shrink-0">
        <div className="flex items-center bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-md p-0.5 shrink-0">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleSwitchDim('3d')}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 cursor-pointer ${
              dim === '3d'
                ? 'bg-indigo-600 dark:bg-orange-600 text-white'
                : 'text-slate-600 dark:text-neutral-400'
            }`}
          >
            <Box className="w-2.5 h-2.5" /> 3D
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleSwitchDim('2d')}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 cursor-pointer ${
              dim === '2d'
                ? 'bg-indigo-600 dark:bg-orange-600 text-white'
                : 'text-slate-600 dark:text-neutral-400'
            }`}
          >
            <Shapes className="w-2.5 h-2.5" /> 2D
          </button>
        </div>

        <input
          type="text"
          value={promptText}
          disabled={!hasApiKey || isGenerating}
          onChange={(e) => setPromptText(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder={
            hasApiKey
              ? 'Mô tả hình (vd: Chóp S.ABCD, ΔABC vuông tại A...)'
              : 'Cần cấu hình API Key để vẽ từ mô tả...'
          }
          className="flex-1 min-w-0 h-7 px-2 text-[11px] rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-indigo-500 select-text disabled:opacity-60 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={!hasApiKey || isGenerating}
          className={`h-7 px-2 rounded-md text-white text-[10px] font-bold shrink-0 flex items-center gap-1 transition-colors ${
            !hasApiKey || isGenerating
              ? 'bg-purple-400 dark:bg-purple-800/50 opacity-60 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
          }`}
          title={
            hasApiKey
              ? 'Tự động dựng hình theo mô tả bằng AI'
              : 'Cần cấu hình API Key để sử dụng tính năng vẽ hình'
          }
        >
          {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
          Vẽ
        </button>
      </form>

      {/* Chọn nhanh mẫu hình 2D hoặc 3D (ẩn đi sau khi vẽ từ mô tả) */}
      {!hasDrawnFromPrompt ? (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none shrink-0">
          {activeList.map((s) => {
            const active = s.id === shape
            return (
              <button
                key={s.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setShape(s.id)
                  setCustomLabels(undefined)
                  setAiSvgInner(null)
                  setAiTitle(null)
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 dark:bg-orange-600 text-white border-indigo-600 dark:border-orange-500 shadow-xs'
                    : 'bg-white dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 hover:bg-indigo-50 dark:hover:bg-neutral-700'
                }`}
                title={s.name}
              >
                {s.shortName}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 px-1 shrink-0">
          <span className="text-[10px] font-semibold text-indigo-700 dark:text-orange-400 truncate">
            Hình đã vẽ: {aiTitle || activeConfig.name}
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setHasDrawnFromPrompt(false)
              setAiSvgInner(null)
              setAiTitle(null)
            }}
            className="text-[10px] font-medium text-slate-500 hover:text-indigo-600 dark:text-neutral-400 dark:hover:text-orange-400 underline shrink-0 cursor-pointer"
          >
            Hiện mẫu có sẵn
          </button>
        </div>
      )}

      {/* Khung dựng hình 2D / 3D tương tác */}
      <div className="relative flex-1 min-h-0 bg-white dark:bg-neutral-950 rounded-xl border border-slate-200 dark:border-neutral-800 overflow-hidden flex items-center justify-center shadow-inner">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className={`w-full h-full touch-none select-none ${
            dim === '3d' && !aiSvgInner ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
        >
          {aiSvgInner ? (
            <g dangerouslySetInnerHTML={{ __html: aiSvgInner }} />
          ) : (
            <>
              {geometryData.circles.map((c, idx) => (
            <circle
              key={`c-${idx}`}
              cx={c.cx}
              cy={c.cy}
              r={c.r}
              fill="rgba(79, 70, 229, 0.05)"
              stroke="#4f46e5"
              strokeWidth="1.8"
            />
          ))}

          {geometryData.paths.map((pt, idx) => (
            <path
              key={`p-${idx}`}
              d={pt.d}
              fill="none"
              stroke={pt.color || (pt.dashed ? '#64748b' : '#4f46e5')}
              strokeWidth={pt.dashed ? '1.3' : '1.8'}
              strokeDasharray={pt.dashed ? '4 3' : undefined}
            />
          ))}

          {geometryData.rightAngles.map((ra, idx) => (
            <path
              key={`ra-${idx}`}
              d={ra.d}
              fill="none"
              stroke="#ea580c"
              strokeWidth="1.2"
            />
          ))}

          {geometryData.dashedEdges.map((edge, idx) => (
            <line
              key={`d-${idx}`}
              x1={edge.a.x}
              y1={edge.a.y}
              x2={edge.b.x}
              y2={edge.b.y}
              stroke="#64748b"
              strokeWidth="1.3"
              strokeDasharray="4 3"
            />
          ))}

          {geometryData.heightEdges.map((edge, idx) => (
            <line
              key={`h-${idx}`}
              x1={edge.a.x}
              y1={edge.a.y}
              x2={edge.b.x}
              y2={edge.b.y}
              stroke="#ea580c"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          ))}

          {geometryData.solidEdges.map((edge, idx) => (
            <line
              key={`s-${idx}`}
              x1={edge.a.x}
              y1={edge.a.y}
              x2={edge.b.x}
              y2={edge.b.y}
              stroke="#4f46e5"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          ))}

          {showLabels &&
            geometryData.labels.map((lbl, idx) => (
              <text
                key={`l-${idx}`}
                x={lbl.x + (lbl.dx || 0)}
                y={lbl.y + (lbl.dy || 0)}
                fontSize="11"
                fontWeight="700"
                fill="#0f172a"
                className="dark:fill-neutral-100"
              >
                {lbl.text}
              </text>
            ))}
            </>
          )}

          {dimensionNote && (
            <text x="10" y="16" fontSize="10" fontWeight="700" fill="#ea580c">
              {dimensionNote}
            </text>
          )}
        </svg>

        <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowLabels(!showLabels)}
            className={`p-1 rounded border text-[10px] transition-colors ${
              showLabels
                ? 'bg-indigo-50 dark:bg-orange-500/20 text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-orange-500/40'
                : 'bg-white/90 dark:bg-neutral-800 text-slate-400 border-slate-200 dark:border-neutral-700'
            }`}
            title="Hiện/ẩn tên đỉnh"
          >
            <Tag className="w-3 h-3" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowHeight(!showHeight)}
            className={`p-1 rounded border text-[10px] transition-colors ${
              showHeight
                ? 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-500/40'
                : 'bg-white/90 dark:bg-neutral-800 text-slate-400 border-slate-200 dark:border-neutral-700'
            }`}
            title="Hiện/ẩn đường cao & góc vuông"
          >
            <Ruler className="w-3 h-3" />
          </button>
          {dim === '3d' && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setYaw(-28)
                setPitch(20)
              }}
              className="p-1 rounded border bg-white/90 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 hover:bg-slate-100"
              title="Đặt lại góc xoay"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        <span className="absolute bottom-1 left-2 text-[9px] text-slate-400 dark:text-neutral-500 pointer-events-none">
          {dim === '3d' ? 'Kéo trong khung để xoay hình 3D' : `Hình học phẳng 2D • ${activeConfig.name}`}
        </span>
      </div>

      {/* Thanh hành động: Import vào đề + Chèn công thức + Copy/Tải PNG */}
      <div className="flex items-center gap-1 shrink-0">
        {hasImageTarget && (
          <button
            type="button"
            disabled={isImporting}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleImportToExam}
            className="h-7 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 shadow-xs cursor-pointer disabled:opacity-60"
            title="Import hình vẽ này trực tiếp vào câu hỏi trong đề thi"
          >
            {isImporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
            <span>Import vào đề</span>
          </button>
        )}

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsertLatex(`$${activeConfig.notationLatex}$`)}
          className="flex-1 h-7 px-1.5 rounded-lg bg-indigo-50 dark:bg-neutral-800 hover:bg-indigo-100 dark:hover:bg-neutral-700 text-indigo-700 dark:text-orange-400 border border-indigo-200 dark:border-neutral-700 text-[10px] font-semibold truncate cursor-pointer"
          title="Chèn ký hiệu hình học"
        >
          + Ký hiệu
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsertLatex(`$${activeConfig.formulaLatex}$`)}
          className="flex-1 h-7 px-1.5 rounded-lg bg-slate-800 dark:bg-neutral-800 hover:bg-slate-900 dark:hover:bg-neutral-700 text-white text-[10px] font-semibold truncate cursor-pointer border border-transparent dark:border-neutral-700"
          title="Chèn công thức tính nhanh"
        >
          {activeConfig.formulaLabel}
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleCopyPng}
          className="h-7 px-2 rounded-lg bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 text-[10px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
          title="Sao chép ảnh vào Clipboard"
        >
          <Copy className="w-3 h-3" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleDownloadPng}
          className="h-7 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
          title="Tải ảnh PNG"
        >
          <Download className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
