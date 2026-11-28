'use client'

import { useState, useEffect } from 'react'

export const HIGHLIGHT_CARD_CLASS =
  'ring-2 ring-amber-500 border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-lg shadow-amber-500/15'

export function useHighlightParam(ready: boolean = true) {
  const [highlightId, setHighlightId] = useState<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const readParam = () => {
      const val = new URLSearchParams(window.location.search).get('highlight')
      const num = val ? Number(val) : NaN
      setHighlightId(Number.isFinite(num) && num > 0 ? num : null)
    }
    readParam()

    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent)?.detail
      if (detail?.id) {
        setHighlightId(Number(detail.id))
      } else {
        readParam()
      }
    }
    window.addEventListener('studymath:highlight', handleCustom)
    window.addEventListener('popstate', readParam)
    return () => {
      window.removeEventListener('studymath:highlight', handleCustom)
      window.removeEventListener('popstate', readParam)
    }
  }, [])

  useEffect(() => {
    if (!ready || !highlightId) return
    const timer = setTimeout(() => {
      const el = document.getElementById(`highlight-item-${highlightId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 150)
    return () => clearTimeout(timer)
  }, [ready, highlightId])

  return highlightId
}
