'use client'

import { useState, useEffect, useRef, use } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Send,
  Save,
  Award,
  Lightbulb,
  BookOpen,
  XCircle,
  HelpCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'

export default function PracticeExamPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const examId = resolvedParams.id
  const router = useRouter()

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, any>>({})
  const [timeLeft, setTimeLeft] = useState<number>(45 * 60) // default 45 mins
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false)
  const [resultData, setResultData] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)

  // State cho Tự luận: Ẩn/Hiện Gợi ý và Đáp án theo yêu cầu học sinh
  const [showHint, setShowHint] = useState<Record<number, boolean>>({})
  const [showSolution, setShowSolution] = useState<Record<number, boolean>>({})
  const [loadedSolutions, setLoadedSolutions] = useState<Record<number, string>>({})
  const [isLoadingSolution, setIsLoadingSolution] = useState<Record<number, boolean>>({})

  // Sample questions with KaTeX
  const sampleQuestions = [
    {
      id: 101,
      type: 'single',
      content: 'Cho biểu thức $P = \\sqrt{x^2 - 4x + 4} + |x - 3|$. Khi $x = 1$, giá trị của biểu thức $P$ bằng:',
      options: [
        { label: 'A', content: '$P = 1$' },
        { label: 'B', content: '$P = 3$' },
        { label: 'C', content: '$P = 5$' },
        { label: 'D', content: '$P = -1$' },
      ],
      correctAnswer: 'B',
      explanation: 'Ta có $P = \\sqrt{(x - 2)^2} + |x - 3| = |x - 2| + |x - 3|$. Thay $x = 1$: $P = |1 - 2| + |1 - 3| = 1 + 2 = 3$.',
    },
    {
      id: 102,
      type: 'single',
      content: 'Giải phương trình bậc nhất một ẩn: $2(x - 3) + 5 = 3x - 1$. Nghiệm của phương trình là:',
      options: [
        { label: 'A', content: '$x = 0$' },
        { label: 'B', content: '$x = -2$' },
        { label: 'C', content: '$x = 2$' },
        { label: 'D', content: '$x = 4$' },
      ],
      correctAnswer: 'A',
      explanation: '$2x - 6 + 5 = 3x - 1 \\iff 2x - 1 = 3x - 1 \\iff x = 0$.',
    },
    {
      id: 103,
      type: 'true_false',
      content: 'Trong một tam giác vuông, bình phương cạnh huyền bằng tổng bình phương hai cạnh góc vuông (Định lý Pythagore). Khẳng định này là:',
      options: [
        { label: 'Đúng', content: 'Đúng' },
        { label: 'Sai', content: 'Sai' },
      ],
      correctAnswer: 'Đúng',
      explanation: 'Đây chính là nội dung định lý Pythagore trong tam giác vuông: $a^2 = b^2 + c^2$.',
    },
    {
      id: 104,
      type: 'fill',
      content: 'Tìm số nguyên dương nhỏ nhất chia hết cho cả $6$, $8$ và $12$. Điền đáp án dạng số nguyên:',
      options: [],
      correctAnswer: '24',
      explanation: 'Số cần tìm là bội chung nhỏ nhất $\\text{BCNN}(6, 8, 12) = 24$.',
    },
    {
      id: 105,
      type: 'essay',
      content: 'Chứng minh rằng với mọi số thực $a, b > 0$, ta luôn có: $$\\frac{a + b}{2} \\ge \\sqrt{ab}$$ Hãy nêu rõ điều kiện xảy ra dấu bằng.',
      options: [],
      explanation: 'Biến đổi tương đương: $a + b - 2\\sqrt{ab} \\ge 0 \\iff (\\sqrt{a} - \\sqrt{b})^2 \\ge 0$ (luôn đúng). Dấu "=" xảy ra khi $a = b$.',
    },
  ]

  const [questions, setQuestions] = useState<any[]>(sampleQuestions)
  const [examDetail, setExamDetail] = useState<any>(null)
  const [isLoadingExam, setIsLoadingExam] = useState(true)

  useEffect(() => {
    const fetchExam = async () => {
      try {
        setIsLoadingExam(true)
        const res = await apiClient.get(`/exams/${examId}`)
        const exam = res.data?.data
        if (exam) {
          setExamDetail(exam)
          if (exam.duration_minutes) {
            setTimeLeft(exam.duration_minutes * 60)
          }
          if (exam.questions && exam.questions.length > 0) {
            const mapped = exam.questions.map((item: any) => {
              const q = item.question || item
              const correctOpt = q.options?.find((o: any) => o.is_correct)
              return {
                id: q.id,
                type: q.type || 'single',
                content: q.content,
                options: q.options || [],
                correctAnswer: correctOpt?.label || '',
                explanation: q.solution || '',
              }
            })
            setQuestions(mapped)
          }
        }
      } catch {
        // Fallback to sample questions
      } finally {
        setIsLoadingExam(false)
      }
    }
    fetchExam()
  }, [examId])

  // Timer countdown
  useEffect(() => {
    if (isSubmitted || timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleAutoSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isSubmitted, timeLeft])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleSelectOption = (qId: number, val: any) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: val,
    }))
    // Auto-save feedback
    setIsSaving(true)
    setTimeout(() => setIsSaving(false), 400)
  }

  const handleAutoSubmit = () => {
    toast.warning('Đã hết thời gian làm bài! Hệ thống đang tự động nộp bài.')
    doSubmit()
  }

  const handleToggleHint = (qId: number) => {
    setShowHint((prev) => ({ ...prev, [qId]: !prev[qId] }))
  }

  const handleToggleSolution = async (qId: number) => {
    if (!showSolution[qId]) {
      const q = questions.find((item: any) => item.id === qId)
      if (!loadedSolutions[qId] && (!q || !q.explanation)) {
        try {
          setIsLoadingSolution((prev) => ({ ...prev, [qId]: true }))
          const res = await apiClient.get(`/questions/${qId}/solution`)
          const sol = res.data?.data?.solution
          if (sol) {
            setLoadedSolutions((prev) => ({ ...prev, [qId]: sol }))
          }
        } catch {
          // Ignored
        } finally {
          setIsLoadingSolution((prev) => ({ ...prev, [qId]: false }))
        }
      }
    }
    setShowSolution((prev) => ({ ...prev, [qId]: !prev[qId] }))
  }

  const doSubmit = async () => {
    try {
      const res = await apiClient.post(`/exams/${examId}/submit`, { answers })
      const data = res.data?.data
      if (data) {
        setResultData({
          score: data.score,
          totalScore: examDetail?.total_score || 10,
          correctCount: data.correct_count,
          totalQuestions: data.total_questions || questions.length,
        })

        if (data.review?.questions) {
          const revMap = new Map()
          data.review.questions.forEach((rq: any) => {
            revMap.set(rq.question_id, rq)
          })
          setQuestions((prev: any[]) =>
            prev.map((q) => {
              const rq = revMap.get(q.id)
              if (rq) {
                return {
                  ...q,
                  correctAnswer: rq.correct_answer || q.correctAnswer,
                  explanation: rq.solution || q.explanation,
                  isCorrect: rq.is_correct,
                  score: rq.score,
                }
              }
              return q
            })
          )
        } else {
          fallbackScore()
        }
      } else {
        fallbackScore()
      }
    } catch {
      fallbackScore()
    } finally {
      setIsSubmitted(true)
      setSubmitDialogOpen(false)
      toast.success('Đã nộp bài thành công!')
    }
  }

  const fallbackScore = () => {
    let score = 0
    let correctCount = 0

    setQuestions((prev: any[]) =>
      prev.map((q) => {
        const userA = String(answers[q.id] || '').trim().toLowerCase()
        const corrA = String(q.correctAnswer || '').trim().toLowerCase()
        const isCorr = !!(userA && userA === corrA)
        if (isCorr) {
          score += 2
          correctCount++
        }
        return {
          ...q,
          isCorrect: isCorr,
        }
      })
    )

    setResultData({
      score: score,
      totalScore: 10,
      correctCount,
      totalQuestions: questions.length,
    })
  }

  const currentQ: any = questions[currentIndex] || {}
  const answeredCount = Object.keys(answers).length

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Bar: Exam Title & Timer */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-16 z-10">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/exams')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              {examDetail?.title || `Đề luyện thi môn Toán THCS - Mã đề #${examId}`}
            </h1>
            <p className="text-xs text-slate-500">
              Đã làm: {answeredCount}/{questions.length} câu hỏi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Timer */}
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-sm ${
            timeLeft < 300 ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse' : 'bg-blue-50 text-blue-700 border border-blue-100'
          }`}>
            <Clock className="h-4 w-4" />
            <span>{formatTime(timeLeft)}</span>
          </div>

          {!isSubmitted && (
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-9 font-semibold"
              onClick={() => setSubmitDialogOpen(true)}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {questions.every((q: any) => q.type === 'essay') ? 'Hoàn thành làm bài' : 'Nộp bài'}
            </Button>
          )}
        </div>
      </div>

      {/* Main Examination View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Current Question */}
        <div className="lg:col-span-3 space-y-4">
          <Card className="border-slate-200 shadow-sm rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2">
                <Badge className="bg-blue-600 text-white text-xs">
                  Câu {currentIndex + 1} / {questions.length}
                </Badge>
                <Badge variant="outline" className="text-xs text-slate-500 uppercase">
                  {currentQ.type === 'essay' ? 'Tự luận' : currentQ.type}
                </Badge>
                {isSubmitted && currentQ.type !== 'essay' && (
                  currentQ.isCorrect ? (
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[11px] gap-1 font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đúng (+{currentQ.score ?? 1}đ)
                    </Badge>
                  ) : (
                    <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[11px] gap-1 font-bold">
                      <XCircle className="h-3.5 w-3.5" /> Sai (0đ)
                    </Badge>
                  )
                )}
              </div>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                {isSaving ? 'Đang lưu...' : <><Save className="h-3 w-3 text-emerald-500" /> Tự động lưu</>}
              </span>
            </CardHeader>

            <CardContent className="pt-6 space-y-6">
              {/* Question Content with KaTeX */}
              <div className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                <KaTeXRenderer content={currentQ.content} />
              </div>

              {/* Answers Input Area */}
              <div className="pt-2">
                {/* Single Choice or True/False */}
                {(currentQ.type === 'single' || currentQ.type === 'true_false') && (
                  <RadioGroup
                    value={answers[currentQ.id] || ''}
                    onValueChange={(val) => handleSelectOption(currentQ.id, val)}
                    disabled={isSubmitted}
                    className="space-y-3"
                  >
                    {currentQ.options.map((opt: any) => {
                      const isSelected = answers[currentQ.id] === opt.label
                      const isCorrectOpt = isSubmitted && (opt.label === currentQ.correctAnswer || opt.is_correct)
                      const isWrongSelected = isSubmitted && isSelected && !isCorrectOpt

                      let optClass = 'border-slate-200 hover:bg-slate-50'
                      if (isSubmitted) {
                        if (isCorrectOpt) {
                          optClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold ring-1 ring-emerald-400'
                        } else if (isWrongSelected) {
                          optClass = 'border-rose-400 bg-rose-50 text-rose-900 line-through'
                        }
                      } else if (isSelected) {
                        optClass = 'bg-blue-50/70 border-blue-400 text-blue-900 font-semibold'
                      }

                      return (
                        <label
                          key={opt.label}
                          className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm cursor-pointer transition-colors ${optClass}`}
                        >
                          <RadioGroupItem value={opt.label} id={`opt-${opt.label}`} disabled={isSubmitted} />
                          <span className="font-bold text-slate-700 min-w-5">{opt.label}.</span>
                          <div className="flex-1">
                            <KaTeXRenderer content={opt.content} />
                          </div>
                          {isSubmitted && isCorrectOpt && (
                            <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0 font-bold">
                              Đáp án đúng
                            </Badge>
                          )}
                          {isSubmitted && isWrongSelected && (
                            <Badge className="bg-rose-600 text-white text-[10px] px-1.5 py-0 font-bold">
                              Bạn đã chọn (Sai)
                            </Badge>
                          )}
                          {isSubmitted && isSelected && isCorrectOpt && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] px-1.5 py-0 font-bold">
                              Bạn đã chọn (Đúng)
                            </Badge>
                          )}
                        </label>
                      )
                    })}
                  </RadioGroup>
                )}

                {/* Fill in the blank */}
                {currentQ.type === 'fill' && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Điền câu trả lời của bạn:</label>
                    <Input
                      placeholder="Nhập kết quả (ví dụ: 24)..."
                      value={answers[currentQ.id] || ''}
                      onChange={(e) => handleSelectOption(currentQ.id, e.target.value)}
                      disabled={isSubmitted}
                      className="max-w-md"
                    />
                  </div>
                )}

                {/* Essay: Đếm thời gian, khi học sinh muốn xem đáp án hoặc gợi ý thì mới cho xem */}
                {currentQ.type === 'essay' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Trình bày nháp hoặc lời giải của bạn (Tự luyện tập):</label>
                        <span className="text-[11px] text-slate-400">⏱️ Đồng hồ đang đếm thời gian làm bài</span>
                      </div>
                      <Textarea
                        rows={6}
                        placeholder="Hãy làm bài ra giấy/vở trước hoặc nhập lời giải nháp vào đây..."
                        value={answers[currentQ.id] || ''}
                        onChange={(e) => handleSelectOption(currentQ.id, e.target.value)}
                        className="text-xs"
                      />
                    </div>

                    {/* Điều khiển Xem Gợi ý & Xem Đáp án theo yêu cầu */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleHint(currentQ.id)}
                        className={`text-xs gap-1.5 font-semibold ${
                          showHint[currentQ.id]
                            ? 'bg-amber-100 border-amber-300 text-amber-900'
                            : 'border-amber-200 text-amber-700 hover:bg-amber-50'
                        }`}
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                        {showHint[currentQ.id] ? 'Ẩn gợi ý' : '💡 Xem gợi ý giải'}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleSolution(currentQ.id)}
                        className={`text-xs gap-1.5 font-semibold ${
                          showSolution[currentQ.id]
                            ? 'bg-blue-100 border-blue-300 text-blue-900'
                            : 'border-blue-200 text-blue-700 hover:bg-blue-50'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                        {showSolution[currentQ.id] ? 'Ẩn đáp án & Lời giải' : '📖 Xem đáp án & Lời giải chi tiết'}
                      </Button>
                    </div>

                    {/* Khung Gợi ý giải */}
                    {showHint[currentQ.id] && (
                      <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs space-y-2 animate-in fade-in-50">
                        <div className="font-bold text-amber-900 flex items-center gap-1.5">
                          <Lightbulb className="h-4 w-4 text-amber-600" /> Gợi ý phương pháp giải:
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          Phân tích giả thiết đề bài, xác định công thức toán học phù hợp (hằng đẳng thức, định lý Pythagore, bất đẳng thức Cô-si, hoặc đặt ẩn phụ). Hãy thử biến đổi từng vế trước khi mở đáp án chi tiết.
                        </p>
                      </div>
                    )}

                    {/* Khung Đáp án & Lời giải chi tiết */}
                    {showSolution[currentQ.id] && (
                      <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 text-xs space-y-2 animate-in fade-in-50">
                        <div className="font-bold text-blue-900 flex items-center gap-1.5">
                          <Award className="h-4 w-4 text-blue-600" /> Đáp án & Lời giải chi tiết:
                        </div>
                        <div className="text-slate-800 leading-relaxed pt-1">
                          {isLoadingSolution[currentQ.id] ? (
                            <span className="italic text-slate-500">Đang tải lời giải chi tiết...</span>
                          ) : (
                            <KaTeXRenderer
                              content={
                                loadedSolutions[currentQ.id] ||
                                currentQ.explanation ||
                                'Chưa có lời giải chi tiết cho câu hỏi này.'
                              }
                            />
                          )}
                        </div>

                        {currentQ.solution_image_url && (
                          <div className="mt-3 pt-2 border-t border-blue-200">
                            <p className="font-semibold text-blue-900 mb-1.5">Ảnh bài giải mẫu / Barem đáp án:</p>
                            <img
                              src={currentQ.solution_image_url}
                              alt="Ảnh bài giải mẫu"
                              className="max-h-72 rounded-lg border border-blue-200 object-contain shadow-2xs bg-white cursor-pointer"
                              onClick={() => window.open(currentQ.solution_image_url, '_blank')}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Solution display if submitted for MCQ */}
              {isSubmitted && currentQ.type !== 'essay' && currentQ.explanation && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-emerald-600" /> Lời giải chi tiết:
                  </div>
                  <KaTeXRenderer content={currentQ.explanation} />

                  {currentQ.solution_image_url && (
                    <div className="mt-3 pt-2 border-t border-emerald-200">
                      <p className="font-semibold text-emerald-900 mb-1.5">Ảnh bài giải chi tiết:</p>
                      <img
                        src={currentQ.solution_image_url}
                        alt="Ảnh bài giải chi tiết"
                        className="max-h-72 rounded-lg border border-emerald-200 object-contain shadow-2xs bg-white cursor-pointer"
                        onClick={() => window.open(currentQ.solution_image_url, '_blank')}
                      />
                    </div>
                  )}
                </div>
              )}
            </CardContent>

            <CardFooter className="border-t flex justify-between items-center py-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="gap-1.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Câu trước
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                disabled={currentIndex === questions.length - 1}
                className="gap-1.5 text-xs"
              >
                Câu tiếp theo <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column: Question Palette Navigation */}
        <div className="space-y-4">
          <Card className="border-slate-200 shadow-sm rounded-2xl">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold text-slate-900">Danh sách câu hỏi</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q: any, idx: number) => {
                  const isAnswered = answers[q.id] !== undefined && answers[q.id] !== ''
                  const isCurrent = idx === currentIndex
                  const isCorrect = q.isCorrect

                  let btnClass = 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  if (isSubmitted) {
                    if (q.type === 'essay') {
                      btnClass = isCurrent ? 'bg-indigo-600 text-white ring-2 ring-indigo-400' : 'bg-slate-100 text-slate-700'
                    } else if (isCorrect) {
                      btnClass = isCurrent ? 'bg-emerald-600 text-white ring-2 ring-emerald-400 font-bold' : 'bg-emerald-100 text-emerald-800 font-bold'
                    } else if (isAnswered) {
                      btnClass = isCurrent ? 'bg-rose-600 text-white ring-2 ring-rose-400 font-bold' : 'bg-rose-100 text-rose-800 font-bold'
                    } else {
                      btnClass = isCurrent ? 'bg-slate-600 text-white' : 'bg-slate-100 text-slate-400'
                    }
                  } else {
                    if (isCurrent) {
                      btnClass = 'ring-2 ring-blue-600 bg-blue-600 text-white shadow-md'
                    } else if (isAnswered) {
                      btnClass = 'bg-blue-100 text-blue-800'
                    }
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-9 w-9 rounded-lg text-xs font-bold transition-all flex items-center justify-center ${btnClass}`}
                    >
                      {idx + 1}
                    </button>
                  )
                })}
              </div>

              <div className="mt-6 pt-4 border-t space-y-2 text-xs text-slate-500">
                {isSubmitted ? (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-emerald-500" />
                      <span className="font-medium text-emerald-800">Làm đúng</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-rose-500" />
                      <span className="font-medium text-rose-800">Làm sai</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-slate-300" />
                      <span>Chưa trả lời</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-blue-600" />
                      <span>Đang xem</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-blue-100" />
                      <span>Đã trả lời</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded bg-slate-100" />
                      <span>Chưa làm</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Result Card if submitted */}
          {isSubmitted && resultData && (
            <Card className="border-emerald-200 bg-emerald-50/50 shadow-sm rounded-2xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Kết quả thi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-emerald-800">
                <div className="text-2xl font-black text-emerald-700">
                  {resultData.score} / {resultData.totalScore} điểm
                </div>
                <p>Số câu đúng: {resultData.correctCount} / {resultData.totalQuestions} câu</p>
                <Button
                  size="sm"
                  onClick={() => router.push('/statistics')}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs mt-2"
                >
                  Xem phân tích học tập
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Confirmation Submit Dialog */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận nộp bài thi</DialogTitle>
            <DialogDescription>
              Bạn đã làm <span className="font-bold text-blue-600">{answeredCount}</span> trên tổng số{' '}
              <span className="font-bold">{questions.length}</span> câu hỏi.
              {answeredCount < questions.length && (
                <div className="mt-2 text-amber-600 text-xs flex items-center gap-1.5 bg-amber-50 p-2 rounded">
                  <AlertCircle className="h-4 w-4" /> Bạn vẫn còn câu hỏi chưa hoàn thành.
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSubmitDialogOpen(false)}>
              Làm tiếp
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={doSubmit}>
              Xác nhận nộp bài
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

