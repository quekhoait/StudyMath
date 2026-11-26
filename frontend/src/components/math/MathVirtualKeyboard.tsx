'use client'

import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Delete,
  RotateCcw,
  Sparkles,
  Maximize2,
  Minimize2,
  Eye,
  GripHorizontal,
  Box,
} from 'lucide-react'
import { useMathKeyboard } from './MathKeyboardContext'
import { KaTeXRenderer } from './KaTeXRenderer'
import { SpatialGeometry3D } from './SpatialGeometry3D'

interface MathKey {
  id: string
  label: string // KaTeX notation to render on button
  insert: string // LaTeX code to insert
  cursorOffset?: number
  selectLength?: number // Length of placeholder text to select
  wrapPrefix?: string
  wrapSuffix?: string
  description?: string
}

export function MathVirtualKeyboard() {
  const {
    isOpen,
    closeKeyboard,
    insertLatex,
    backspace,
    clearInput,
    activeTab,
    setActiveTab,
    currentValue,
  } = useMathKeyboard()

  const [isMinimized, setIsMinimized] = useState(false)
  const [showPreview, setShowPreview] = useState(true)
  const [mounted, setMounted] = useState(false)

  // Kích thước hình vuông nhỏ gọn (440x440) và vị trí kéo thả tự do
  const BOX_SIZE = 440
  const MIN_WIDTH = 290
  const MIN_HEIGHT = 42
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 24, y: 24 })
  const dragStateRef = useRef<{
    dragging: boolean
    startX: number
    startY: number
    origX: number
    origY: number
  }>({ dragging: false, startX: 0, startY: 0, origX: 24, origY: 24 })

  const clampPos = (x: number, y: number, minimized = isMinimized) => {
    if (typeof window === 'undefined') return { x, y }
    const w = Math.min(minimized ? MIN_WIDTH : BOX_SIZE, window.innerWidth - 16)
    const h = Math.min(minimized ? MIN_HEIGHT : BOX_SIZE, window.innerHeight - 16)
    return {
      x: Math.max(8, Math.min(x, window.innerWidth - w - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - h - 8)),
    }
  }

  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined') {
      const w = Math.min(BOX_SIZE, window.innerWidth - 16)
      const h = Math.min(BOX_SIZE, window.innerHeight - 16)
      setPos({
        x: Math.max(8, window.innerWidth - w - 24),
        y: Math.max(8, window.innerHeight - h - 24),
      })
    }
  }, [])

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => clampPos(prev.x, prev.y, isMinimized))
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [isMinimized])

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return
      const dx = e.clientX - dragStateRef.current.startX
      const dy = e.clientY - dragStateRef.current.startY
      setPos(clampPos(dragStateRef.current.origX + dx, dragStateRef.current.origY + dy))
    }
    const handlePointerUp = () => {
      dragStateRef.current.dragging = false
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [isMinimized])

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Chỉ bắt đầu kéo khi nhấn trực tiếp vào vùng header (không phải nút bấm con)
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        closeKeyboard()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, closeKeyboard])

  if (!isOpen || !mounted) return null

  // Nhóm phím: Đại số & Số mũ (Bấm là nhảy thẳng vào ô nhập, bôi đen sẵn placeholder để gõ sửa ngay!)
  const algebraKeys: MathKey[] = [
    {
      id: 'sqrt',
      label: '\\sqrt{x}',
      insert: '\\sqrt{x}',
      cursorOffset: 6, // Vị trí chữ 'x'
      selectLength: 1, // Bôi đen chữ 'x' như 1 ô nhập để gõ đè y-2 ngay lập tức!
      description: 'Căn bậc hai',
    },
    {
      id: 'frac',
      label: '\\frac{a}{b}',
      insert: '\\frac{a}{b}',
      cursorOffset: 6,
      selectLength: 1, // Bôi đen 'a' ở tử số để gõ ngay!
      description: 'Phân số',
    },
    {
      id: 'pow2',
      label: 'x^2',
      insert: 'x^{2}',
      wrapPrefix: '',
      wrapSuffix: '^{2}',
      description: 'Bình phương',
    },
    {
      id: 'pow3',
      label: 'x^3',
      insert: 'x^{3}',
      wrapPrefix: '',
      wrapSuffix: '^{3}',
      description: 'Lập phương',
    },
    {
      id: 'powN',
      label: 'x^n',
      insert: 'x^{n}',
      wrapPrefix: '',
      wrapSuffix: '^{n}',
      cursorOffset: 3,
      selectLength: 1, // Bôi đen 'n' để người dùng gõ số mũ bất kỳ
      description: 'Số mũ n',
    },
    {
      id: 'sub1',
      label: 'x_1',
      insert: 'x_{1}',
      wrapPrefix: '',
      wrapSuffix: '_{1}',
      description: 'Chỉ số dưới 1',
    },
    {
      id: 'sub2',
      label: 'x_2',
      insert: 'x_{2}',
      wrapPrefix: '',
      wrapSuffix: '_{2}',
      description: 'Chỉ số dưới 2',
    },
    {
      id: 'subN',
      label: 'x_n',
      insert: 'x_{n}',
      wrapPrefix: '',
      wrapSuffix: '_{n}',
      cursorOffset: 3,
      selectLength: 1, // Bôi đen 'n'
      description: 'Chỉ số dưới n',
    },
    {
      id: 'sqrt3',
      label: '\\sqrt[3]{x}',
      insert: '\\sqrt[3]{x}',
      cursorOffset: 9,
      selectLength: 1, // Bôi đen 'x'
      description: 'Căn bậc ba',
    },
    {
      id: 'sqrtN',
      label: '\\sqrt[n]{x}',
      insert: '\\sqrt[n]{x}',
      cursorOffset: 9,
      selectLength: 1, // Bôi đen 'x'
      description: 'Căn bậc n',
    },
    {
      id: 'paren',
      label: '(x)',
      insert: '\\left( x \\right)',
      cursorOffset: 7,
      selectLength: 1, // Bôi đen 'x'
      description: 'Ngoặc tròn',
    },
    {
      id: 'bracket',
      label: '[x]',
      insert: '\\left[ x \\right]',
      cursorOffset: 7,
      selectLength: 1, // Bôi đen 'x'
      description: 'Ngoặc vuông',
    },
    {
      id: 'brace',
      label: '\\{x\\}',
      insert: '\\left\\{ x \\right\\}',
      cursorOffset: 8,
      selectLength: 1, // Bôi đen 'x'
      description: 'Ngoặc nhọn',
    },
    {
      id: 'abs',
      label: '|x|',
      insert: '\\left| x \\right|',
      cursorOffset: 7,
      selectLength: 1, // Bôi đen 'x'
      description: 'Giá trị tuyệt đối',
    },
  ]

  // Nhóm phím: Phép tính & So sánh
  const operatorKeys: MathKey[] = [
    { id: 'plus', label: '+', insert: ' + ', description: 'Cộng' },
    { id: 'minus', label: '-', insert: ' - ', description: 'Trừ' },
    { id: 'pm', label: '\\pm', insert: '\\pm ', description: 'Cộng trừ' },
    { id: 'mp', label: '\\mp', insert: '\\mp ', description: 'Trừ cộng' },
    { id: 'times', label: '\\times', insert: ' \\times ', description: 'Nhân (x)' },
    { id: 'cdot', label: '\\cdot', insert: ' \\cdot ', description: 'Nhân (chấm)' },
    { id: 'div', label: '\\div', insert: ' \\div ', description: 'Chia' },
    { id: 'colon', label: ':', insert: ' : ', description: 'Tỉ số' },
    { id: 'equal', label: '=', insert: ' = ', description: 'Bằng' },
    { id: 'ne', label: '\\neq', insert: ' \\neq ', description: 'Khác' },
    { id: 'lt', label: '<', insert: ' < ', description: 'Nhỏ hơn' },
    { id: 'gt', label: '>', insert: ' > ', description: 'Lớn hơn' },
    { id: 'le', label: '\\le', insert: ' \\le ', description: 'Nhỏ hơn hoặc bằng' },
    { id: 'ge', label: '\\ge', insert: ' \\ge ', description: 'Lớn hơn hoặc bằng' },
    { id: 'approx', label: '\\approx', insert: ' \\approx ', description: 'Xấp xỉ' },
    { id: 'equiv', label: '\\equiv', insert: ' \\equiv ', description: 'Đồng nhất' },
    { id: 'infty', label: '\\infty', insert: '\\infty', description: 'Vô cực' },
    { id: 'percent', label: '\\%', insert: '\\%', description: 'Phần trăm' },
  ]

  // Nhóm phím: Hình học & Vectơ
  const geometryKeys: MathKey[] = [
    {
      id: 'angle_hat',
      label: '\\widehat{ABC}',
      insert: '\\widehat{ABC}',
      cursorOffset: 9,
      selectLength: 3, // Bôi đen 'ABC'
      description: 'Góc có mũ',
    },
    {
      id: 'triangle',
      label: '\\Delta ABC',
      insert: '\\Delta ABC',
      cursorOffset: 7,
      selectLength: 3, // Bôi đen 'ABC'
      description: 'Tam giác ABC',
    },
    {
      id: 'vec',
      label: '\\vec{AB}',
      insert: '\\vec{AB}',
      cursorOffset: 5,
      selectLength: 2, // Bôi đen 'AB'
      description: 'Vectơ AB',
    },
    {
      id: 'degree',
      label: '90^\\circ',
      insert: '90^\\circ',
      wrapPrefix: '',
      wrapSuffix: '^\\circ',
      cursorOffset: 0,
      selectLength: 2,
      description: 'Độ (°)',
    },
    { id: 'perp', label: '\\perp', insert: ' \\perp ', description: 'Vuông góc' },
    { id: 'parallel', label: '\\parallel', insert: ' \\parallel ', description: 'Song song' },
    { id: 'sim', label: '\\sim', insert: ' \\sim ', description: 'Đồng dạng' },
    { id: 'cong', label: '\\cong', insert: ' \\cong ', description: 'Bằng nhau (hình)' },
    { id: 'pi', label: '\\pi', insert: '\\pi', description: 'Số Pi' },
    { id: 'angle_sym', label: '\\angle A', insert: '\\angle A', description: 'Ký hiệu góc' },
  ]

  // Nhóm phím: Hệ phương trình & Biểu thức
  const systemKeys: MathKey[] = [
    {
      id: 'cases2',
      label: '\\begin{cases} ax+by=c \\\\ dx+ey=f \\end{cases}',
      insert: '\\begin{cases} ax + by = c \\\\ dx + ey = f \\end{cases}',
      cursorOffset: 14,
      selectLength: 11, // Bôi đen 'ax + by = c' để gõ ngay phương trình 1!
      description: 'Hệ 2 phương trình',
    },
    {
      id: 'cases3',
      label: '\\begin{cases} PT_1 \\\\ PT_2 \\\\ PT_3 \\end{cases}',
      insert: '\\begin{cases} a_1x + b_1y + c_1z = d_1 \\\\ a_2x + b_2y + c_2z = d_2 \\\\ a_3x + b_3y + c_3z = d_3 \\end{cases}',
      cursorOffset: 14,
      selectLength: 21,
      description: 'Hệ 3 phương trình',
    },
    {
      id: 'brackets_or',
      label: '\\left[ \\begin{array}{l} x=a \\\\ x=b \\end{array} \\right.',
      insert: '\\left[ \\begin{array}{l} x = a \\\\ x = b \\end{array} \\right.',
      cursorOffset: 25,
      selectLength: 5, // Bôi đen 'x = a'
      description: 'Hoặc [ x = a',
    },
    {
      id: 'hang_dang_thuc_1',
      label: '(a+b)^2',
      insert: '(a + b)^2 = a^2 + 2ab + b^2',
      cursorOffset: 1,
      selectLength: 5,
      description: 'Bình phương một tổng',
    },
    {
      id: 'hang_dang_thuc_2',
      label: 'a^2-b^2',
      insert: 'a^2 - b^2 = (a - b)(a + b)',
      cursorOffset: 0,
      selectLength: 7,
      description: 'Hiệu hai bình phương',
    },
  ]

  // Nhóm phím: Tập hợp & Logic
  const setKeys: MathKey[] = [
    { id: 'in', label: '\\in', insert: ' \\in ', description: 'Thuộc' },
    { id: 'notin', label: '\\notin', insert: ' \\notin ', description: 'Không thuộc' },
    { id: 'subset', label: '\\subset', insert: ' \\subset ', description: 'Tập con' },
    { id: 'cup', label: '\\cup', insert: ' \\cup ', description: 'Hợp' },
    { id: 'cap', label: '\\cap', insert: ' \\cap ', description: 'Giao' },
    { id: 'setminus', label: '\\setminus', insert: ' \\setminus ', description: 'Hiệu' },
    { id: 'emptyset', label: '\\varnothing', insert: '\\varnothing', description: 'Tập rỗng' },
    { id: 'implies', label: '\\implies', insert: ' \\implies ', description: 'Suy ra' },
    { id: 'iff', label: '\\iff', insert: ' \\iff ', description: 'Tương đương' },
    { id: 'forall', label: '\\forall', insert: '\\forall ', description: 'Với mọi' },
    { id: 'exists', label: '\\exists', insert: '\\exists ', description: 'Tồn tại' },
    { id: 'real', label: '\\mathbb{R}', insert: '\\mathbb{R}', description: 'Tập số thực' },
    { id: 'natural', label: '\\mathbb{N}', insert: '\\mathbb{N}', description: 'Tập số tự nhiên' },
    { id: 'integer', label: '\\mathbb{Z}', insert: '\\mathbb{Z}', description: 'Tập số nguyên' },
    { id: 'rational', label: '\\mathbb{Q}', insert: '\\mathbb{Q}', description: 'Tập số hữu tỉ' },
  ]

  // Nhóm phím: Ký tự Hy Lạp
  const greekKeys: MathKey[] = [
    { id: 'alpha', label: '\\alpha', insert: '\\alpha', description: 'Alpha' },
    { id: 'beta', label: '\\beta', insert: '\\beta', description: 'Beta' },
    { id: 'gamma', label: '\\gamma', insert: '\\gamma', description: 'Gamma' },
    { id: 'Delta', label: '\\Delta', insert: '\\Delta', description: 'Delta lớn' },
    { id: 'delta', label: '\\delta', insert: '\\delta', description: 'Delta nhỏ' },
    { id: 'theta', label: '\\theta', insert: '\\theta', description: 'Theta' },
    { id: 'lambda', label: '\\lambda', insert: '\\lambda', description: 'Lambda' },
    { id: 'mu', label: '\\mu', insert: '\\mu', description: 'Mu' },
    { id: 'pi_gr', label: '\\pi', insert: '\\pi', description: 'Pi' },
    { id: 'sigma', label: '\\sigma', insert: '\\sigma', description: 'Sigma' },
    { id: 'omega', label: '\\omega', insert: '\\omega', description: 'Omega' },
    { id: 'Omega_gr', label: '\\Omega', insert: '\\Omega', description: 'Omega lớn' },
  ]

  const tabs = [
    { id: 'algebra', title: 'Đại số', icon: '📐', keys: algebraKeys },
    { id: 'operators', title: 'Phép tính', icon: '➕', keys: operatorKeys },
    { id: 'geometry', title: 'Hình học', icon: '📏', keys: geometryKeys },
    { id: 'spatial3d', title: 'Hình 2D/3D', icon: '🧊', keys: [] as MathKey[] },
    { id: 'system', title: 'Hệ PT', icon: '🔢', keys: systemKeys },
    { id: 'sets', title: 'Tập hợp', icon: '🎯', keys: setKeys },
    { id: 'greek', title: 'Hy Lạp', icon: '𝛂', keys: greekKeys },
  ]

  const currentTabObj = tabs.find((t) => t.id === activeTab) || tabs[0]

  return createPortal(
    <div
      data-math-keyboard="true"
      className="math-virtual-keyboard fixed z-[99999] pointer-events-auto bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-2 border-indigo-500/80 dark:border-neutral-700 rounded-2xl shadow-[0_14px_42px_rgba(0,0,0,0.35)] flex flex-col overflow-hidden select-none"
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: isMinimized ? '290px' : 'min(440px, calc(100vw - 16px))',
        height: isMinimized ? '42px' : 'min(440px, calc(100vh - 16px))',
        pointerEvents: 'auto',
      }}
    >
      {/* THANH TIÊU ĐỀ KÉO THẢ TỰ DO */}
      <div
        onPointerDown={handleHeaderPointerDown}
        className="flex items-center justify-between px-2.5 h-[40px] shrink-0 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950 text-white cursor-grab active:cursor-grabbing touch-none select-none"
        title="Giữ chuột để kéo bàn phím tới bất kỳ vị trí nào"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs font-bold text-amber-400 truncate">
            ⌨️ Bàn phím Toán
          </span>
        </div>

        {/* NÚT THAO TÁC NHANH VÀ ĐÓNG */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertLatex('$', 1, '$', '$')}
            className="px-1.5 py-0.5 text-[11px] bg-indigo-500/30 hover:bg-indigo-500 text-indigo-200 hover:text-white rounded border border-indigo-400/40 font-mono font-bold transition-all cursor-pointer"
            title="Bọc công thức $...$"
          >
            $...$
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowPreview(!showPreview)}
            className={`p-1 rounded text-xs transition-colors cursor-pointer ${
              showPreview ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
            }`}
            title="Bật/tắt xem trước KaTeX"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const nextMin = !isMinimized
              setIsMinimized(nextMin)
              setPos((prev) => clampPos(prev.x, prev.y, nextMin))
            }}
            className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
            title={isMinimized ? 'Mở rộng bàn phím' : 'Thu gọn bàn phím'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={closeKeyboard}
            className="p-1 text-slate-300 hover:text-red-400 hover:bg-red-500/20 rounded transition-colors cursor-pointer"
            title="Đóng bàn phím ảo (ESC)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* THANH TABS DANH MỤC NHỎ GỌN */}
      {!isMinimized && (
        <div className="flex items-center gap-1 px-2 py-1.5 bg-slate-900/95 dark:bg-neutral-950 border-t border-white/10 overflow-x-auto scrollbar-none shrink-0">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab
            return (
              <button
                key={tab.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 dark:bg-orange-600 text-white shadow-xs font-semibold'
                    : 'text-slate-300 dark:text-neutral-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.id === 'spatial3d' ? <Box className="w-3 h-3" /> : <span>{tab.icon}</span>}
                <span>{tab.title}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* THANH XEM TRƯỚC KATEX GỌN NHẸ */}
      {!isMinimized && showPreview && activeTab !== 'spatial3d' && (
        <div className="px-2.5 py-1.5 bg-indigo-50/90 dark:bg-neutral-900 border-b border-indigo-200 dark:border-neutral-800 flex items-center gap-2 shrink-0">
          <Sparkles className="w-3 h-3 text-indigo-600 dark:text-orange-400 shrink-0" />
          <div className="overflow-x-auto text-slate-900 dark:text-neutral-100 font-medium px-2 py-0.5 bg-white dark:bg-neutral-950 rounded-md border border-indigo-200/80 dark:border-neutral-800 flex-1 min-h-[26px] flex items-center text-xs">
            {currentValue ? (
              <KaTeXRenderer content={currentValue} />
            ) : (
              <span className="text-slate-400 dark:text-neutral-500 italic text-[11px] truncate">
                Xem trước công thức KaTeX...
              </span>
            )}
          </div>
        </div>
      )}

      {/* NỘI DUNG CHÍNH BÊN TRONG KHUNG VUÔNG */}
      {!isMinimized && (
        <div className="flex-1 min-h-0 p-2 bg-slate-100 dark:bg-neutral-950/60 flex flex-col gap-2 overflow-hidden">
          {activeTab === 'spatial3d' ? (
            <SpatialGeometry3D onInsertLatex={(latex) => insertLatex(latex)} />
          ) : (
            <>
              {/* LƯỚI PHÍM TOÁN HỌC */}
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-4 gap-1 p-1.5 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-800 shadow-inner content-start">
                {currentTabObj.keys.map((key) => (
                  <button
                    key={key.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      insertLatex(key.insert, key.cursorOffset, key.wrapPrefix, key.wrapSuffix, key.selectLength)
                    }}
                    className="h-11 flex flex-col items-center justify-center p-1 rounded-lg border border-slate-200 dark:border-neutral-800 bg-gradient-to-b from-white to-slate-50 dark:from-neutral-800 dark:to-neutral-900 hover:from-indigo-50 hover:to-indigo-100 dark:hover:from-neutral-700 dark:hover:to-neutral-800 hover:border-indigo-400 dark:hover:border-orange-500 active:scale-95 text-slate-800 dark:text-neutral-100 transition-all shadow-2xs group cursor-pointer pointer-events-auto"
                    title={key.description || key.label}
                  >
                    <div className="pointer-events-none scale-85">
                      <KaTeXRenderer content={`$${key.label}$`} />
                    </div>
                    {key.description && (
                      <span className="text-[9px] text-slate-400 dark:text-neutral-400 group-hover:text-indigo-600 dark:group-hover:text-orange-400 truncate max-w-full px-0.5 pointer-events-none leading-tight">
                        {key.description}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* BÀN PHÍM SỐ & BIẾN NHANH GỌN BÊN DƯỚI */}
              <div className="shrink-0 flex flex-col gap-1 bg-white dark:bg-neutral-900 p-1.5 rounded-xl border border-slate-200 dark:border-neutral-800 shadow-inner">
                {/* Hàng biến số + điều khiển */}
                <div className="grid grid-cols-9 gap-1">
                  {['x', 'y', 'z', 'a', 'b', 'c'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertLatex(v)}
                      className="h-6 rounded bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-100 dark:hover:bg-neutral-700 hover:text-indigo-700 dark:hover:text-orange-400 font-serif italic text-xs font-bold border border-slate-200 dark:border-neutral-700 transition-all active:scale-95 text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      {v}
                    </button>
                  ))}
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertLatex(' ')}
                    className="h-6 text-[10px] font-medium rounded bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700 cursor-pointer"
                    title="Dấu cách"
                  >
                    ␣
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={backspace}
                    className="h-6 flex items-center justify-center rounded bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 cursor-pointer"
                    title="Xóa lùi (Backspace)"
                  >
                    <Delete className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={clearInput}
                    className="h-6 flex items-center justify-center rounded bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60 cursor-pointer"
                    title="Xóa hết"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                {/* Hàng số 0-9 & phép tính cơ bản */}
                <div className="grid grid-cols-8 gap-1">
                  {[
                    { label: '7', val: '7' },
                    { label: '8', val: '8' },
                    { label: '9', val: '9' },
                    { label: '+', val: ' + ' },
                    { label: '4', val: '4' },
                    { label: '5', val: '5' },
                    { label: '6', val: '6' },
                    { label: '-', val: ' - ' },
                    { label: '1', val: '1' },
                    { label: '2', val: '2' },
                    { label: '3', val: '3' },
                    { label: '×', val: ' \\times ' },
                    { label: '0', val: '0' },
                    { label: '.', val: '.' },
                    { label: '=', val: ' = ' },
                    { label: '÷', val: ' \\div ' },
                  ].map((num) => (
                    <button
                      key={num.label}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertLatex(num.val)}
                      className="h-6 rounded bg-slate-50 dark:bg-neutral-800/80 hover:bg-indigo-50 dark:hover:bg-neutral-700 hover:border-indigo-300 dark:hover:border-orange-500 font-semibold text-xs border border-slate-200 dark:border-neutral-700 transition-all active:scale-95 text-slate-800 dark:text-neutral-100 cursor-pointer"
                    >
                      {num.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>,
    document.body
  )
}
