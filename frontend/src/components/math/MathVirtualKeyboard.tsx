'use client'

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Delete,
  RotateCcw,
  Sparkles,
  Maximize2,
  Minimize2,
  Eye,
} from 'lucide-react'
import { useMathKeyboard } from './MathKeyboardContext'
import { KaTeXRenderer } from './KaTeXRenderer'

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

  useEffect(() => {
    setMounted(true)
  }, [])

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
    { id: 'algebra', title: 'Đại số & Phân số', icon: '📐', keys: algebraKeys },
    { id: 'operators', title: 'Phép tính & So sánh', icon: '➕', keys: operatorKeys },
    { id: 'geometry', title: 'Hình học & Góc', icon: '📐', keys: geometryKeys },
    { id: 'system', title: 'Hệ phương trình', icon: '🔢', keys: systemKeys },
    { id: 'sets', title: 'Tập hợp & Logic', icon: '🎯', keys: setKeys },
    { id: 'greek', title: 'Ký tự Hy Lạp', icon: '𝛂', keys: greekKeys },
  ]

  const currentTabObj = tabs.find((t) => t.id === activeTab) || tabs[0]

  return createPortal(
    <div
      data-math-keyboard="true"
      className="math-virtual-keyboard fixed bottom-0 left-0 right-0 z-[99999] pointer-events-auto bg-white/95 backdrop-blur-md border-t-2 border-indigo-600 shadow-[0_-10px_40px_rgba(0,0,0,0.35)] transition-all duration-300 ease-in-out select-none"
      style={{ maxHeight: isMinimized ? '44px' : '400px', pointerEvents: 'auto' }}
    >
      {/* THANH TIÊU ĐỀ & TABS CÔNG CỤ */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white select-none">
        <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-none">
          <span className="text-xs font-bold text-amber-400 flex items-center gap-1 shrink-0 mr-1">
            ⌨️ Bàn phím Toán
          </span>

          {tabs.map((tab) => {
            const isActive = tab.id === activeTab
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.title}</span>
              </button>
            )
          })}
        </div>

        {/* NÚT THAO TÁC NHANH VÀ ĐÓNG */}
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {/* Nút bọc inline $...$ */}
          <button
            type="button"
            onClick={() => insertLatex('$', 1, '$', '$')}
            className="px-2 py-0.5 text-xs bg-indigo-500/30 hover:bg-indigo-500 text-indigo-200 hover:text-white rounded border border-indigo-400/40 font-mono font-bold transition-all"
            title="Bọc công thức $...$"
          >
            $...$
          </button>

          {/* Bật/tắt xem trước */}
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className={`p-1 rounded text-xs transition-colors ${
              showPreview ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
            }`}
            title="Xem trước kết quả KaTeX"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {/* Thu nhỏ/Phóng to */}
          <button
            type="button"
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
            title={isMinimized ? 'Mở rộng bàn phím' : 'Thu nhỏ bàn phím'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Nút đóng */}
          <button
            type="button"
            onClick={closeKeyboard}
            className="p-1 text-slate-300 hover:text-red-400 hover:bg-red-500/20 rounded transition-colors ml-1"
            title="Đóng bàn phím ảo (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* THANH XEM TRƯỚC KATEX TRỰC TIẾP TO RÕ TRÊN ĐỈNH BÀN PHÍM */}
      {!isMinimized && showPreview && (
        <div className="px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-100/90 via-blue-50 to-indigo-50 border-b border-indigo-200 flex items-center gap-2.5 shadow-2xs">
          <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider shrink-0 flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md border border-indigo-200 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            Hiển thị KaTeX:
          </span>
          <div className="overflow-x-auto text-slate-900 font-medium py-1 px-3 bg-white rounded-lg border border-indigo-200/80 flex-1 min-h-[36px] flex items-center text-sm sm:text-base shadow-2xs">
            {currentValue ? (
              <KaTeXRenderer content={currentValue} />
            ) : (
              <span className="text-slate-400 italic text-xs">
                Chưa có nội dung. Bấm các phím toán học bên dưới để chèn và xem trước ngay lập tức...
              </span>
            )}
          </div>
        </div>
      )}

      {/* NỘI DUNG CHÍNH: LƯỚI PHÍM TOÁN + BÀN PHÍM SỐ */}
      {!isMinimized && (
        <div className="p-2 sm:p-3 bg-slate-100 flex flex-col md:flex-row gap-3">
          {/* CỘT TRÁI: LƯỚI PHÍM TOÁN (Click là chèn thẳng vào ô input ngay lập tức!) */}
          <div className="flex-1 flex flex-col gap-2">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-1.5 max-h-48 overflow-y-auto p-1 bg-white rounded-xl border border-slate-200 shadow-inner">
              {currentTabObj.keys.map((key) => (
                <button
                  key={key.id}
                  type="button"
                  onMouseDown={(e) => {
                    // Ngăn textarea bị mất focus khi click chuột
                    e.preventDefault()
                  }}
                  onClick={() => {
                    insertLatex(key.insert, key.cursorOffset, key.wrapPrefix, key.wrapSuffix, key.selectLength)
                  }}
                  className="h-11 sm:h-12 flex flex-col items-center justify-center p-1 rounded-lg border border-slate-200 bg-gradient-to-b from-white to-slate-50 hover:from-indigo-50 hover:to-indigo-100 hover:border-indigo-400 active:scale-95 text-slate-800 transition-all shadow-xs group cursor-pointer pointer-events-auto"
                  title={key.description || key.label}
                >
                  <div className="pointer-events-none scale-90 sm:scale-95">
                    <KaTeXRenderer content={`$${key.label}$`} />
                  </div>
                  {key.description && (
                    <span className="text-[9px] text-slate-400 group-hover:text-indigo-600 truncate max-w-full px-0.5 pointer-events-none">
                      {key.description}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* CỘT PHẢI: BÀN PHÍM SỐ & BIẾN NHANH (NUMPAD & VARIABLES) */}
          <div className="w-full md:w-56 shrink-0 flex flex-col gap-1.5 bg-white p-2 rounded-xl border border-slate-200 shadow-inner">
            {/* Hàng biến số nhanh: x, y, z, a, b, c */}
            <div className="grid grid-cols-6 gap-1">
              {['x', 'y', 'z', 'a', 'b', 'c'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertLatex(v)}
                  className="h-8 rounded bg-slate-100 hover:bg-indigo-100 hover:text-indigo-700 font-serif italic text-xs font-bold border border-slate-200 transition-all active:scale-95 text-slate-700 cursor-pointer pointer-events-auto"
                >
                  {v}
                </button>
              ))}
            </div>

            {/* Bàn phím số Numpad + Phép tính */}
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: '7', val: '7' },
                { label: '8', val: '8' },
                { label: '9', val: '9' },
                { label: '÷', val: ' \\div ' },
                { label: '4', val: '4' },
                { label: '5', val: '5' },
                { label: '6', val: '6' },
                { label: '×', val: ' \\times ' },
                { label: '1', val: '1' },
                { label: '2', val: '2' },
                { label: '3', val: '3' },
                { label: '-', val: ' - ' },
                { label: '0', val: '0' },
                { label: '.', val: '.' },
                { label: '=', val: ' = ' },
                { label: '+', val: ' + ' },
              ].map((num) => (
                <button
                  key={num.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertLatex(num.val)}
                  className="h-7 rounded bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 font-semibold text-xs border border-slate-200 transition-all active:scale-95 text-slate-800 cursor-pointer pointer-events-auto"
                >
                  {num.label}
                </button>
              ))}
            </div>

            {/* Phím xóa, xóa hết, dấu cách */}
            <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-100">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertLatex(' ')}
                className="h-7 text-xs font-medium rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border transition-all cursor-pointer pointer-events-auto"
                title="Dấu cách (Space)"
              >
                Space
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={backspace}
                className="h-7 flex items-center justify-center rounded bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-medium transition-all active:scale-95 cursor-pointer pointer-events-auto"
                title="Xóa ký tự (Backspace)"
              >
                <Delete className="w-3.5 h-3.5 mr-0.5" /> Xóa
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearInput}
                className="h-7 flex items-center justify-center rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-medium transition-all active:scale-95 cursor-pointer pointer-events-auto"
                title="Xóa toàn bộ nội dung"
              >
                <RotateCcw className="w-3 h-3 mr-0.5" /> Xóa hết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
