'use client'

import React, { memo, useEffect, useRef } from 'react'

// Lazy-load katex một lần duy nhất toàn cục để tránh chi phí import lặp lại
let katex: any = null
let katexLoadingPromise: Promise<any> | null = null

async function getKatex() {
  if (katex) return katex
  if (!katexLoadingPromise) {
    katexLoadingPromise = import('katex').then((mod) => {
      katex = mod.default
      return katex
    })
  }
  return katexLoadingPromise
}

interface KaTeXRendererProps {
  content: string
  className?: string
  displayMode?: boolean
}

/**
 * Render nội dung với công thức LaTeX dùng KaTeX (được bọc `memo` chống re-render thừa khi đồng hồ đếm ngược chạy).
 */
export const KaTeXRenderer = memo(function KaTeXRenderer({
  content,
  className = '',
}: KaTeXRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false

    const renderContent = async () => {
      if (!containerRef.current) return

      try {
        const html = parseAndRenderMath(content)
        containerRef.current.innerHTML = html

        const mathElements = containerRef.current.querySelectorAll('.math-inline, .math-block')
        if (!mathElements.length) return
        const katexLib = await getKatex()
        if (cancelled || !containerRef.current) return
        mathElements.forEach((el) => {
          const latex = el.getAttribute('data-latex') || ''
          const isBlock = el.classList.contains('math-block')

          try {
            katexLib.render(latex, el as HTMLElement, {
              displayMode: isBlock,
              throwOnError: false,
              output: 'html',
              trust: false,
            })
          } catch {
            el.textContent = latex
          }
        })
      } catch {
        if (!cancelled && containerRef.current) {
          containerRef.current.textContent = content
        }
      }
    }

    renderContent()
    return () => {
      cancelled = true
    }
  }, [content])

  return (
    <div
      ref={containerRef}
      className={`katex-content ${className}`}
    />
  )
})

/**
 * Parse nội dung văn bản để tìm các công thức LaTeX.
 * Trả về HTML string với placeholder elements.
 */
function parseAndRenderMath(text: string): string {
  if (!text) return ''
  if (!text.includes('$')) return escapeHtml(text).replace(/\n/g, '<br/>')

  let result = ''
  let i = 0

  while (i < text.length) {
    // Kiểm tra block math $$...$$
    if (text[i] === '$' && text[i + 1] === '$') {
      const end = text.indexOf('$$', i + 2)
      if (end !== -1) {
        const latex = text.slice(i + 2, end)
        result += `<span class="math-block" data-latex="${escapeAttr(latex)}"></span>`
        i = end + 2
        continue
      }
    }

    // Kiểm tra inline math $...$
    if (text[i] === '$') {
      const end = text.indexOf('$', i + 1)
      if (end !== -1) {
        const latex = text.slice(i + 1, end)
        result += `<span class="math-inline" data-latex="${escapeAttr(latex)}"></span>`
        i = end + 1
        continue
      }
    }

    const nextDelimiter = text.indexOf('$', i + 1)
    const end = nextDelimiter === -1 ? text.length : nextDelimiter
    result += escapeHtml(text.slice(i, end)).replace(/\n/g, '<br/>')
    i = end
  }

  return result
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/**
 * Component đơn giản hơn chỉ render một công thức LaTeX.
 */
export const MathFormula = memo(function MathFormula({
  formula,
  block = false,
  className = '',
}: {
  formula: string
  block?: boolean
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!ref.current) return
    let cancelled = false

    const render = async () => {
      const katexLib = await getKatex()
      if (cancelled || !ref.current) return
      try {
        katexLib.render(formula, ref.current, {
          displayMode: block,
          throwOnError: false,
          output: 'html',
          trust: false,
        })
      } catch {
        if (ref.current) ref.current.textContent = formula
      }
    }

    render()
    return () => {
      cancelled = true
    }
  }, [formula, block])

  return <span ref={ref} className={className} />
})

