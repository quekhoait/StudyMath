'use client'

import React, { forwardRef, useRef, useImperativeHandle } from 'react'
import { Input, InputProps } from '@/components/ui/input'
import { useMathKeyboard } from './MathKeyboardContext'
import { KaTeXRenderer } from './KaTeXRenderer'
import { Keyboard, Sparkles } from 'lucide-react'

export interface MathInputProps extends InputProps {
  showMathButton?: boolean
  showInlinePreview?: boolean
}

export const MathInput = forwardRef<HTMLInputElement, MathInputProps>(
  (
    {
      className,
      value,
      onChange,
      onFocus,
      onClick,
      placeholder,
      showMathButton = true,
      showInlinePreview = true,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLInputElement>(null)
    useImperativeHandle(ref, () => internalRef.current as HTMLInputElement)

    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    const { openKeyboard, toggleKeyboard, isOpen, activeElement } = useMathKeyboard()

    const handleValueChange = (newVal: string) => {
      if (onChangeRef.current) {
        const syntheticEvent = {
          target: { value: newVal, name: props.name },
          currentTarget: { value: newVal, name: props.name },
          preventDefault: () => {},
          stopPropagation: () => {},
        } as unknown as React.ChangeEvent<HTMLInputElement>
        onChangeRef.current(syntheticEvent)
      }
    }

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      openKeyboard(e.target, handleValueChange)
      if (onFocus) onFocus(e)
    }

    const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
      openKeyboard(e.currentTarget, handleValueChange)
      if (onClick) onClick(e)
    }

    const isCurrentActive = activeElement === internalRef.current && isOpen
    const strVal = String(value || '')
    const hasMath = strVal.includes('$') || /[\^_\\]/.test(strVal)

    return (
      <div className="w-full space-y-1">
        <div className="relative w-full">
          <Input
            ref={internalRef}
            value={value}
            onChange={onChange}
            onFocus={handleFocus}
            onClick={handleClick}
            placeholder={placeholder}
            className={`${className} ${showMathButton ? 'pr-8' : ''} transition-all ${
              isCurrentActive ? 'border-indigo-500 ring-2 ring-indigo-100' : ''
            }`}
            {...props}
          />

          {showMathButton && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                if (internalRef.current) {
                  toggleKeyboard(internalRef.current, handleValueChange)
                }
              }}
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded transition-colors ${
                isCurrentActive ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-600'
              }`}
              title="Bật bàn phím ảo Toán học"
            >
              <Keyboard className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* HIỂN THỊ TRỰC QUAN KATEX TRỰC TIẾP DƯỚI Ô NHẬP */}
        {hasMath && showInlinePreview && (
          <div className="px-2.5 py-1 bg-gradient-to-r from-indigo-50/90 to-blue-50/70 border border-indigo-200 rounded-md text-xs text-slate-900 flex items-center gap-1.5 shadow-2xs animate-in fade-in-50 duration-150">
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-indigo-600" />
              KaTeX:
            </span>
            <div className="overflow-x-auto py-0.5 font-medium leading-relaxed">
              <KaTeXRenderer content={strVal} />
            </div>
          </div>
        )}
      </div>
    )
  }
)

MathInput.displayName = 'MathInput'
