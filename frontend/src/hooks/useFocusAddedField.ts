import { useEffect, useRef } from 'react'

export function focusAndReveal(element: HTMLElement) {
  element.focus({ preventScroll: true })
  element.scrollIntoView({
    block: 'center',
    inline: 'nearest',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

export function useFocusAddedField<T extends HTMLElement>(count: number) {
  const fieldRef = useRef<T>(null)
  const countBeforeAdd = useRef<number | null>(null)

  function focusOnAdd() {
    countBeforeAdd.current = count
  }

  useEffect(() => {
    if (countBeforeAdd.current === null || count <= countBeforeAdd.current) return

    countBeforeAdd.current = null
    const field = fieldRef.current
    if (!field) return

    const frame = window.requestAnimationFrame(() => {
      if (field.isConnected) focusAndReveal(field)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [count])

  return { fieldRef, focusOnAdd }
}
