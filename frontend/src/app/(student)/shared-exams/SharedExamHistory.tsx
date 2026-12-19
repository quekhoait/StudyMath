import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ChevronRight, FileText, History, Loader2, Lock } from 'lucide-react'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { ChoiceAnswerGroup } from '@/components/math/ChoiceAnswerGroup'
import { TrueFalseAnswerTable } from '@/components/math/TrueFalseAnswerTable'
import { QuestionImagesGallery, type QuestionImageDisplayItem } from '@/components/math/QuestionImagesGallery'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { apiClient } from '@/lib/api/client'

type Attempt = { id: number; submitted_at: string | null; score: number | null }
type Answer = {
  id: number
  type: string
  content: string
  images: QuestionImageDisplayItem[]
  student_answer: string | null
  statement_answers?: Record<string, boolean> | null
  options: { label: string; content: string; image_url: string | null }[]
}
type AttemptDetail = {
  score: number | null
  total_score: number
  questions: Answer[]
  file_url: string | null
}

function submittedFile(url: unknown) {
  return typeof url === 'string' && /^(https?:\/\/|\/(?!\/)|data:(image\/(png|jpeg|webp)|application\/pdf);base64,)/i.test(url)
    ? url : null
}

function SubmittedAnswer({ question }: { question: Answer }) {
  let answer = question.student_answer || ''
  if (question.type === 'single' || question.type === 'true_false') {
    const selected = question.options.find(option => option.label.trim().toUpperCase() === answer.trim().toUpperCase())
    return (
      <>
        <ChoiceAnswerGroup
          idPrefix={`history-${question.id}`}
          type={question.type}
          options={question.options}
          value={selected?.label ?? ''}
          disabled
        />
        <p className="text-xs font-semibold text-slate-600 dark:text-neutral-300">
          {answer ? `Bạn đã chọn ${question.type === 'true_false' ? selected?.content || answer : answer}` : 'Chưa trả lời'}
        </p>
      </>
    )
  }
  if (question.type === 'true_false_group') {
    return (
      <>
        <TrueFalseAnswerTable
          questionId={question.id}
          options={question.options}
          answers={question.statement_answers ?? undefined}
          disabled
        />
        {!answer && <p className="text-xs text-slate-500 dark:text-neutral-400">Chưa trả lời</p>}
      </>
    )
  }
  let image: string | null = null
  if (question.type === 'essay' && answer.startsWith('{')) {
    try {
      const essay = JSON.parse(answer)
      if (typeof essay.text === 'string') {
        answer = essay.text
        image = submittedFile(essay.image_url)
      }
    } catch { /* Bài tự luận có thể bắt đầu bằng dấu ngoặc nhọn. */ }
  }
  return (
    <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-neutral-800">
      <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-neutral-400">Câu trả lời của bạn</p>
      {answer && <p className="whitespace-pre-wrap break-words">{answer}</p>}
      {image && <QuestionImagesGallery fallbackUrl={image} />}
      {!answer && !image && <span className="italic">Chưa trả lời</span>}
    </div>
  )
}

function AttemptReview({ examId, attemptId }: { examId: number; attemptId: number }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['shared-attempt', examId, attemptId],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<{ data: AttemptDetail }>(`/exams/${examId}/history/${attemptId}`, { signal })
      return response.data.data
    },
    gcTime: 0,
    retry: false,
  })
  if (isPending) return <p role="status" className="flex items-center gap-2 py-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải bài làm…</p>
  if (isError) return (
    <div role="alert" className="space-y-2 py-4 text-sm">
      <p>Không thể mở bài làm. Đề có thể đã được gỡ chia sẻ.</p>
      <Button variant="outline" size="sm" onClick={() => refetch()}>Thử lại</Button>
    </div>
  )
  const file = submittedFile(data.file_url)
  return (
    <div className="space-y-3">
      {data.score != null && <p className="font-semibold">Điểm bài làm · {data.score} / {data.total_score}</p>}
      {file && (
        <a href={file} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-orange-400">
          <FileText className="h-4 w-4" /> Xem tệp đã nộp
        </a>
      )}
      {!file && !data.questions.length && <p className="text-sm">Không có câu trả lời được lưu cho lượt này.</p>}
      {data.questions.map((question, index) => (
        <article key={question.id} className="space-y-3 rounded-xl border p-4 text-sm dark:border-neutral-700">
          <h3 className="font-semibold text-indigo-700 dark:text-orange-400">Câu {index + 1}</h3>
          <KaTeXRenderer content={question.content} />
          <QuestionImagesGallery images={question.images} />
          <SubmittedAnswer question={question} />
        </article>
      ))}
    </div>
  )
}

export function SharedExamHistory({ exam }: {
  exam: { id: number; title: string; total_score: number; history?: Attempt[] }
}) {
  const [selected, setSelected] = useState<Attempt | null>(null)
  const history = exam.history ?? []
  return (
    <Dialog onOpenChange={open => { if (!open) setSelected(null) }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 px-1 text-xs text-indigo-700 dark:text-orange-400">
          <History className="h-4 w-4" /> Lịch sử làm bài ({history.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[88dvh] w-[94vw] flex-col gap-3 rounded-xl bg-white p-5 sm:max-w-2xl dark:bg-neutral-900">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>{selected ? 'Xem lại bài làm' : 'Lịch sử làm bài'}</DialogTitle>
          <DialogDescription>{exam.title}</DialogDescription>
        </DialogHeader>
        {selected && (
          <div className="flex items-center justify-between text-xs">
            <Button size="sm" variant="ghost" className="gap-1 px-1 text-xs" onClick={() => setSelected(null)}>
              <ArrowLeft className="h-4 w-4" /> Các lần nộp
            </Button>
            <span className="flex items-center gap-1 text-slate-500 dark:text-neutral-400"><Lock className="h-3 w-3" /> Chỉ xem</span>
          </div>
        )}
        <div key={selected?.id ?? 'list'} className="min-h-0 space-y-2 overflow-y-auto p-1">
          {selected ? <AttemptReview examId={exam.id} attemptId={selected.id} /> : !history.length ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-neutral-400">Bạn chưa nộp bài cho đề này.</p>
          ) : history.map((attempt, index) => (
            <button key={attempt.id} type="button" onClick={() => setSelected(attempt)}
              className="flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm hover:bg-indigo-50 dark:border-neutral-700 dark:hover:bg-neutral-800">
              <span className="flex-1">
                <span className="block font-semibold">Lần {history.length - index}</span>
                {attempt.submitted_at && <time dateTime={attempt.submitted_at} className="text-xs text-slate-500 dark:text-neutral-400">
                  {new Date(attempt.submitted_at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                </time>}
              </span>
              <span className="font-semibold">{attempt.score != null ? `${attempt.score} / ${exam.total_score} điểm` : 'Đã nộp'}</span>
              <span className="flex items-center text-xs text-indigo-700 dark:text-orange-400">Xem lại <ChevronRight className="h-4 w-4" /></span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
