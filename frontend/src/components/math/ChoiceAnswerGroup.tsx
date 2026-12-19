import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { KaTeXRenderer } from './KaTeXRenderer'

type Choice = {
  label: string
  content: string
  image_url?: string | null
  is_correct?: boolean
}

interface ChoiceAnswerGroupProps {
  type: 'single' | 'true_false'
  options: Choice[]
  value: string
  onChange?: (label: string) => void
  disabled?: boolean
  feedback?: { isCorrect?: boolean; correctAnswer?: string }
  idPrefix?: string
}

export function ChoiceAnswerGroup({
  type, options, value, onChange, disabled, feedback, idPrefix = 'opt',
}: ChoiceAnswerGroupProps) {
  return (
    <RadioGroup
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      className={type === 'true_false' ? 'grid grid-cols-2 gap-2' : 'space-y-3'}
    >
      {options.map((opt) => {
        const isSelected = value === opt.label
        const isCorrectOpt = feedback && (
          isSelected && typeof feedback.isCorrect === 'boolean'
            ? feedback.isCorrect
            : opt.label === feedback.correctAnswer || opt.is_correct
        )
        const isWrongSelected = feedback && isSelected && !isCorrectOpt

        let optClass = 'border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200'
        if (isCorrectOpt) {
          optClass = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-semibold ring-1 ring-emerald-400'
        } else if (isWrongSelected) {
          optClass = 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 line-through'
        } else if (isSelected) {
          optClass = 'bg-blue-50/70 dark:bg-orange-500/15 border-blue-400 dark:border-orange-500 text-blue-900 dark:text-orange-300 font-semibold ring-1 ring-blue-400 dark:ring-orange-500'
        } else if (!disabled) {
          optClass += ' hover:bg-slate-50 dark:hover:bg-neutral-800'
        }

        return (
          <label
            key={opt.label}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm transition-colors ${disabled ? 'cursor-default' : 'cursor-pointer'} ${optClass}`}
          >
            <RadioGroupItem value={opt.label} id={`${idPrefix}-${opt.label}`} disabled={disabled} aria-label={opt.label} />
            {type !== 'true_false' && (
              <span className="font-bold text-slate-700 dark:text-neutral-200 min-w-5">{opt.label}.</span>
            )}
            <div className="min-w-0 flex-1 space-y-1.5 break-words">
              {opt.content && <KaTeXRenderer content={opt.content} />}
              {opt.image_url && (
                <img
                  src={opt.image_url}
                  alt={`Đáp án ${opt.label}`}
                  className="max-h-36 max-w-full object-contain rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
                />
              )}
            </div>
            {isCorrectOpt && (
              <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0 font-bold">
                Đáp án đúng
              </Badge>
            )}
            {isWrongSelected && (
              <Badge className="bg-rose-600 text-white text-[10px] px-1.5 py-0 font-bold">
                Bạn đã chọn (Sai)
              </Badge>
            )}
            {isSelected && isCorrectOpt && (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] px-1.5 py-0 font-bold">
                Bạn đã chọn (Đúng)
              </Badge>
            )}
          </label>
        )
      })}
    </RadioGroup>
  )
}
