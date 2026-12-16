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
import { TrueFalseAnswerTable } from '@/components/math/TrueFalseAnswerTable'
import { QuestionImagesGallery } from '@/components/math/QuestionImagesGallery'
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
  FileText,
  FileUp,
  ExternalLink,
  UploadCloud,
  ImageIcon,
  Trash2,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { getQuestionTypeLabel } from '@/lib/utils'
import { getExamSectionHeading, getExamSectionType } from '@/lib/examSections'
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

  // State nộp bài giải PDF ngược lại dành riêng cho Đề thi PDF
  const [pdfSubmission, setPdfSubmission] = useState<any>(null)
  const [isUploadingPdfSolution, setIsUploadingPdfSolution] = useState(false)

  // State upload ảnh bài giải viết tay cho câu hỏi Tự luận
  const [essayImages, setEssayImages] = useState<Record<number, string>>({})
  const [isUploadingEssayImage, setIsUploadingEssayImage] = useState<Record<number, boolean>>({})

  // Sample questions with KaTeX
  const sampleQuestions = [ ]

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
                section_index: item.section_index ?? q.section_index,
                section_title: item.section_title ?? q.section_title,
                type: q.type || (q.options?.length > 0 ? 'single' : 'essay'),
                content: q.content,
                image_url: q.image_url || null,
                images: q.images || [],
                options: q.options || [],
                correctAnswer: correctOpt?.label || '',
                explanation: q.solution || '',
              }
            })
            setQuestions(mapped)
          } else if (exam.pdf_url || exam.type === 'pdf') {
            setQuestions([])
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

  // Lấy thông tin bài làm trước đó của học sinh (nếu có)
  useEffect(() => {
    const fetchMySubmission = async () => {
      try {
        const res = await apiClient.get(`/exams/${examId}/my-submission`)
        const sub = res.data?.data
        if (sub) {
          setPdfSubmission(sub)
          if (sub.file_url) {
            setIsSubmitted(true)
          }
        }
      } catch {
        // Chưa đăng nhập hoặc chưa nộp bài
      }
    }
    fetchMySubmission()
  }, [examId])

  // Giữ ref tới hàm nộp bài mới nhất để tránh stale closure trong bộ đếm giờ
  const submittingRef = useRef(false)
  const autoSubmitRef = useRef<() => void>(() => {})

  // Timer countdown: Chỉ khởi tạo 1 interval duy nhất (không phụ thuộc `timeLeft` để tránh tạo lại timer mỗi giây)
  useEffect(() => {
    const isPdf = Boolean(
      examDetail?.type === 'pdf' ||
      (examDetail?.pdf_url && (!examDetail?.questions || examDetail.questions.length === 0))
    )
    if (!examDetail || isPdf || isSubmitted) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setTimeout(() => autoSubmitRef.current(), 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [examDetail, isSubmitted])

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

  useEffect(() => {
    autoSubmitRef.current = handleAutoSubmit
  })

  // Upload file PDF bài giải của học sinh nộp ngược lại cho giáo viên (dành riêng cho Đề PDF)
  const handleUploadPdfSolution = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Vui lòng chọn đúng tệp định dạng PDF (.pdf)!')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('Kích thước file PDF không được vượt quá 25MB!')
      return
    }

    try {
      setIsUploadingPdfSolution(true)
      toast.info(`Đang tải tệp bài làm "${file.name}" lên Cloudinary...`)

      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/student_submissions')
      formData.append('resource_type', 'auto')

      const uploadRes = await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      })

      const cloudUrl = uploadRes.data?.data?.url
      if (!cloudUrl) {
        throw new Error('Không nhận được liên kết lưu trữ bài làm.')
      }

      await apiClient.post(`/exams/${examId}/submit`, {
        answers: {},
        file_url: cloudUrl,
      })

      setPdfSubmission({
        file_url: cloudUrl,
        submitted_at: new Date().toISOString(),
        status: 'submitted',
      })
      setIsSubmitted(true)
      toast.success('Đã nộp file bài giải PDF thành công! Giáo viên sẽ kiểm tra và phản hồi kết quả cho bạn.')
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Nộp bài làm PDF thất bại.')
    } finally {
      setIsUploadingPdfSolution(false)
      e.target.value = ''
    }
  }

  // Upload ảnh bài giải viết tay cho câu hỏi tự luận
  const handleUploadEssayImage = async (qId: number, file?: File) => {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh (.jpg, .jpeg, .png)!')
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Dung lượng hình ảnh không được vượt quá 15MB!')
      return
    }

    try {
      setIsUploadingEssayImage((prev) => ({ ...prev, [qId]: true }))
      toast.info('Đang tải ảnh bài làm lên hệ thống...')

      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/student_essays')

      const res = await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      })

      const imgUrl = res.data?.data?.url
      if (imgUrl) {
        setEssayImages((prev) => ({ ...prev, [qId]: imgUrl }))
        setAnswers((prev) => {
          const currentText = prev[qId]
            ? (typeof prev[qId] === 'string' && prev[qId].startsWith('{')
                ? (JSON.parse(prev[qId]).text || '')
                : prev[qId])
            : ''
          return {
            ...prev,
            [qId]: JSON.stringify({ text: currentText, image_url: imgUrl }),
          }
        })
        toast.success('Đã tải lên và đính kèm ảnh bài làm thành công!')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Tải ảnh bài làm thất bại.')
    } finally {
      setIsUploadingEssayImage((prev) => ({ ...prev, [qId]: false }))
    }
  }

  const handleRemoveEssayImage = (qId: number) => {
    setEssayImages((prev) => {
      const next = { ...prev }
      delete next[qId]
      return next
    })
    setAnswers((prev) => {
      const currentText = prev[qId]
        ? (typeof prev[qId] === 'string' && prev[qId].startsWith('{')
            ? (JSON.parse(prev[qId]).text || '')
            : prev[qId])
        : ''
      return {
        ...prev,
        [qId]: currentText,
      }
    })
    toast.info('Đã gỡ ảnh bài làm.')
  }

  const handleToggleHint = (qId: number) => {
    setShowHint((prev) => ({ ...prev, [qId]: !prev[qId] }))
  }

  const handleToggleSolution = async (qId: number) => {
    if (!showSolution[qId]) {
      const q = questions.find((item: any) => item.id === qId)
      if (!loadedSolutions[qId] && (!q?.explanation || q.type === 'short_answer' || q.type === 'true_false_group')) {
        try {
          setIsLoadingSolution((prev) => ({ ...prev, [qId]: true }))
          const res = await apiClient.get(`/questions/${qId}/solution`, {
            params: { exam_id: examId },
          })
          const result = res.data?.data
          if (result?.solution) {
            setLoadedSolutions((prev) => ({ ...prev, [qId]: result.solution }))
          }
          if (result?.correct_answer && (q?.type === 'short_answer' || q?.type === 'true_false_group')) {
            setQuestions((prev) => prev.map((item) => item.id === qId ? {
              ...item,
              correctAnswer: result.correct_answer,
              options: result.options ?? item.options,
            } : item))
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
    if (submittingRef.current || isSubmitted) return
    submittingRef.current = true
    try {
      const formattedAnswers: Record<string, string | Record<string, boolean>> = {}
      questions.forEach((q) => {
        const raw = answers[q.id]
        const img = essayImages[q.id]
        if (q.type === 'essay') {
          if (img && raw) {
            formattedAnswers[String(q.id)] = JSON.stringify({
              text: typeof raw === 'string' && raw.startsWith('{') ? (JSON.parse(raw).text || '') : raw,
              image_url: img,
            })
          } else if (img) {
            formattedAnswers[String(q.id)] = JSON.stringify({ text: '', image_url: img })
          } else if (raw) {
            formattedAnswers[String(q.id)] = typeof raw === 'string' ? raw : String(raw)
          }
        } else if (q.type === 'true_false_group' && raw) {
          formattedAnswers[String(q.id)] = raw
        } else if (raw !== undefined && raw !== null) {
          formattedAnswers[String(q.id)] = String(raw)
        }
      })

      const res = await apiClient.post(`/exams/${examId}/submit`, { answers: formattedAnswers })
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
                  correctAnswer: rq.correct_answer ?? q.correctAnswer,
                  options: q.type === 'true_false_group' && rq.correct_answer ? rq.options : q.options,
                  explanation: rq.solution || q.explanation,
                  isCorrect: rq.is_correct,
                  score: rq.score,
                }
              }
              return q
            })
          )
        }
        setIsSubmitted(true)
        setSubmitDialogOpen(false)
        toast.success('Đã nộp bài thành công!')
      } else {
        toast.error('Máy chủ chưa xác nhận nộp bài. Vui lòng thử lại.')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể nộp bài. Vui lòng thử lại.')
    } finally {
      submittingRef.current = false
    }
  }

  const isQuestionAnswered = (question: any) => {
    const answer = answers[question.id]
    if (question.type === 'true_false_group') {
      return question.options.every((option: any) => typeof answer?.[option.label] === 'boolean')
    }
    return answer !== undefined && String(answer).trim() !== ''
  }

  const currentQ: any = questions[currentIndex] || {}
  const answeredCount = questions.filter(isQuestionAnswered).length
  const solutionMode = examDetail?.show_solution_mode || 'after_submit'
  const showObjectiveKey = solutionMode !== 'never' && (isSubmitted || showSolution[currentQ.id])
  const isPdfExam = Boolean(
    examDetail?.type === 'pdf' ||
    (examDetail?.pdf_url && (!examDetail?.questions || examDetail.questions.length === 0))
  )

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* ========================================================================= */}
      {/* 1. GIAO DIỆN DÀNH RIÊNG CHO ĐỀ THI CHỈ FILE PDF */}
      {/* ========================================================================= */}
      {isPdfExam ? (
        <div className="space-y-6">
          {/* Top Bar cho Đề PDF (Không có đồng hồ ép buộc làm bài) */}
          <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-16 z-10 transition-colors">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => router.push('/exams')} className="text-slate-600 dark:text-neutral-400">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 text-[11px] font-bold">
                    Đề thi PDF
                  </Badge>
                  <Badge variant="outline" className="text-[11px] dark:border-neutral-700">Toán {examDetail?.grade || 9}</Badge>
                  <span className="text-[11px] text-slate-400">• Thang {examDetail?.total_score || 10}đ</span>
                </div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-neutral-50 mt-1">
                  {examDetail?.title || `Đề thi PDF #${examId}`}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {examDetail?.pdf_url && (
                <a
                  href={examDetail.pdf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 px-3.5 py-2 rounded-xl font-bold transition-all w-full sm:w-auto justify-center"
                >
                  <ExternalLink className="h-4 w-4" /> Mở đề PDF tab mới
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Cột trái: Trình đọc PDF trực tiếp */}
            <div className="lg:col-span-8 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-neutral-800">
                <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-rose-600" /> Nội dung đề thi (PDF)
                </span>
                <span className="text-[11px] text-slate-400">Xem trực tiếp đề và làm bài giải ra giấy hoặc tệp</span>
              </div>

              {examDetail?.pdf_url ? (
                <div className="w-full h-[750px] rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950">
                  <iframe
                    src={examDetail.pdf_url}
                    className="w-full h-full border-0"
                    title="Đề thi PDF"
                  />
                </div>
              ) : (
                <div className="py-24 text-center text-slate-400">Đề thi chưa có tệp PDF đính kèm.</div>
              )}
            </div>

            {/* Cột phải: Khu vực nộp file PDF bài làm ngược lại cho giáo viên */}
            <div className="lg:col-span-4 space-y-4">
              <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl">
                <CardHeader className="pb-3 border-b border-slate-100 dark:border-neutral-800">
                  <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                    <FileUp className="h-4 w-4 text-indigo-600" /> Nộp bài làm của bạn (PDF)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                    Sau khi làm bài ra giấy hoặc file, hãy xuất ra file <b className="text-slate-700 dark:text-neutral-200">.pdf</b> và tải lên tại đây để giáo viên vào xem lời giải trong file và chấm bài.
                  </p>

                  {/* Trạng thái đã nộp file */}
                  {pdfSubmission?.file_url && (
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-2.5">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        Đã nộp bài giải thành công!
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-neutral-300 space-y-1">
                        <p>
                          Thời gian nộp:{' '}
                          <span className="font-semibold">
                            {pdfSubmission.submitted_at
                              ? new Date(pdfSubmission.submitted_at).toLocaleString('vi-VN')
                              : 'Vừa xong'}
                          </span>
                        </p>
                        {pdfSubmission.score !== null && pdfSubmission.score !== undefined && (
                          <p>
                            Điểm số giáo viên chấm:{' '}
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                              {pdfSubmission.score} / {examDetail?.total_score || 10}đ
                            </span>
                          </p>
                        )}
                      </div>
                      <a
                        href={pdfSubmission.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 bg-white dark:bg-neutral-900 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 font-semibold hover:underline w-full justify-center"
                      >
                        <FileText className="h-3.5 w-3.5" /> Mở xem file bài làm đã nộp
                      </a>
                    </div>
                  )}

                  {/* Khu vực chọn file PDF bài làm để nộp */}
                  <div className="space-y-2">
                    <input
                      type="file"
                      id="student-pdf-submission-input"
                      accept="application/pdf,.pdf"
                      onChange={handleUploadPdfSolution}
                      className="hidden"
                      disabled={isUploadingPdfSolution}
                    />
                    <label
                      htmlFor="student-pdf-submission-input"
                      className={`w-full p-5 border-2 border-dashed border-indigo-200 dark:border-indigo-900/60 hover:border-indigo-400 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all bg-indigo-50/30 dark:bg-indigo-950/20 ${
                        isUploadingPdfSolution ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        {isUploadingPdfSolution ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <UploadCloud className="h-5 w-5" />
                        )}
                      </div>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline text-center">
                        {isUploadingPdfSolution
                          ? 'Đang tải bài làm lên...'
                          : pdfSubmission?.file_url
                          ? 'Bấm để nộp lại file PDF khác'
                          : 'Bấm để chọn file PDF bài làm'}
                      </span>
                      <span className="text-[10px] text-slate-400">Định dạng .pdf tối đa 25MB</span>
                    </label>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* 2. GIAO DIỆN LÀM BÀI TRẮC NGHIỆM / TỰ LUẬN TRỰC TIẾP TRÊN WEB */
        /* ========================================================================= */
        <>
          {/* Top Bar: Exam Title & Timer */}
          <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-16 z-10 transition-colors">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => router.push('/exams')} className="text-slate-600 dark:text-neutral-400">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-neutral-50">
                  {examDetail?.title || `Đề luyện thi môn Toán THCS - Mã đề #${examId}`}
                </h1>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Đã làm: {answeredCount}/{questions.length} câu hỏi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Timer */}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-sm ${
                timeLeft < 300
                  ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 animate-pulse'
                  : 'bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-orange-400 border border-blue-100 dark:border-neutral-700'
              }`}>
                <Clock className="h-4 w-4" />
                <span>{formatTime(timeLeft)}</span>
              </div>

              {!isSubmitted && (
                <Button
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white text-xs h-9 font-semibold"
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
              {currentQ.section_index != null && (
                <h2 className="text-sm font-semibold text-slate-800 dark:text-neutral-100">
                  {getExamSectionHeading(currentQ.section_index, getExamSectionType(currentQ), currentQ.section_title)}
                </h2>
              )}
              <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl transition-colors">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-4">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-600 dark:bg-orange-500 text-white text-xs">
                      Câu {currentIndex + 1} / {questions.length}
                    </Badge>
                    <Badge variant="outline" className="text-xs text-slate-500 dark:text-neutral-400 dark:border-neutral-700 uppercase">
                      {getQuestionTypeLabel(currentQ.type)}
                    </Badge>
                    {isSubmitted && typeof currentQ.isCorrect === 'boolean' && currentQ.type !== 'essay' && solutionMode !== 'never' && (
                      currentQ.isCorrect ? (
                        <Badge className="bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-[11px] gap-1 font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đúng (+{currentQ.score ?? 1}đ)
                        </Badge>
                      ) : currentQ.score > 0 ? (
                        <Badge variant="outline" className="border-amber-400 text-amber-800 dark:text-amber-300">
                          Đúng một phần (+{currentQ.score}đ)
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-400 border-rose-300 dark:border-rose-500/30 text-[11px] gap-1 font-bold">
                          <XCircle className="h-3.5 w-3.5" /> Sai (0đ)
                        </Badge>
                      )
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-neutral-500 flex items-center gap-1">
                    {isSaving ? 'Đang lưu...' : <><Save className="h-3 w-3 text-emerald-500" /> Tự động lưu</>}
                  </span>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                  {/* Question Content with KaTeX */}
                  <div className="text-sm sm:text-base text-slate-800 dark:text-neutral-100 leading-relaxed font-medium">
                    <KaTeXRenderer content={currentQ.content} />
                  </div>

                  <QuestionImagesGallery
                    images={currentQ.images}
                    fallbackUrl={currentQ.image_url}
                    maxHeightClass="max-h-72"
                  />

                  {/* Answers Input Area */}
                  <div className="pt-2">
                    {/* Single Choice or True/False */}
                    {(currentQ.type === 'single' || currentQ.type === 'true_false') && (
                      <div className="space-y-3">
                        <RadioGroup
                          value={answers[currentQ.id] || ''}
                          onValueChange={(val) => handleSelectOption(currentQ.id, val)}
                          disabled={isSubmitted}
                          className={currentQ.type === 'true_false' ? 'grid grid-cols-2 gap-2' : 'space-y-3'}
                        >
                          {currentQ.options?.map((opt: any) => {
                            const isSelected = answers[currentQ.id] === opt.label
                            const mode = examDetail?.show_solution_mode || 'after_submit'
                            
                            // Xác định chế độ hiển thị đáp án:
                            // 1. 'during': Hiển thị ngay lúc làm bài khi học sinh đã chọn
                            // 2. 'after_submit': Hiển thị sau khi học sinh nộp bài
                            // 3. 'never': Tuyệt đối không hiển thị đáp án đúng
                            const showFeedback =
                              (mode === 'during' && Boolean(answers[currentQ.id])) ||
                              (mode === 'after_submit' && isSubmitted)

                            const isCorrectOpt = showFeedback && (opt.label === currentQ.correctAnswer || opt.is_correct)
                            const isWrongSelected = showFeedback && isSelected && !isCorrectOpt

                            let optClass = 'border-slate-200 dark:border-neutral-750 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200'
                            if (showFeedback) {
                              if (isCorrectOpt) {
                                optClass = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-semibold ring-1 ring-emerald-400'
                              } else if (isWrongSelected) {
                                optClass = 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 line-through'
                              }
                            } else if (isSelected) {
                              optClass = 'bg-blue-50/70 dark:bg-orange-500/15 border-blue-400 dark:border-orange-500 text-blue-900 dark:text-orange-300 font-semibold ring-1 ring-blue-400 dark:ring-orange-500'
                            }

                            return (
                              <label
                                key={opt.label}
                                className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm cursor-pointer transition-colors ${optClass}`}
                              >
                                <RadioGroupItem value={opt.label} id={`opt-${opt.label}`} disabled={isSubmitted} />
                                {currentQ.type !== 'true_false' && (
                                  <span className="font-bold text-slate-700 dark:text-neutral-200 min-w-5">{opt.label}.</span>
                                )}
                                <div className="flex-1 space-y-1.5">
                                  {opt.content && <KaTeXRenderer content={opt.content} />}
                                  {opt.image_url && (
                                    <img
                                      src={opt.image_url}
                                      alt={`Đáp án ${opt.label}`}
                                      className="max-h-36 max-w-full object-contain rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
                                    />
                                  )}
                                </div>
                                {showFeedback && isCorrectOpt && (
                                  <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0 font-bold">
                                    Đáp án đúng
                                  </Badge>
                                )}
                                {showFeedback && isWrongSelected && (
                                  <Badge className="bg-rose-600 text-white text-[10px] px-1.5 py-0 font-bold">
                                    Bạn đã chọn (Sai)
                                  </Badge>
                                )}
                                {showFeedback && isSelected && isCorrectOpt && (
                                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] px-1.5 py-0 font-bold">
                                    Bạn đã chọn (Đúng)
                                  </Badge>
                                )}
                              </label>
                            )
                          })}
                        </RadioGroup>

                        {/* Nếu chế độ là "during" (hiển thị ngay lúc làm bài), và học sinh đã chọn phương án */}
                        {examDetail?.show_solution_mode === 'during' && answers[currentQ.id] && (
                          <div className="p-4 rounded-xl border bg-blue-50/70 dark:bg-neutral-850 border-blue-200 dark:border-neutral-700 text-xs space-y-2 animate-in fade-in-50">
                            <div className="font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                              <Lightbulb className="h-4 w-4 text-amber-500" /> Lời giải chi tiết:
                            </div>
                            <div className="text-slate-700 dark:text-neutral-300 leading-relaxed">
                              {currentQ.explanation ? (
                                <KaTeXRenderer content={currentQ.explanation} />
                              ) : (
                                'Chưa có lời giải chi tiết cho câu hỏi này.'
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {currentQ.type === 'true_false_group' && (
                      <TrueFalseAnswerTable
                        questionId={currentQ.id}
                        options={currentQ.options}
                        answers={answers[currentQ.id]}
                        disabled={isSubmitted}
                        showKey={showObjectiveKey}
                        onChange={(label, value) => setAnswers((prev) => ({
                          ...prev,
                          [currentQ.id]: { ...prev[currentQ.id], [label]: value },
                        }))}
                      />
                    )}

                    {/* Fill in the blank */}
                    {(currentQ.type === 'fill' || currentQ.type === 'short_answer') && (
                      <div className="space-y-2">
                        <label htmlFor={`short-answer-${currentQ.id}`} className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Câu trả lời của bạn</label>
                        <Input
                          id={`short-answer-${currentQ.id}`}
                          placeholder="Nhập câu trả lời"
                          value={answers[currentQ.id] || ''}
                          onChange={(e) => handleSelectOption(currentQ.id, e.target.value)}
                          disabled={isSubmitted}
                          className={currentQ.type === 'short_answer'
                            ? 'max-w-xl rounded-none border-0 border-b border-dotted border-slate-500 bg-transparent shadow-none'
                            : 'max-w-md bg-white dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100'}
                        />
                      </div>
                    )}

                    {(currentQ.type === 'short_answer' || currentQ.type === 'true_false_group') && solutionMode === 'during' && !isSubmitted && (
                      <Button type="button" variant="outline" className="mt-3" onClick={() => handleToggleSolution(currentQ.id)}>
                        {showSolution[currentQ.id] ? 'Ẩn đáp án' : 'Xem đáp án'}
                      </Button>
                    )}
                    {currentQ.type === 'short_answer' && showObjectiveKey && currentQ.correctAnswer && (
                      <div className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        Đáp án: <KaTeXRenderer content={currentQ.correctAnswer} />
                      </div>
                    )}

                    {/* Essay: Viết lời giải văn bản + ĐÍNH KÈM ẢNH BÀI LÀM VIẾT TAY */}
                    {currentQ.type === 'essay' && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                              Nhập lời giải văn bản / công thức toán:
                            </label>
                            <span className="text-[11px] text-slate-400 dark:text-neutral-500">⏱️ Đồng hồ đang đếm thời gian làm bài</span>
                          </div>
                          <Textarea
                            rows={5}
                            placeholder="Trình bày lời giải của bạn hoặc nhập ghi chú tại đây..."
                            value={
                              typeof answers[currentQ.id] === 'string' && answers[currentQ.id]?.startsWith('{')
                                ? (JSON.parse(answers[currentQ.id]).text || '')
                                : (answers[currentQ.id] || '')
                            }
                            onChange={(e) => {
                              const val = e.target.value
                              const existingImg = essayImages[currentQ.id]
                              if (existingImg) {
                                handleSelectOption(currentQ.id, JSON.stringify({ text: val, image_url: existingImg }))
                              } else {
                                handleSelectOption(currentQ.id, val)
                              }
                            }}
                            disabled={isSubmitted}
                            className="text-xs bg-white dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100"
                          />
                        </div>

                        {/* Khu vực đính kèm ảnh chụp bài làm viết tay */}
                        <div className="p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-850 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                              <ImageIcon className="h-4 w-4 text-indigo-600" /> Ảnh chụp bài làm viết tay (Vở/Giấy nháp):
                            </label>
                            <span className="text-[10px] text-slate-400">Hỗ trợ JPG, PNG</span>
                          </div>

                          {essayImages[currentQ.id] ? (
                            <div className="flex items-center gap-3 p-2.5 bg-white dark:bg-neutral-800 rounded-xl border border-slate-200 dark:border-neutral-700">
                              <img
                                src={essayImages[currentQ.id]}
                                alt="Bài làm tự luận"
                                className="h-16 w-16 object-cover rounded-lg border"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-slate-800 dark:text-neutral-200 truncate">
                                  Đã đính kèm ảnh bài giải
                                </p>
                                <a
                                  href={essayImages[currentQ.id]}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] text-blue-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1 mt-0.5"
                                >
                                  <ExternalLink className="h-3 w-3" /> Mở xem ảnh gốc
                                </a>
                              </div>
                              {!isSubmitted && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveEssayImage(currentQ.id)}
                                  className="text-red-500 hover:bg-red-50 hover:text-red-700 h-8 px-2 text-xs"
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Gỡ ảnh
                                </Button>
                              )}
                            </div>
                          ) : !isSubmitted ? (
                            <div>
                              <input
                                type="file"
                                id={`essay-img-upload-${currentQ.id}`}
                                accept="image/*"
                                onChange={(e) => handleUploadEssayImage(currentQ.id, e.target.files?.[0])}
                                className="hidden"
                                disabled={isUploadingEssayImage[currentQ.id]}
                              />
                              <label
                                htmlFor={`essay-img-upload-${currentQ.id}`}
                                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 cursor-pointer transition-colors ${
                                  isUploadingEssayImage[currentQ.id] ? 'opacity-60 pointer-events-none' : ''
                                }`}
                              >
                                {isUploadingEssayImage[currentQ.id] ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" /> Đang tải ảnh lên...
                                  </>
                                ) : (
                                  <>
                                    <ImageIcon className="h-4 w-4" /> Tải lên ảnh chụp bài làm
                                  </>
                                )}
                              </label>
                            </div>
                          ) : null}
                        </div>

                        {/* Điều khiển Xem Gợi ý & Xem Đáp án theo yêu cầu (tôn trọng show_solution_mode) */}
                        {examDetail?.show_solution_mode !== 'never' && (isSubmitted || examDetail?.show_solution_mode === 'during') && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleHint(currentQ.id)}
                              className={`text-xs gap-1.5 font-semibold ${
                                showHint[currentQ.id]
                                  ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300'
                                  : 'border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                              }`}
                            >
                              <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                              {showHint[currentQ.id] ? 'Ẩn gợi ý' : '💡 Xem gợi ý giải'}
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleSolution(currentQ.id)}
                              className={`text-xs gap-1.5 font-semibold ${
                                showSolution[currentQ.id]
                                  ? 'bg-blue-100 dark:bg-orange-500/20 border-blue-300 dark:border-orange-500/40 text-blue-900 dark:text-orange-300'
                                  : 'border-blue-200 dark:border-neutral-700 text-blue-700 dark:text-orange-400 hover:bg-blue-50 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-orange-400" />
                              {showSolution[currentQ.id] ? 'Ẩn đáp án & Lời giải' : '📖 Xem đáp án & Lời giải chi tiết'}
                            </Button>
                          </div>
                        )}

                        {/* Khung Gợi ý giải */}
                        {showHint[currentQ.id] && (
                          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs space-y-2 animate-in fade-in-50">
                            <div className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                              <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" /> Gợi ý phương pháp giải:
                            </div>
                            <p className="text-slate-700 dark:text-neutral-300 leading-relaxed">
                              Phân tích giả thiết đề bài, xác định công thức toán học phù hợp (hằng đẳng thức, định lý Pythagore, bất đẳng thức Cô-si, hoặc đặt ẩn phụ). Hãy thử biến đổi từng vế trước khi mở đáp án chi tiết.
                            </p>
                          </div>
                        )}

                        {/* Khung Đáp án & Lời giải chi tiết */}
                        {showSolution[currentQ.id] && (
                          <div className="p-4 rounded-xl bg-blue-50/80 dark:bg-neutral-800/90 border border-blue-200 dark:border-neutral-700 text-xs space-y-2 animate-in fade-in-50">
                            <div className="font-bold text-blue-900 dark:text-orange-400 flex items-center gap-1.5">
                              <Award className="h-4 w-4 text-blue-600 dark:text-orange-400" /> Đáp án & Lời giải chi tiết:
                            </div>
                            <div className="text-slate-800 dark:text-neutral-200 leading-relaxed pt-1">
                              {isLoadingSolution[currentQ.id] ? (
                                <span className="italic text-slate-500 dark:text-neutral-400">Đang tải lời giải chi tiết...</span>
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
                              <div className="mt-3 pt-2 border-t border-blue-200 dark:border-neutral-700">
                                <p className="font-semibold text-blue-900 dark:text-orange-400 mb-1.5">Ảnh bài giải mẫu / Barem đáp án:</p>
                                <img
                                  src={currentQ.solution_image_url}
                                  alt="Ảnh bài giải mẫu"
                                  className="max-h-72 rounded-lg border border-blue-200 dark:border-neutral-700 object-contain shadow-2xs bg-white dark:bg-neutral-900 cursor-pointer"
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
                  {isSubmitted && currentQ.type !== 'essay' && examDetail?.show_solution_mode !== 'never' && currentQ.explanation && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 text-xs space-y-2">
                      <div className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                        <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Lời giải chi tiết:
                      </div>
                      <KaTeXRenderer content={currentQ.explanation} />

                      {currentQ.solution_image_url && (
                        <div className="mt-3 pt-2 border-t border-emerald-200 dark:border-emerald-500/30">
                          <p className="font-semibold text-emerald-900 dark:text-emerald-300 mb-1.5">Ảnh bài giải chi tiết:</p>
                          <img
                            src={currentQ.solution_image_url}
                            alt="Ảnh bài giải chi tiết"
                            className="max-h-72 rounded-lg border border-emerald-200 dark:border-emerald-500/30 object-contain shadow-2xs bg-white dark:bg-neutral-900 cursor-pointer"
                            onClick={() => window.open(currentQ.solution_image_url, '_blank')}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>

                <CardFooter className="border-t border-slate-100 dark:border-neutral-800 flex justify-between items-center py-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                    disabled={currentIndex === 0}
                    className="gap-1.5 text-xs dark:border-neutral-700 dark:text-neutral-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Câu trước
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                    disabled={currentIndex === questions.length - 1}
                    className="gap-1.5 text-xs dark:border-neutral-700 dark:text-neutral-200"
                  >
                    Câu tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Right Column: Question Palette Navigation */}
            <div className="space-y-4">
              <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl transition-colors">
                <CardHeader className="pb-3 border-b border-slate-100 dark:border-neutral-800">
                  <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50">Danh sách câu hỏi</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-5 gap-2">
                    {questions.map((q: any, idx: number) => {
                      const isAnswered = isQuestionAnswered(q)
                      const isCurrent = idx === currentIndex
                      const isCorrect = q.isCorrect
                      const isNeverMode = examDetail?.show_solution_mode === 'never'

                      let btnClass = 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700'
                      if (isSubmitted) {
                        if (isNeverMode || q.type === 'essay') {
                          btnClass = isCurrent
                            ? 'bg-indigo-600 dark:bg-orange-500 text-white ring-2 ring-indigo-400 dark:ring-orange-400'
                            : isAnswered
                            ? 'bg-blue-100 dark:bg-orange-500/20 text-blue-800 dark:text-orange-400 font-bold'
                            : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500'
                        } else if (isCorrect) {
                          btnClass = isCurrent
                            ? 'bg-emerald-600 text-white ring-2 ring-emerald-400 font-bold'
                            : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 font-bold'
                        } else if (isAnswered) {
                          btnClass = isCurrent
                            ? 'bg-rose-600 text-white ring-2 ring-rose-400 font-bold'
                            : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-400 font-bold'
                        } else {
                          btnClass = isCurrent
                            ? 'bg-slate-600 dark:bg-neutral-600 text-white'
                            : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500'
                        }
                      } else {
                        if (isCurrent) {
                          btnClass = 'ring-2 ring-blue-600 dark:ring-orange-500 bg-blue-600 dark:bg-orange-500 text-white shadow-md'
                        } else if (isAnswered) {
                          btnClass = 'bg-blue-100 dark:bg-orange-500/20 text-blue-800 dark:text-orange-400'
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

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-neutral-800 space-y-2 text-xs text-slate-500 dark:text-neutral-400">
                    {isSubmitted ? (
                      examDetail?.show_solution_mode === 'never' ? (
                        <>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-blue-500" />
                            <span className="font-medium text-blue-800 dark:text-blue-400">Đã trả lời</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-slate-300 dark:bg-neutral-700" />
                            <span>Chưa làm</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-emerald-500" />
                            <span className="font-medium text-emerald-800 dark:text-emerald-400">Làm đúng</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-rose-500" />
                            <span className="font-medium text-rose-800 dark:text-rose-400">Làm sai</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-slate-300 dark:bg-neutral-700" />
                            <span>Chưa trả lời</span>
                          </div>
                        </>
                      )
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded bg-blue-600 dark:bg-orange-500" />
                          <span className="text-slate-800 dark:text-neutral-200">Đang xem</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded bg-blue-100 dark:bg-orange-500/20" />
                          <span className="text-slate-800 dark:text-neutral-200">Đã trả lời</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded bg-slate-100 dark:bg-neutral-800" />
                          <span>Chưa làm</span>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Result Card if submitted */}
              {isSubmitted && resultData && (
                <Card className="border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-sm rounded-2xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Kết quả thi
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                      {resultData.score !== null ? `${resultData.score} / ${resultData.totalScore} điểm` : 'Đã nộp bài'}
                    </div>
                    {resultData.score !== null && (
                      <p>Số câu đúng: {resultData.correctCount} / {resultData.totalQuestions} câu</p>
                    )}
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
        </>
      )}

      {/* Confirmation Submit Dialog */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent className="max-w-md bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
          <DialogHeader>
            <DialogTitle>Xác nhận nộp bài thi</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-neutral-400">
              Bạn đã làm <span className="font-bold text-blue-600 dark:text-orange-400">{answeredCount}</span> trên tổng số{' '}
              <span className="font-bold">{questions.length}</span> câu hỏi.
              {answeredCount < questions.length && (
                <div className="mt-2 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-1.5 bg-amber-50 dark:bg-amber-500/10 p-2 rounded">
                  <AlertCircle className="h-4 w-4" /> Bạn vẫn còn câu hỏi chưa hoàn thành.
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSubmitDialogOpen(false)} className="dark:border-neutral-700 dark:text-neutral-200">
              Làm tiếp
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white" onClick={doSubmit}>
              Xác nhận nộp bài
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

