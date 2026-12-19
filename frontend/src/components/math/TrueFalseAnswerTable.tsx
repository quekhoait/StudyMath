import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'

interface TrueFalseOption {
  label: string
  content: string
  is_correct?: boolean
}

export function TrueFalseAnswerTable({ questionId, options, answers, onChange, disabled, showKey }: {
  questionId: number
  options: TrueFalseOption[]
  answers?: Record<string, boolean>
  onChange?: (label: string, value: boolean) => void
  disabled?: boolean
  showKey?: boolean
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600 dark:text-neutral-300">
        {disabled ? 'Câu trả lời của bạn' : 'Chọn Đúng hoặc Sai cho từng nhận định.'}
      </p>
      <div className="overflow-hidden rounded-xl border">
        <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem] bg-slate-50 p-3 text-center text-xs font-semibold dark:bg-neutral-800 sm:grid-cols-[minmax(0,1fr)_4rem_4rem]">
          <span className="text-left">Nhận định</span>
          <span>Đúng</span>
          <span>Sai</span>
        </div>
        {[...options].sort((a, b) => a.label.localeCompare(b.label)).map((option) => (
          <div key={option.label} role="group" aria-label={`Nhận định ${option.label.toLowerCase()}`} className="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem] items-center border-t p-3 text-sm sm:grid-cols-[minmax(0,1fr)_4rem_4rem]">
            <div className="min-w-0 pr-2">
              <b className="mr-1">{option.label.toLowerCase()})</b>
              <KaTeXRenderer content={option.content} />
              {showKey && typeof option.is_correct === 'boolean' && (
                <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Đáp án {option.is_correct ? 'Đúng' : 'Sai'}
                </p>
              )}
            </div>
            {[true, false].map((value) => (
              <label key={String(value)} className="flex min-h-10 items-center justify-center">
                <input
                  type="radio"
                  name={`statement-${questionId}-${option.label}`}
                  aria-label={`${option.label.toLowerCase()}) ${value ? 'Đúng' : 'Sai'}`}
                  checked={answers?.[option.label] === value}
                  disabled={disabled}
                  onChange={() => onChange?.(option.label, value)}
                  className="h-5 w-5 accent-blue-600 dark:accent-orange-500"
                />
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
