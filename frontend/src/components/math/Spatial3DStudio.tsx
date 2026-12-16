'use client'

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Box,
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Grid3x3,
  Tag,
  Download,
  Loader2,
  Eye,
  Layers,
  KeyRound,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'
import { hasKeyForProvider } from '@/components/ai/AiProviderSelector'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export interface SceneVertex {
  id: string
  label: string
  x: number
  y: number
  z: number
}

export interface SceneFace {
  vertices: string[]
  color?: string
  opacity?: number
}

export interface SceneEdge {
  from: string
  to: string
  style: 'solid' | 'dashed' | 'height' | 'highlight'
}

export interface CurvedSurface {
  type: 'cylinder' | 'cone' | 'sphere'
  radius: number
  height: number
  center: [number, number, number]
  color?: string
}

export interface Scene3DData {
  title: string
  description: string
  formulas: Array<{ label: string; latex: string }>
  vertices: SceneVertex[]
  faces: SceneFace[]
  edges: SceneEdge[]
  curvedSurfaces: CurvedSurface[]
  annotations: Array<{ from: string; to: string; text: string }>
}

type ViewMode = 'translucent' | 'solid' | 'wireframe'

const PRESET_SCENES: Record<string, Scene3DData> = {
  pyramid_regular: {
    title: 'Hình chóp tứ giác đều S.ABCD',
    description:
      'Đáy ABCD là hình vuông tâm O, đường cao SO vuông góc với mặt phẳng đáy (ABCD).',
    formulas: [
      { label: 'Thể tích', latex: 'V = \\frac{1}{3} S_{ABCD} \\cdot SO' },
      { label: 'Diện tích đáy', latex: 'S_{ABCD} = a^2' },
    ],
    vertices: [
      { id: 'S', label: 'S', x: 0, y: 1.55, z: 0 },
      { id: 'A', label: 'A', x: -1.15, y: -0.95, z: -1.15 },
      { id: 'B', label: 'B', x: 1.15, y: -0.95, z: -1.15 },
      { id: 'C', label: 'C', x: 1.15, y: -0.95, z: 1.15 },
      { id: 'D', label: 'D', x: -1.15, y: -0.95, z: 1.15 },
      { id: 'O', label: 'O', x: 0, y: -0.95, z: 0 },
    ],
    faces: [
      { vertices: ['A', 'B', 'C', 'D'], color: '#3b82f6', opacity: 0.35 },
      { vertices: ['S', 'A', 'B'], color: '#6366f1', opacity: 0.28 },
      { vertices: ['S', 'B', 'C'], color: '#818cf8', opacity: 0.28 },
      { vertices: ['S', 'C', 'D'], color: '#6366f1', opacity: 0.28 },
      { vertices: ['S', 'D', 'A'], color: '#4f46e5', opacity: 0.28 },
    ],
    edges: [
      { from: 'A', to: 'B', style: 'solid' },
      { from: 'B', to: 'C', style: 'solid' },
      { from: 'C', to: 'D', style: 'solid' },
      { from: 'D', to: 'A', style: 'solid' },
      { from: 'S', to: 'A', style: 'solid' },
      { from: 'S', to: 'B', style: 'solid' },
      { from: 'S', to: 'C', style: 'solid' },
      { from: 'S', to: 'D', style: 'solid' },
      { from: 'A', to: 'C', style: 'dashed' },
      { from: 'B', to: 'D', style: 'dashed' },
      { from: 'S', to: 'O', style: 'height' },
    ],
    curvedSurfaces: [],
    annotations: [{ from: 'S', to: 'O', text: 'h' }],
  },
  pyramid_sa: {
    title: 'Hình chóp S.ABCD có SA ⊥ (ABCD)',
    description:
      'Cạnh bên SA vuông góc với mặt phẳng đáy ABCD, giúp dễ quan sát góc giữa cạnh bên và đáy.',
    formulas: [
      { label: 'Thể tích', latex: 'V = \\frac{1}{3} S_{ABCD} \\cdot SA' },
      { label: 'Góc (SC, đáy)', latex: '\\widehat{SCA}' },
    ],
    vertices: [
      { id: 'S', label: 'S', x: -1.1, y: 1.55, z: -1.0 },
      { id: 'A', label: 'A', x: -1.1, y: -0.95, z: -1.0 },
      { id: 'B', label: 'B', x: 1.15, y: -0.95, z: -1.0 },
      { id: 'C', label: 'C', x: 1.15, y: -0.95, z: 1.1 },
      { id: 'D', label: 'D', x: -1.1, y: -0.95, z: 1.1 },
    ],
    faces: [
      { vertices: ['A', 'B', 'C', 'D'], color: '#0ea5e9', opacity: 0.35 },
      { vertices: ['S', 'A', 'B'], color: '#6366f1', opacity: 0.28 },
      { vertices: ['S', 'B', 'C'], color: '#818cf8', opacity: 0.28 },
      { vertices: ['S', 'C', 'D'], color: '#6366f1', opacity: 0.28 },
      { vertices: ['S', 'D', 'A'], color: '#4f46e5', opacity: 0.28 },
    ],
    edges: [
      { from: 'A', to: 'B', style: 'solid' },
      { from: 'B', to: 'C', style: 'solid' },
      { from: 'C', to: 'D', style: 'solid' },
      { from: 'D', to: 'A', style: 'solid' },
      { from: 'S', to: 'A', style: 'height' },
      { from: 'S', to: 'B', style: 'solid' },
      { from: 'S', to: 'C', style: 'solid' },
      { from: 'S', to: 'D', style: 'solid' },
      { from: 'A', to: 'C', style: 'dashed' },
    ],
    curvedSurfaces: [],
    annotations: [{ from: 'S', to: 'A', text: 'h' }],
  },
  prism3: {
    title: 'Lăng trụ đứng tam giác ABC.A′B′C′',
    description:
      'Hai đáy ABC và A′B′C′ là hai tam giác bằng nhau nằm trên hai mặt phẳng song song.',
    formulas: [
      { label: 'Thể tích', latex: 'V = S_{ABC} \\cdot AA\'' },
      { label: 'Diện tích XQ', latex: 'S_{xq} = C_{đáy} \\cdot h' },
    ],
    vertices: [
      { id: 'A', label: 'A', x: -1.0, y: -1.0, z: 0.9 },
      { id: 'B', label: 'B', x: 1.15, y: -1.0, z: 0.6 },
      { id: 'C', label: 'C', x: -0.15, y: -1.0, z: -1.1 },
      { id: 'A1', label: "A'", x: -1.0, y: 1.1, z: 0.9 },
      { id: 'B1', label: "B'", x: 1.15, y: 1.1, z: 0.6 },
      { id: 'C1', label: "C'", x: -0.15, y: 1.1, z: -1.1 },
    ],
    faces: [
      { vertices: ['A', 'B', 'C'], color: '#10b981', opacity: 0.35 },
      { vertices: ['A1', 'B1', 'C1'], color: '#10b981', opacity: 0.35 },
      { vertices: ['A', 'B', 'B1', 'A1'], color: '#6366f1', opacity: 0.25 },
      { vertices: ['B', 'C', 'C1', 'B1'], color: '#818cf8', opacity: 0.25 },
      { vertices: ['C', 'A', 'A1', 'C1'], color: '#4f46e5', opacity: 0.25 },
    ],
    edges: [
      { from: 'A', to: 'B', style: 'solid' },
      { from: 'B', to: 'C', style: 'solid' },
      { from: 'C', to: 'A', style: 'solid' },
      { from: 'A1', to: 'B1', style: 'solid' },
      { from: 'B1', to: 'C1', style: 'solid' },
      { from: 'C1', to: 'A1', style: 'solid' },
      { from: 'A', to: 'A1', style: 'height' },
      { from: 'B', to: 'B1', style: 'solid' },
      { from: 'C', to: 'C1', style: 'solid' },
    ],
    curvedSurfaces: [],
    annotations: [{ from: 'A', to: 'A1', text: 'h' }],
  },
  cylinder: {
    title: 'Hình trụ tròn xoay',
    description:
      'Tạo thành khi quay hình chữ nhật quanh một cạnh cố định; có hai đáy là hình tròn bán kính R.',
    formulas: [
      { label: 'Thể tích', latex: 'V = \\pi R^2 h' },
      { label: 'Diện tích XQ', latex: 'S_{xq} = 2\\pi R h' },
    ],
    vertices: [
      { id: 'O1', label: "O'", x: 0, y: 1.1, z: 0 },
      { id: 'O', label: 'O', x: 0, y: -1.1, z: 0 },
      { id: 'A', label: 'A', x: 1.1, y: -1.1, z: 0 },
    ],
    faces: [],
    edges: [
      { from: 'O1', to: 'O', style: 'height' },
      { from: 'O', to: 'A', style: 'highlight' },
    ],
    curvedSurfaces: [{ type: 'cylinder', radius: 1.1, height: 2.2, center: [0, 0, 0], color: '#4f46e5' }],
    annotations: [
      { from: 'O1', to: 'O', text: 'h' },
      { from: 'O', to: 'A', text: 'R' },
    ],
  },
  cone: {
    title: 'Hình nón tròn xoay',
    description:
      'Đỉnh S, đáy là hình tròn tâm O bán kính R, đường cao SO vuông góc với mặt đáy.',
    formulas: [
      { label: 'Thể tích', latex: 'V = \\frac{1}{3} \\pi R^2 h' },
      { label: 'Đường sinh', latex: 'l = \\sqrt{R^2 + h^2}' },
    ],
    vertices: [
      { id: 'S', label: 'S', x: 0, y: 1.25, z: 0 },
      { id: 'O', label: 'O', x: 0, y: -1.05, z: 0 },
      { id: 'A', label: 'A', x: 1.15, y: -1.05, z: 0 },
    ],
    faces: [],
    edges: [
      { from: 'S', to: 'O', style: 'height' },
      { from: 'O', to: 'A', style: 'highlight' },
      { from: 'S', to: 'A', style: 'solid' },
    ],
    curvedSurfaces: [{ type: 'cone', radius: 1.15, height: 2.3, center: [0, 0.1, 0], color: '#8b5cf6' }],
    annotations: [
      { from: 'S', to: 'O', text: 'h' },
      { from: 'O', to: 'A', text: 'R' },
      { from: 'S', to: 'A', text: 'l' },
    ],
  },
  sphere: {
    title: 'Mặt cầu & Khối cầu (O; R)',
    description:
      'Tập hợp mọi điểm trong không gian cách tâm O một khoảng bằng bán kính R.',
    formulas: [
      { label: 'Thể tích', latex: 'V = \\frac{4}{3} \\pi R^3' },
      { label: 'Diện tích', latex: 'S = 4\\pi R^2' },
    ],
    vertices: [
      { id: 'O', label: 'O', x: 0, y: 0, z: 0 },
      { id: 'A', label: 'A', x: 1.25, y: 0, z: 0 },
    ],
    faces: [],
    edges: [{ from: 'O', to: 'A', style: 'highlight' }],
    curvedSurfaces: [{ type: 'sphere', radius: 1.25, height: 2.5, center: [0, 0, 0], color: '#0ea5e9' }],
    annotations: [{ from: 'O', to: 'A', text: 'R' }],
  },
}

const QUICK_PROMPTS = [
  'Hình chóp S.ABCD có SA vuông góc với đáy, M là trung điểm SC',
  'Tứ diện S.ABC có mặt cắt qua trung điểm 3 cạnh bên',
  'Hình hộp chữ nhật ABCD.A\'B\'C\'D\' có đường chéo AC\'',
  'Hình nón có chiều cao h, bán kính đáy R và thiết diện qua trục',
]

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 79,
      parseInt(clean[1] + clean[1], 16) || 70,
      parseInt(clean[2] + clean[2], 16) || 229,
    ]
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 79,
      parseInt(clean.slice(2, 4), 16) || 70,
      parseInt(clean.slice(4, 6), 16) || 229,
    ]
  }
  return [79, 70, 229]
}

interface Vec3 {
  x: number
  y: number
  z: number
}

function rotatePoint(p: Vec3, yawDeg: number, pitchDeg: number): Vec3 {
  const yaw = (yawDeg * Math.PI) / 180
  const pitch = (pitchDeg * Math.PI) / 180

  const x1 = p.x * Math.cos(yaw) + p.z * Math.sin(yaw)
  const z1 = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw)
  const y1 = p.y

  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch)
  return { x: x1, y: y2, z: z2 }
}

function projectTo2D(p: Vec3, cx: number, cy: number, scale: number) {
  const fov = 7.5
  const persp = fov / Math.max(1.5, fov - p.z)
  return {
    x: cx + p.x * scale * persp,
    y: cy - p.y * scale * persp,
    z: p.z,
  }
}

export function Spatial3DStudio() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const provider = user?.ai_provider ?? 'gemini'

  const hasApiKey = hasKeyForProvider(user, provider)

  const [scene, setScene] = useState<Scene3DData>(PRESET_SCENES.pyramid_regular)
  const [activePreset, setActivePreset] = useState<string>('pyramid_regular')
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  const [yaw, setYaw] = useState(-32)
  const [pitch, setPitch] = useState(22)
  const [zoom, setZoom] = useState(1.0)
  const [autoRotate, setAutoRotate] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('translucent')
  const [showGrid, setShowGrid] = useState(true)
  const [showLabels, setShowLabels] = useState(true)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startYaw: -32, startPitch: 22 })

  // Tự động xoay 360° mượt mà
  useEffect(() => {
    if (!autoRotate) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setYaw((prev) => (prev + dt * 28) % 360)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [autoRotate])

  // Dựng các mặt lưới cho khối tròn xoay (trụ, nón, cầu)
  const curvedMeshes = useMemo(() => {
    const patches: Array<{ pts: Vec3[]; color: string }> = []
    const segs = 28
    for (const cs of scene.curvedSurfaces || []) {
      const [cx0, cy0, cz0] = cs.center || [0, 0, 0]
      const r = cs.radius || 1.1
      const h = cs.height || 2.2
      const color = cs.color || '#4f46e5'

      if (cs.type === 'cylinder') {
        const yTop = cy0 + h / 2
        const yBot = cy0 - h / 2
        for (let i = 0; i < segs; i++) {
          const a1 = (i / segs) * Math.PI * 2
          const a2 = ((i + 1) / segs) * Math.PI * 2
          const x1 = cx0 + r * Math.cos(a1)
          const z1 = cz0 + r * Math.sin(a1)
          const x2 = cx0 + r * Math.cos(a2)
          const z2 = cz0 + r * Math.sin(a2)
          // Mặt bên
          patches.push({
            pts: [
              { x: x1, y: yBot, z: z1 },
              { x: x2, y: yBot, z: z2 },
              { x: x2, y: yTop, z: z2 },
              { x: x1, y: yTop, z: z1 },
            ],
            color,
          })
          // Đáy trên & dưới
          patches.push({
            pts: [
              { x: cx0, y: yTop, z: cz0 },
              { x: x1, y: yTop, z: z1 },
              { x: x2, y: yTop, z: z2 },
            ],
            color,
          })
          patches.push({
            pts: [
              { x: cx0, y: yBot, z: cz0 },
              { x: x2, y: yBot, z: z2 },
              { x: x1, y: yBot, z: z1 },
            ],
            color,
          })
        }
      } else if (cs.type === 'cone') {
        const yTop = cy0 + h / 2
        const yBot = cy0 - h / 2
        for (let i = 0; i < segs; i++) {
          const a1 = (i / segs) * Math.PI * 2
          const a2 = ((i + 1) / segs) * Math.PI * 2
          const x1 = cx0 + r * Math.cos(a1)
          const z1 = cz0 + r * Math.sin(a1)
          const x2 = cx0 + r * Math.cos(a2)
          const z2 = cz0 + r * Math.sin(a2)
          patches.push({
            pts: [
              { x: cx0, y: yTop, z: cz0 },
              { x: x1, y: yBot, z: z1 },
              { x: x2, y: yBot, z: z2 },
            ],
            color,
          })
          patches.push({
            pts: [
              { x: cx0, y: yBot, z: cz0 },
              { x: x2, y: yBot, z: z2 },
              { x: x1, y: yBot, z: z1 },
            ],
            color,
          })
        }
      } else if (cs.type === 'sphere') {
        const latBands = 14
        const lonBands = 24
        for (let lat = 0; lat < latBands; lat++) {
          const t1 = (lat / latBands) * Math.PI - Math.PI / 2
          const t2 = ((lat + 1) / latBands) * Math.PI - Math.PI / 2
          for (let lon = 0; lon < lonBands; lon++) {
            const p1 = (lon / lonBands) * Math.PI * 2
            const p2 = ((lon + 1) / lonBands) * Math.PI * 2
            const pt = (t: number, p: number): Vec3 => ({
              x: cx0 + r * Math.cos(t) * Math.cos(p),
              y: cy0 + r * Math.sin(t),
              z: cz0 + r * Math.cos(t) * Math.sin(p),
            })
            patches.push({
              pts: [pt(t1, p1), pt(t1, p2), pt(t2, p2), pt(t2, p1)],
              color,
            })
          }
        }
      }
    }
    return patches
  }, [scene.curvedSurfaces])

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const rect = container.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const w = Math.max(300, Math.floor(rect.width))
    const h = Math.max(280, Math.floor(rect.height))

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr
      canvas.height = h * dpr
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const isDark = document.documentElement.classList.contains('dark')
    // Nền không gian thực tế
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.75)
    if (isDark) {
      bgGrad.addColorStop(0, '#171717')
      bgGrad.addColorStop(1, '#09090b')
    } else {
      bgGrad.addColorStop(0, '#f8fafc')
      bgGrad.addColorStop(1, '#e2e8f0')
    }
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2
    const cy = h / 2 + 12
    const scale = Math.min(w, h) * 0.24 * zoom

    // 1. Vẽ lưới mặt phẳng đáy 3D (Floor Grid)
    if (showGrid) {
      const gridY = -1.55
      const gridSize = 2.5
      const step = 0.5
      ctx.lineWidth = 1
      for (let g = -gridSize; g <= gridSize + 0.001; g += step) {
        const isAxis = Math.abs(g) < 0.01
        ctx.strokeStyle = isAxis
          ? isDark
            ? 'rgba(148, 163, 184, 0.35)'
            : 'rgba(100, 116, 139, 0.35)'
          : isDark
          ? 'rgba(148, 163, 184, 0.12)'
          : 'rgba(100, 116, 139, 0.14)'

        const p1 = projectTo2D(rotatePoint({ x: g, y: gridY, z: -gridSize }, yaw, pitch), cx, cy, scale)
        const p2 = projectTo2D(rotatePoint({ x: g, y: gridY, z: gridSize }, yaw, pitch), cx, cy, scale)
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()

        const p3 = projectTo2D(rotatePoint({ x: -gridSize, y: gridY, z: g }, yaw, pitch), cx, cy, scale)
        const p4 = projectTo2D(rotatePoint({ x: gridSize, y: gridY, z: g }, yaw, pitch), cx, cy, scale)
        ctx.beginPath()
        ctx.moveTo(p3.x, p3.y)
        ctx.lineTo(p4.x, p4.y)
        ctx.stroke()
      }
    }

    // Chuyển đổi các đỉnh của mô hình
    const vertMap = new Map<string, { rot: Vec3; proj: { x: number; y: number; z: number }; label: string }>()
    for (const v of scene.vertices) {
      const rot = rotatePoint(v, yaw, pitch)
      const proj = projectTo2D(rot, cx, cy, scale)
      vertMap.set(v.id, { rot, proj, label: v.label })
    }

    // 2. Vẽ các mặt 3D (Painter's algorithm + ánh sáng thực tế)
    if (viewMode !== 'wireframe') {
      interface RenderFace {
        pts2d: Array<{ x: number; y: number }>
        depth: number
        fill: string
        stroke?: string
      }
      const renderFaces: RenderFace[] = []
      const lightDir = { x: 0.45, y: 0.78, z: 0.43 }

      const pushPolygon = (pts3d: Vec3[], baseColor: string, opacity: number, isCurved = false) => {
        if (pts3d.length < 3) return
        const avgZ = pts3d.reduce((s, p) => s + p.z, 0) / pts3d.length
        // Pháp tuyến tính ánh sáng Lambert
        const ux = pts3d[1].x - pts3d[0].x
        const uy = pts3d[1].y - pts3d[0].y
        const uz = pts3d[1].z - pts3d[0].z
        const vx = pts3d[2].x - pts3d[0].x
        const vy = pts3d[2].y - pts3d[0].y
        const vz = pts3d[2].z - pts3d[0].z
        let nx = uy * vz - uz * vy
        let ny = uz * vx - ux * vz
        let nz = ux * vy - uy * vx
        const nLen = Math.hypot(nx, ny, nz) || 1
        nx /= nLen
        ny /= nLen
        nz /= nLen
        const dot = Math.abs(nx * lightDir.x + ny * lightDir.y + nz * lightDir.z)
        const shade = 0.62 + 0.48 * dot

        const [r, g, b] = hexToRgb(baseColor)
        const sr = Math.min(255, Math.round(r * shade))
        const sg = Math.min(255, Math.round(g * shade))
        const sb = Math.min(255, Math.round(b * shade))
        const alpha = viewMode === 'solid' ? 0.92 : opacity

        renderFaces.push({
          pts2d: pts3d.map((pt) => projectTo2D(pt, cx, cy, scale)),
          depth: avgZ,
          fill: `rgba(${sr}, ${sg}, ${sb}, ${alpha})`,
          stroke: isCurved
            ? `rgba(${sr}, ${sg}, ${sb}, ${viewMode === 'solid' ? 0.25 : 0.08})`
            : undefined,
        })
      }

      for (const f of scene.faces) {
        const pts3d = f.vertices
          .map((id) => vertMap.get(id)?.rot)
          .filter((x): x is Vec3 => Boolean(x))
        pushPolygon(pts3d, f.color || '#4f46e5', f.opacity ?? 0.3)
      }

      for (const patch of curvedMeshes) {
        const rotPts = patch.pts.map((pt) => rotatePoint(pt, yaw, pitch))
        pushPolygon(rotPts, patch.color, 0.34, true)
      }

      // Sắp xếp từ xa tới gần (Painter's algorithm)
      renderFaces.sort((a, b) => a.depth - b.depth)
      for (const rf of renderFaces) {
        ctx.beginPath()
        ctx.moveTo(rf.pts2d[0].x, rf.pts2d[0].y)
        for (let i = 1; i < rf.pts2d.length; i++) {
          ctx.lineTo(rf.pts2d[i].x, rf.pts2d[i].y)
        }
        ctx.closePath()
        ctx.fillStyle = rf.fill
        ctx.fill()
        if (rf.stroke) {
          ctx.strokeStyle = rf.stroke
          ctx.lineWidth = 0.6
          ctx.stroke()
        }
      }
    } else if (curvedMeshes.length > 0) {
      // Khung dây cho khối tròn xoay
      ctx.strokeStyle = isDark ? 'rgba(129, 140, 248, 0.4)' : 'rgba(79, 70, 229, 0.35)'
      ctx.lineWidth = 1
      for (let i = 0; i < curvedMeshes.length; i += 2) {
        const pts = curvedMeshes[i].pts.map((pt) => projectTo2D(rotatePoint(pt, yaw, pitch), cx, cy, scale))
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y)
        ctx.closePath()
        ctx.stroke()
      }
    }

    // 3. Vẽ các cạnh (liền, đứt, đường cao, nổi bật)
    for (const edge of scene.edges) {
      const a = vertMap.get(edge.from)
      const b = vertMap.get(edge.to)
      if (!a || !b) continue

      ctx.save()
      ctx.beginPath()
      if (edge.style === 'height') {
        ctx.strokeStyle = '#f43f5e'
        ctx.lineWidth = 2.2
        ctx.setLineDash([6, 4])
      } else if (edge.style === 'highlight') {
        ctx.strokeStyle = '#f59e0b'
        ctx.lineWidth = 2.5
      } else if (edge.style === 'dashed') {
        ctx.strokeStyle = isDark ? '#94a3b8' : '#64748b'
        ctx.lineWidth = 1.6
        ctx.setLineDash([5, 4])
      } else {
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#1e293b'
        ctx.lineWidth = 2.1
      }
      ctx.moveTo(a.proj.x, a.proj.y)
      ctx.lineTo(b.proj.x, b.proj.y)
      ctx.stroke()
      ctx.restore()
    }

    // 4. Vẽ chú thích cạnh (h, R, l, a...)
    if (showLabels) {
      for (const ann of scene.annotations || []) {
        const a = vertMap.get(ann.from)
        const b = vertMap.get(ann.to)
        if (!a || !b) continue
        const mx = (a.proj.x + b.proj.x) / 2 + 6
        const my = (a.proj.y + b.proj.y) / 2 - 4
        ctx.font = 'bold 12px Inter, sans-serif'
        ctx.fillStyle = '#f59e0b'
        ctx.fillText(ann.text, mx, my)
      }

      // 5. Vẽ điểm đỉnh và tên đỉnh
      for (const v of vertMap.values()) {
        ctx.beginPath()
        ctx.arc(v.proj.x, v.proj.y, 3.6, 0, Math.PI * 2)
        ctx.fillStyle = isDark ? '#fb923c' : '#4f46e5'
        ctx.fill()
        ctx.strokeStyle = isDark ? '#09090b' : '#ffffff'
        ctx.lineWidth = 1.4
        ctx.stroke()

        ctx.font = 'bold 13px Inter, sans-serif'
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a'
        ctx.fillText(v.label, v.proj.x + 7, v.proj.y - 6)
      }
    }
  }, [scene, curvedMeshes, yaw, pitch, zoom, viewMode, showGrid, showLabels])

  useEffect(() => {
    renderCanvas()
  }, [renderCanvas])

  useEffect(() => {
    const onResize = () => renderCanvas()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [renderCanvas])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      setZoom((prev) => Math.max(0.55, Math.min(2.1, prev - event.deltaY * 0.001)))
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', handleWheel)
  }, [])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setAutoRotate(false)
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yaw,
      startPitch: pitch,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setYaw(dragRef.current.startYaw + dx * 0.55)
    setPitch(Math.max(-80, Math.min(80, dragRef.current.startPitch + dy * 0.45)))
  }

  const handlePointerUp = () => {
    dragRef.current.active = false
  }

  const handleGenerateAI = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault()
    if (!hasApiKey) {
      toast.warning('Vui lòng cấu hình API Key trong Hồ sơ để dùng tính năng AI tạo hình 3D.')
      return
    }
    const targetPrompt = (customPrompt ?? prompt).trim()
    if (!targetPrompt) {
      toast.warning('Vui lòng nhập mô tả hình không gian 3D cần dựng.')
      return
    }
    if (customPrompt) setPrompt(customPrompt)

    setIsGenerating(true)
    try {
      const res = await apiClient.post('/ai/generate-3d-scene', {
        description: targetPrompt,
      }, { timeout: 70000 })
      const data = res.data?.data as Scene3DData | undefined
      if (data && (data.vertices?.length > 0 || data.curvedSurfaces?.length > 0)) {
        setScene(data)
        setActivePreset('')
        setAutoRotate(true)
        toast.success(`AI đã dựng mô hình 3D: ${data.title}`)
      } else {
        toast.error('AI chưa trả về dữ liệu tọa độ 3D hợp lệ, vui lòng mô tả chi tiết hơn.')
      }
    } catch (err: any) {
      const message = err.response?.data?.message || 'Không thể dựng mô hình 3D bằng AI.'
      if ([402, 422, 503].includes(err.response?.status)) {
        const profile = user?.role === 'admin' || user?.role === 'teacher' ? '/admin/profile' : '/profile'
        toast.error(message, {
          action: { label: 'Mở cấu hình AI', onClick: () => router.push(`${profile}#ai-settings`) },
        })
      } else {
        toast.error(message)
      }
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownloadSnapshot = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `mo-hinh-3d-${Date.now()}.png`
    a.click()
    toast.success('Đã tải ảnh mô hình 3D!')
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-indigo-600 dark:bg-orange-500 text-white flex items-center justify-center shadow-sm">
              <Box className="h-5 w-5" />
            </span>
            Mô phỏng Hình học Không gian 3D AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 mt-1">
            Mô tả hình không gian bằng tiếng Việt để AI dựng khối 3D thực tế — kéo xoay 360°, phóng to/thu nhỏ và xem mặt cắt trực quan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <Badge variant="outline">{provider === 'groq' ? 'Groq' : 'Gemini'}</Badge>
          {!hasApiKey && (
            <Badge className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-3 py-1.5 text-xs gap-1.5">
              <KeyRound className="h-3.5 w-3.5" />
              Chưa có API Key {provider === 'groq' ? 'Groq' : 'Gemini'}
            </Badge>
          )}
        </div>
      </div>

      {/* Thanh nhập mô tả cho AI dựng hình */}
      <form
        onSubmit={(e) => handleGenerateAI(e)}
        className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={prompt}
            disabled={!hasApiKey || isGenerating}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              hasApiKey
                ? 'Nhập mô tả hình không gian (vd: Hình chóp S.ABCD có SA vuông góc với đáy, M là trung điểm SC...)'
                : 'Vui lòng cấu hình API Key trong Hồ sơ để dùng AI tạo hình 3D...'
            }
            className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-950 text-sm text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 disabled:cursor-not-allowed"
          />
          <Button
            type="submit"
            disabled={!hasApiKey || isGenerating}
            className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white font-semibold text-xs sm:text-sm gap-2 shrink-0"
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            AI Dựng hình 3D
          </Button>
        </div>

        {/* Gợi ý nhanh */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-400 dark:text-neutral-500 mr-1">
            Gợi ý AI:
          </span>
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={!hasApiKey || isGenerating}
              onClick={() => handleGenerateAI(undefined, qp)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-50 dark:hover:bg-orange-500/15 text-slate-700 dark:text-neutral-300 hover:text-indigo-700 dark:hover:text-orange-300 border border-slate-200 dark:border-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>
      </form>

      {/* Bố cục chính: Canvas 3D thực tế bên trái + Điều khiển & Công thức bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Khung Canvas 3D */}
        <div className="lg:col-span-8 flex flex-col rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs overflow-hidden">
          {/* Toolbar điều khiển góc nhìn */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950/60">
            <div className="flex items-center gap-1 bg-white dark:bg-neutral-900 p-1 rounded-lg border border-slate-200 dark:border-neutral-800">
              {(
                [
                  { id: 'translucent', label: '3D Trong suốt', icon: Layers },
                  { id: 'solid', label: '3D Đặc', icon: Box },
                  { id: 'wireframe', label: 'Khung dây', icon: Eye },
                ] as const
              ).map((m) => {
                const Icon = m.icon
                const active = viewMode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 dark:bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                  autoRotate
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300'
                }`}
                title="Tự động xoay 360°"
              >
                {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                Xoay 360°
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  showGrid
                    ? 'bg-indigo-50 dark:bg-orange-500/15 border-indigo-200 dark:border-orange-500/30 text-indigo-700 dark:text-orange-300'
                    : 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-500'
                }`}
                title="Bật/tắt lưới không gian"
              >
                <Grid3x3 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  showLabels
                    ? 'bg-indigo-50 dark:bg-orange-500/15 border-indigo-200 dark:border-orange-500/30 text-indigo-700 dark:text-orange-300'
                    : 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-500'
                }`}
                title="Hiện/ẩn tên đỉnh & kích thước"
              >
                <Tag className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.1, z + 0.15))}
                className="p-1.5 rounded-lg border bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 cursor-pointer"
                title="Phóng to"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, z - 0.15))}
                className="p-1.5 rounded-lg border bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 cursor-pointer"
                title="Thu nhỏ"
              >
                <ZoomOut className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setYaw(-32)
                  setPitch(22)
                  setZoom(1.0)
                }}
                className="p-1.5 rounded-lg border bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 cursor-pointer"
                title="Đặt lại góc nhìn"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleDownloadSnapshot}
                className="p-1.5 rounded-lg border bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-emerald-600 dark:text-emerald-400 cursor-pointer"
                title="Tải ảnh PNG góc nhìn hiện tại"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Vùng Canvas 3D */}
          <div ref={containerRef} className="relative h-[420px] sm:h-[480px] w-full">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
            />

            <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-white/85 dark:bg-neutral-900/85 backdrop-blur-xs border border-slate-200/80 dark:border-neutral-700 text-[11px] text-slate-600 dark:text-neutral-300 pointer-events-none">
              Kéo chuột để xoay 360° • Cuộn chuột để phóng to/thu nhỏ
            </div>
          </div>
        </div>

        {/* Cột thông tin, công thức & mẫu cơ bản */}
        <div className="lg:col-span-4 space-y-4">
          {/* Thông tin & công thức của hình đang xem */}
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                {scene.title}
              </h2>
              <Badge variant="outline" className="text-[10px] shrink-0">
                3D Tương tác
              </Badge>
            </div>

            {scene.description && (
              <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed flex items-start gap-1.5">
                <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                <span>{scene.description}</span>
              </p>
            )}

            {scene.formulas && scene.formulas.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                  Công thức & Tính chất
                </div>
                <div className="space-y-1.5">
                  {scene.formulas.map((fm, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-slate-600 dark:text-neutral-400 shrink-0">
                        {fm.label}:
                      </span>
                      <div className="text-slate-900 dark:text-neutral-100 font-semibold overflow-x-auto">
                        <KaTeXRenderer content={`$${fm.latex}$`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Thư viện khối 3D cơ bản xem nhanh */}
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-neutral-200">
              Khối không gian cơ bản (Xem nhanh)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {Object.entries(PRESET_SCENES).map(([key, item]) => {
                const active = activePreset === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActivePreset(key)
                      setScene(item)
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-orange-500/15 border-indigo-300 dark:border-orange-500/40 text-indigo-700 dark:text-orange-300 font-semibold'
                        : 'bg-slate-50/70 dark:bg-neutral-950 border-slate-200/80 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {item.title}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
