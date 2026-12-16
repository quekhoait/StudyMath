import type { Ref } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MathInput } from '@/components/math/MathInput'
import { MathTextarea } from '@/components/math/MathTextarea'

export type AutoGradedQuestionType = 'single' | 'true_false' | 'true_false_group' | 'short_answer'
type WrittenObjectiveType = 'true_false_group' | 'short_answer'

interface EditableOption {
  label: string
  content: string
  is_correct: boolean | null
}

export function createObjectiveQuestion(type: AutoGradedQuestionType) {
  const labels = type === 'short_answer' ? ['A'] : ['A', 'B', 'C', 'D']
  return {
    type,
    content: '',
    score: 1,
    solution: '',
    options: type === 'true_false' ? [
      { label: 'A', content: 'Đúng', is_correct: null },
      { label: 'B', content: 'Sai', is_correct: null },
    ] : labels.map((label, index) => ({
      label,
      content: '',
      is_correct: type === 'true_false_group' ? null : index === 0,
    })),
  }
}

export function TrueFalseStatementEditor({ content, options, onChange, onSelect, inputRef }: {
  content: string
  options: EditableOption[]
  onChange: (content: string) => void
  onSelect: (index: number) => void
  inputRef?: Ref<HTMLTextAreaElement>
}) {
  return (
    <div className="grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
      <MathTextarea
        ref={inputRef}
        label="Nội dung nhận định *"
        aria-label="Nội dung nhận định"
        value={content}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nhập một nhận định để học sinh chọn Đúng hoặc Sai"
        rows={2}
      />
      <div className="space-y-2">
        <p className="text-xs font-semibold">Đáp án *</p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Đáp án nhận định">
          {options.map((option, index) => (
            <Button
              key={option.label}
              type="button"
              size="sm"
              variant={option.is_correct ? 'default' : 'outline'}
              aria-pressed={option.is_correct === true}
              onClick={() => onSelect(index)}
            >
              {option.content}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ObjectiveAnswerEditor({ type, options, onChangeText, onSetTruth }: {
  type: WrittenObjectiveType
  options: EditableOption[]
  onChangeText: (index: number, value: string) => void
  onSetTruth: (index: number, value: boolean) => void
}) {
  return type === 'true_false_group' ? (
    <div className="space-y-2">
      <p className="text-xs text-slate-600 dark:text-neutral-300">Nhập bốn nhận định và chọn đáp án cho từng nhận định. Mỗi lựa chọn chính xác được ¼ số điểm của câu.</p>
      {options.map((option, index) => (
        <div key={option.label} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
          <span className="pt-2 text-sm font-semibold">{option.label.toLowerCase()})</span>
          <MathInput
            aria-label={`Nhận định ${option.label.toLowerCase()}`}
            value={option.content}
            onChange={(e) => onChangeText(index, e.target.value)}
            placeholder="Nhập nội dung nhận định"
          />
          <div className="flex gap-1" role="group" aria-label={`Đáp án nhận định ${option.label.toLowerCase()}`}>
            {[true, false].map((value) => (
              <Button
                key={String(value)}
                type="button"
                size="sm"
                variant={option.is_correct === value ? 'default' : 'outline'}
                aria-pressed={option.is_correct === value}
                onClick={() => onSetTruth(index, value)}
              >
                {value ? 'Đúng' : 'Sai'}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  ) : (
    <label className="block space-y-1 text-xs">
      <span className="font-semibold">Đáp án ngắn</span>
      <Input
        value={options[0]?.content || ''}
        onChange={(e) => onChangeText(0, e.target.value)}
        placeholder="Ví dụ 12,5 hoặc Si"
      />
    </label>
  )
}
