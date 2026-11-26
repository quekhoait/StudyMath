'use client'

import React, { forwardRef, useRef, useImperativeHandle, useState } from 'react'
import { Textarea, TextareaProps } from '@/components/ui/textarea'
import { useMathKeyboard } from './MathKeyboardContext'
import { KaTeXRenderer } from './KaTeXRenderer'
import { Keyboard, Eye, EyeOff, Sparkles, Code2 } from 'lucide-react'

export interface MathTextareaProps extends TextareaProps {
  showMathToolbar?: boolean
  showInlinePreview?: boolean
  label?: string
}

export const MathTextarea = forwardRef<HTMLTextAreaElement, MathTextareaProps>(
  (
    {
      className,
      value,
      onChange,
      onFocus,
      onClick,
      placeholder,
      showMathToolbar = true,
      showInlinePreview = true,
      label,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLTextAreaElement>(null)
    useImperativeHandle(ref, () => internalRef.current as HTMLTextAreaElement)

    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    const { openKeyboard, toggleKeyboard, isOpen, activeElement } = useMathKeyboard()
    // Mặc định luôn bật xem trước trực quan để công thức hiển thị ngay lập tức khi chọn ký tự
    const [previewOpen, setPreviewOpen] = useState(true)

    const handleValueChange = (newVal: string) => {
      if (onChangeRef.current) {
        const syntheticEvent = {
          target: { value: newVal, name: props.name },
          currentTarget: { value: newVal, name: props.name },
          preventDefault: () => {},
          stopPropagation: () => {},
        } as unknown as React.ChangeEvent<HTMLTextAreaElement>
        onChangeRef.current(syntheticEvent)
      }
    }

    const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      if (isOpen) {
        openKeyboard(e.target, handleValueChange)
      }
      if (onFocus) onFocus(e)
    }

    const handleClick = (e: React.MouseEvent<HTMLTextAreaElement>) => {
      if (isOpen) {
        openKeyboard(e.currentTarget, handleValueChange)
      }
      if (onClick) onClick(e)
    }

    const isCurrentActive = activeElement === internalRef.current && isOpen
    const strVal = String(value || '')
    const hasMath = strVal.includes('$') || /[\^_\\]/.test(strVal)

    return (
      <div className="space-y-2 w-full">
        {/* THANH CÔNG CỤ TRÊN Ô NHẬP */}
        {showMathToolbar && (
          <div className="flex items-center justify-between text-xs px-0.5">
            {label ? (
              <span className="font-semibold text-slate-700 dark:text-neutral-200">{label}</span>
            ) : (
              <span className="text-[11px] text-slate-500 dark:text-neutral-400">Nội dung câu hỏi (hỗ trợ công thức $...$)</span>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  if (internalRef.current) {
                    toggleKeyboard(internalRef.current, handleValueChange)
                  }
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all ${
                  isCurrentActive
                    ? 'bg-indigo-600 dark:bg-orange-600 text-white border-indigo-700 dark:border-orange-700 shadow-xs ring-1 ring-indigo-400 dark:ring-orange-500/50 font-semibold'
                    : 'bg-white dark:bg-neutral-900 text-indigo-700 dark:text-neutral-200 border-indigo-200 dark:border-neutral-700 hover:bg-indigo-50 dark:hover:bg-neutral-800 shadow-2xs'
                }`}
                title="Bấm để bật/tắt Bàn phím ảo Toán học"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>{isCurrentActive ? 'Đang mở bàn phím' : 'Bàn phím Toán'}</span>
              </button>

              {hasMath && showInlinePreview && (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(!previewOpen)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    previewOpen
                      ? 'bg-indigo-50 dark:bg-neutral-800 text-indigo-700 dark:text-orange-400 border border-indigo-200 dark:border-neutral-700'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-orange-400 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-transparent'
                  }`}
                  title="Bật/tắt hiển thị trực quan công thức KaTeX"
                >
                  {previewOpen ? <Eye className="w-3.5 h-3.5 text-indigo-600 dark:text-orange-400" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{previewOpen ? 'Đang xem trực quan' : 'Xem KaTeX'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Ô NHẬP TEXTAREA */}
        <Textarea
          ref={internalRef}
          value={value}
          onChange={onChange}
          onFocus={handleFocus}
          onClick={handleClick}
          placeholder={placeholder || 'Nhập nội dung hoặc nhấn vào đây để mở Bàn phím Toán học...'}
          className={`${className} transition-all ${
            isCurrentActive ? 'border-indigo-500 ring-2 ring-indigo-100 dark:ring-neutral-800' : ''
          }`}
          {...props}
        />

        {/* HIỂN THỊ TRỰC QUAN CÔNG THỨC KATEX TỨC THÌ (LIVE KATEX PREVIEW) */}
        {hasMath && showInlinePreview && previewOpen && (
          <div className="p-3 bg-gradient-to-r from-indigo-50/80 via-blue-50/50 to-slate-50 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950 border-2 border-indigo-200/90 dark:border-neutral-800 rounded-xl shadow-xs animate-in fade-in-50 duration-200">
            <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-indigo-100 dark:border-neutral-800">
              <span className="text-[11px] font-bold text-indigo-800 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-orange-400" />
                Hiển thị trực quan (KaTeX):
              </span>
              <span className="text-[10px] text-slate-500 dark:text-neutral-400 flex items-center gap-1 bg-white dark:bg-neutral-800 px-2 py-0.5 rounded-full border border-indigo-100 dark:border-neutral-700">
                <Code2 className="w-3 h-3 text-slate-400 dark:text-neutral-500" />
                Đã render công thức chuẩn
              </span>
            </div>
            <div className="text-base text-slate-900 dark:text-neutral-100 overflow-x-auto py-1 leading-relaxed">
              <KaTeXRenderer content={strVal} />
            </div>
          </div>
        )}
      </div>
    )
  }
)

MathTextarea.displayName = 'MathTextarea'
