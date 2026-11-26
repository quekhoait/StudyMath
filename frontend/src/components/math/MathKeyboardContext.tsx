'use client'

import React, { createContext, useContext, useState, useRef, useCallback } from 'react'

export interface MathKeyboardContextType {
  isOpen: boolean
  activeElement: HTMLTextAreaElement | HTMLInputElement | null
  currentValue: string
  activeTab: string
  setActiveTab: (tab: string) => void
  openKeyboard: (
    element: HTMLTextAreaElement | HTMLInputElement,
    onValueChange?: (val: string) => void
  ) => void
  closeKeyboard: () => void
  toggleKeyboard: (
    element?: HTMLTextAreaElement | HTMLInputElement,
    onValueChange?: (val: string) => void
  ) => void
  insertLatex: (
    template: string,
    cursorOffset?: number,
    wrapPrefix?: string,
    wrapSuffix?: string,
    selectLength?: number
  ) => void
  backspace: () => void
  clearInput: () => void
  hasImageTarget: boolean
  openGeometryDrawer: (onImportImage: (imageUrl: string) => void) => void
  importImageToTarget: (imageUrl: string) => void
  clearImageTarget: () => void
}

const MathKeyboardContext = createContext<MathKeyboardContextType | null>(null)

export function MathKeyboardProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('algebra')
  const [currentValue, setCurrentValue] = useState('')
  const activeElementRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null)
  const onValueChangeRef = useRef<((val: string) => void) | null>(null)
  const onImportImageRef = useRef<((imageUrl: string) => void) | null>(null)
  const [hasImageTarget, setHasImageTarget] = useState(false)

  const openKeyboard = useCallback(
    (
      element: HTMLTextAreaElement | HTMLInputElement,
      onValueChange?: (val: string) => void
    ) => {
      activeElementRef.current = element
      if (onValueChange) {
        onValueChangeRef.current = onValueChange
      }
      setCurrentValue(element.value || '')
      setIsOpen(true)
    },
    []
  )

  const closeKeyboard = useCallback(() => {
    setIsOpen(false)
  }, [])

  const openGeometryDrawer = useCallback((onImportImage: (imageUrl: string) => void) => {
    onImportImageRef.current = onImportImage
    setHasImageTarget(true)
    setActiveTab('spatial3d')
    setIsOpen(true)
  }, [])

  const importImageToTarget = useCallback((imageUrl: string) => {
    if (onImportImageRef.current) {
      onImportImageRef.current(imageUrl)
    }
  }, [])

  const clearImageTarget = useCallback(() => {
    onImportImageRef.current = null
    setHasImageTarget(false)
  }, [])

  const toggleKeyboard = useCallback(
    (
      element?: HTMLTextAreaElement | HTMLInputElement,
      onValueChange?: (val: string) => void
    ) => {
      if (element) {
        if (isOpen && activeElementRef.current === element) {
          setIsOpen(false)
        } else {
          openKeyboard(element, onValueChange)
        }
      } else {
        setIsOpen((prev) => !prev)
      }
    },
    [isOpen, openKeyboard]
  )

  const insertLatex = useCallback(
    (
      template: string,
      cursorOffset?: number,
      wrapPrefix?: string,
      wrapSuffix?: string,
      selectLength?: number
    ) => {
      let el = activeElementRef.current
      if (!el || !document.contains(el)) {
        // Tự động tìm textarea/input đang hoạt động trong Modal hoặc trên trang
        const focused = document.activeElement
        if (focused && (focused instanceof HTMLTextAreaElement || focused instanceof HTMLInputElement)) {
          el = focused
          activeElementRef.current = focused
        } else {
          const fallback =
            document.querySelector('[role="dialog"] textarea') ||
            document.querySelector('textarea:focus') ||
            document.querySelector('textarea') ||
            document.querySelector('[role="dialog"] input')
          if (fallback instanceof HTMLTextAreaElement || fallback instanceof HTMLInputElement) {
            el = fallback
            activeElementRef.current = fallback
          }
        }
      }

      if (!el) {
        console.warn('MathKeyboard: Không tìm thấy ô nhập nào để chèn công thức!')
        return
      }

      const start = el.selectionStart ?? el.value.length
      const end = el.selectionEnd ?? el.value.length
      const originalValue = el.value || ''
      const selectedText = originalValue.substring(start, end)

      let insertion = template
      let targetCursorStart = start + template.length
      let targetCursorEnd = targetCursorStart

      if (selectedText && (wrapPrefix !== undefined || wrapSuffix !== undefined)) {
        insertion = `${wrapPrefix || ''}${selectedText}${wrapSuffix || ''}`
        targetCursorStart = start + insertion.length
        targetCursorEnd = targetCursorStart
      } else if (cursorOffset !== undefined) {
        targetCursorStart = start + cursorOffset
        targetCursorEnd = selectLength ? targetCursorStart + selectLength : targetCursorStart
      }

      // Kiểm tra xem vị trí con trỏ có đang nằm trong cặp dấu $...$ hay không
      const beforeCursor = originalValue.substring(0, start)
      const dollarMatches = beforeCursor.match(/\$/g)
      const isInsideDollar = dollarMatches ? dollarMatches.length % 2 === 1 : false

      // Nếu không nằm trong $...$ và là một công thức LaTeX (có ký tự đặc biệt hoặc lệnh \)
      // thì tự động bọc trong $...$ để KaTeX hiển thị chuẩn
      const needsDollarWrap =
        !isInsideDollar &&
        (insertion.includes('\\') || /[\^_{}]/.test(insertion)) &&
        !insertion.startsWith('$')

      if (needsDollarWrap) {
        const wrapped = `$${insertion}$`
        if (cursorOffset !== undefined) {
          targetCursorStart = start + 1 + cursorOffset
          targetCursorEnd = selectLength ? targetCursorStart + selectLength : targetCursorStart
        } else {
          targetCursorStart = start + wrapped.length - 1
          targetCursorEnd = targetCursorStart
        }
        insertion = wrapped
      }

      const newValue = originalValue.substring(0, start) + insertion + originalValue.substring(end)

      // 1. Gọi trực tiếp callback onChange của React component để cập nhật state ngay lập tức!
      if (onValueChangeRef.current) {
        try {
          onValueChangeRef.current(newValue)
        } catch (e) {
          console.error('Error invoking onValueChange callback:', e)
        }
      }

      // 2. Cập nhật DOM element và React internal valueTracker
      try {
        const tracker = (el as any)._valueTracker
        if (tracker) {
          tracker.setValue(originalValue)
        }
      } catch {}

      const prototype =
        el instanceof HTMLTextAreaElement
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set

      if (nativeSetter) {
        nativeSetter.call(el, newValue)
      } else {
        el.value = newValue
      }

      // 3. Dispatch sự kiện input và change
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))

      setCurrentValue(newValue)

      // 4. Giữ focus vào ô input và bôi đen vị trí placeholder để người dùng có thể edit ngay lập tức!
      setTimeout(() => {
        if (el) {
          el.focus()
          el.setSelectionRange(targetCursorStart, targetCursorEnd)
        }
      }, 10)
    },
    []
  )

  const backspace = useCallback(() => {
    let el = activeElementRef.current
    if (!el || !document.contains(el)) {
      const fallback =
        document.querySelector('[role="dialog"] textarea') ||
        document.querySelector('textarea:focus') ||
        document.querySelector('textarea')
      if (fallback instanceof HTMLTextAreaElement || fallback instanceof HTMLInputElement) {
        el = fallback
        activeElementRef.current = fallback
      }
    }
    if (!el) return

    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    const originalValue = el.value || ''

    if (start === 0 && end === 0) return

    let deleteStart = start
    let deleteEnd = end

    if (start === end) {
      deleteStart = Math.max(0, start - 1)
    }

    const newValue = originalValue.substring(0, deleteStart) + originalValue.substring(deleteEnd)

    if (onValueChangeRef.current) {
      try {
        onValueChangeRef.current(newValue)
      } catch {}
    }

    try {
      const tracker = (el as any)._valueTracker
      if (tracker) {
        tracker.setValue(originalValue)
      }
    } catch {}

    const prototype =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype
    const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set

    if (nativeSetter) {
      nativeSetter.call(el, newValue)
    } else {
      el.value = newValue
    }

    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    setCurrentValue(newValue)

    setTimeout(() => {
      if (el) {
        el.focus()
        el.setSelectionRange(deleteStart, deleteStart)
      }
    }, 10)
  }, [])

  const clearInput = useCallback(() => {
    let el = activeElementRef.current
    if (!el || !document.contains(el)) {
      const fallback =
        document.querySelector('[role="dialog"] textarea') ||
        document.querySelector('textarea:focus') ||
        document.querySelector('textarea')
      if (fallback instanceof HTMLTextAreaElement || fallback instanceof HTMLInputElement) {
        el = fallback
        activeElementRef.current = fallback
      }
    }
    if (!el) return

    if (onValueChangeRef.current) {
      try {
        onValueChangeRef.current('')
      } catch {}
    }

    try {
      const tracker = (el as any)._valueTracker
      if (tracker) {
        tracker.setValue(el.value)
      }
    } catch {}

    const prototype =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype
    const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set

    if (nativeSetter) {
      nativeSetter.call(el, '')
    } else {
      el.value = ''
    }

    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    setCurrentValue('')

    setTimeout(() => {
      if (el) {
        el.focus()
        el.setSelectionRange(0, 0)
      }
    }, 10)
  }, [])

  return (
    <MathKeyboardContext.Provider
      value={{
        isOpen,
        activeElement: activeElementRef.current,
        currentValue,
        activeTab,
        setActiveTab,
        openKeyboard,
        closeKeyboard,
        toggleKeyboard,
        insertLatex,
        backspace,
        clearInput,
        hasImageTarget,
        openGeometryDrawer,
        importImageToTarget,
        clearImageTarget,
      }}
    >
      {children}
    </MathKeyboardContext.Provider>
  )
}

export function useMathKeyboard() {
  const context = useContext(MathKeyboardContext)
  if (!context) {
    throw new Error('useMathKeyboard must be used within a MathKeyboardProvider')
  }
  return context
}
