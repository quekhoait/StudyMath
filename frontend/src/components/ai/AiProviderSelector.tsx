'use client'

import React from 'react'
import { useAuthStore } from '@/stores/authStore'
import type { User } from '@/types'

export type AiProviderType = 'gemini' | 'groq'

export function hasKeyForProvider(user: User | null | undefined, provider: AiProviderType): boolean {
  if (!user) return false
  if (provider === 'groq') {
    return Boolean(user.has_groq_api_key || user.groq_api_key)
  }
  return Boolean(user.has_gemini_api_key || user.gemini_api_key)
}

export function AiProviderSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: AiProviderType
  onChange: (provider: AiProviderType) => void
  disabled?: boolean
}) {
  const user = useAuthStore((s) => s.user)
  const hasGemini = hasKeyForProvider(user, 'gemini')
  const hasGroq = hasKeyForProvider(user, 'groq')

  return (
    <div
      className={`inline-flex items-center rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-100/80 dark:bg-neutral-900 p-0.5`}
      role="group"
      aria-label="Nhà cung cấp AI mặc định"
    >
      <button
        type="button"
        disabled={disabled}
        aria-pressed={value === 'gemini'}
        onClick={() => onChange('gemini')}
        className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1 transition-all cursor-pointer ${
          value === 'gemini'
            ? 'bg-purple-600 text-white shadow-xs'
            : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
        }`}
      >
        <span>Gemini</span>
        {hasGemini && (
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              value === 'gemini' ? 'bg-emerald-300' : 'bg-emerald-500'
            }`}
            title="Đã có Gemini API Key"
          />
        )}
      </button>

      <button
        type="button"
        disabled={disabled}
        aria-pressed={value === 'groq'}
        onClick={() => onChange('groq')}
        className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1 transition-all cursor-pointer ${
          value === 'groq'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
        }`}
      >
        <span>Groq</span>
        {hasGroq && (
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              value === 'groq' ? 'bg-emerald-300' : 'bg-emerald-500'
            }`}
            title="Đã có Groq API Key"
          />
        )}
      </button>
    </div>
  )
}
