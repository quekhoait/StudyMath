'use client'

import React, { useEffect, useRef } from 'react'

// Dynamically import katex to avoid SSR issues
let katex: any = null

interface KaTeXRendererProps {
  content: string
  className?: string
  displayMode?: boolean
}

/**
 * Render nội dung với công thức LaTeX dùng KaTeX.
 * Hỗ trợ:
 * - Inline math: $...$
 * - Block math: $$...$$
 * - Text thường
 */
export function KaTeXRenderer({ content, className = '', displayMode = false }: KaTeXRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Load KaTeX CSS
    if (!document.querySelector('link[href*="katex"]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
      document.head.appendChild(link)
    }

    renderContent()
  }, [content])

  const renderContent = async () => {
    if (!containerRef.current) return

    try {
      // Lazy load katex
      if (!katex) {
        katex = (await import('katex')).default
      }

      // Parse và render nội dung với LaTeX
      const html = parseAndRenderMath(content)
      containerRef.current.innerHTML = html

      // Render các công thức chưa render
      const mathElements = containerRef.current.querySelectorAll('.math-inline, .math-block')
      mathElements.forEach((el) => {
        const latex = el.getAttribute('data-latex') || ''
        const isBlock = el.classList.contains('math-block')

        try {
          katex.render(latex, el as HTMLElement, {
            displayMode: isBlock,
            throwOnError: false,
            output: 'html',
            trust: false,
          })
        } catch (e) {
          el.textContent = latex
        }
      })
    } catch (err) {
      if (containerRef.current) {
        containerRef.current.textContent = content
      }
    }
  }

  return (
    <div
      ref={containerRef}
      className={`katex-content ${className}`}
    />
  )
}

/**
 * Parse nội dung văn bản để tìm các công thức LaTeX.
 * Trả về HTML string với placeholder elements.
 */
function parseAndRenderMath(text: string): string {
  if (!text) return ''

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

    // Xử lý xuống dòng
    if (text[i] === '\n') {
      result += '<br/>'
      i++
      continue
    }

    // Text thường
    result += escapeHtml(text[i])
    i++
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
export function MathFormula({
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

    const render = async () => {
      if (!katex) {
        katex = (await import('katex')).default
      }
      try {
        katex.render(formula, ref.current!, {
          displayMode: block,
          throwOnError: false,
          output: 'html',
        })
      } catch {
        if (ref.current) ref.current.textContent = formula
      }
    }

    render()
  }, [formula, block])

  return <span ref={ref} className={className} />
}

