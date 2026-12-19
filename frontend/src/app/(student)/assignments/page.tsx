'use client'

import { Fragment, useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { TrueFalseAnswerTable } from '@/components/math/TrueFalseAnswerTable'
import { QuestionImagesGallery } from '@/components/math/QuestionImagesGallery'
import {
  Clock,
  CheckCircle2,
  FileText,
  UploadCloud,
  Award,
  User,
  Calendar,
  Layers,
  GraduationCap,
  MessageSquare,
  AlertCircle,
  Eye,
  XCircle,
  Sparkles,
  Download,
  Image as ImageIcon,
  Pencil,
  Check
} from 'lucide-react'
import { toast } from 'sonner'
import { getExamSectionHeading, getExamSectionType } from '@/lib/examSections'
import { apiClient } from '@/lib/api/client'
import { useHighlightParam, HIGHLIGHT_CARD_CLASS } from '@/hooks/useHighlightParam'

type AssignmentAnswer = string | Record<string, boolean>

export default function StudentAssignmentsPage() {
  const userId = useAuthStore((state) => state.user?.id)
  const { data: assignments = [], isLoading, isError, refetch: reloadAssignments } = useQuery({
    queryKey: ['assignments', 'cards', userId],
    enabled: !!userId,
    staleTime: 0,
    gcTime: 0,
    queryFn: async (): Promise<any[]> => {
      const res = await apiClient.get('/assignments', { params: { view: 'cards' } })
      return res.data.data
    },
  })
  const { data: classes = [] } = useQuery({
    queryKey: ['classes', 'student', userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async (): Promise<any[]> => (await apiClient.get('/classes')).data.data,
  })
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all')
  const highlightId = useHighlightParam(!isLoading)

  // Dialogs
  const [submitEssayModalOpen, setSubmitEssayModalOpen] = useState(false)
  const [submitMcqModalOpen, setSubmitMcqModalOpen] = useState(false)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [viewSubmissionModalOpen, setViewSubmissionModalOpen] = useState(false)

  const [activeAssignment, setActiveAssignment] = useState<any>(null)
  const [solutionText, setSolutionText] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // MCQ state
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, AssignmentAnswer>>({})
  const [reviewData, setReviewData] = useState<any>(null)
  const [isLoadingReview, setIsLoadingReview] = useState(false)

  useEffect(() => {
    if (isError) toast.error('Không thể tải danh sách bài tập.')
  }, [isError])

  // Filter assignments based on tab selection
  const filteredAssignments = assignments.filter((item) => {
    if (selectedClassFilter === 'all') return true
    if (selectedClassFilter === 'individual') return !item.is_class
    return item.is_class && String(item.class_id) === String(selectedClassFilter)
  })

  // Open Essay / PDF Modal (cho phép nộp mới hoặc sửa bài)
  const openEssaySubmitModal = (assignment: any) => {
    setActiveAssignment(assignment)
    setSolutionText(assignment.my_submission?.content || '')
    setFileUrl(assignment.my_submission?.file_url || '')
    setFileName('')
    setSubmitEssayModalOpen(true)
  }

  // Handle Essay / PDF Submit & Update
  const handleSubmitEssay = async () => {
    if (isSubmitting) return
    if (!fileUrl && !solutionText.trim()) {
      toast.error('Vui lòng tải lên ảnh chụp bài làm / file PDF hoặc nhập lời giải!')
      return
    }

    try {
      setIsSubmitting(true)
      await apiClient.post(`/assignments/${activeAssignment.id}/submit`, {
        file_url: fileUrl,
        content: solutionText.trim(),
      })
      toast.success('Đã nộp bài thành công!')
      setSubmitEssayModalOpen(false)
      void reloadAssignments()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Nộp bài thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const [assignmentQuestions, setAssignmentQuestions] = useState<any[]>([])
  const openMcqModal = (assignment: any) => {
    setActiveAssignment(assignment)
    setAssignmentQuestions([])
    setMcqAnswers({})
    setSubmitMcqModalOpen(true)
  }

  useEffect(() => {
    if (!submitMcqModalOpen || !activeAssignment) return
    const controller = new AbortController()
    const { signal } = controller
    apiClient.get(`/exams/${activeAssignment.exam.id}`, { signal }).then((res) => {
      if (signal.aborted) return
      const questions = res.data.data.questions
      if (!questions?.length) throw new Error('Đề thi chưa có câu hỏi.')
      const prevAnswers: Record<number, AssignmentAnswer> = {}
      for (const item of questions) {
        const question = item.question || item
        const saved = activeAssignment.my_submission?.answers?.[question.id]
        if (typeof saved !== 'string') continue
        if (question.type === 'true_false_group') {
          try {
            const values = JSON.parse(saved)
            if (values && typeof values === 'object' && !Array.isArray(values)) {
              prevAnswers[question.id] = values
            }
          } catch {
            // Bài cũ có thể chưa lưu đáp án dạng JSON.
          }
        } else {
          prevAnswers[question.id] = saved
        }
      }
      setMcqAnswers(prevAnswers)
      setAssignmentQuestions(questions)
    }).catch(() => {
      if (signal.aborted) return
      setSubmitMcqModalOpen(false)
      toast.error('Không thể tải câu hỏi. Vui lòng mở lại bài tập.')
    })
    return () => controller.abort()
  }, [activeAssignment, submitMcqModalOpen])

  const completedAnswerCount = assignmentQuestions.filter((item: any) => {
    const question = item.question || item
    const answer = mcqAnswers[question.id]
    if (question.type === 'true_false_group') {
      return typeof answer === 'object' && question.options.every((option: any) => typeof answer[option.label] === 'boolean')
    }
    return typeof answer === 'string' && answer.trim() !== ''
  }).length

  // Handle MCQ Submit & Update
  const handleSubmitMcq = async () => {
    if (isSubmitting) return
    const questions = assignmentQuestions
    const totalQ = questions.length
    const answeredCount = completedAnswerCount

    if (answeredCount < totalQ) {
      if (!confirm(`Bạn mới trả lời ${answeredCount}/${totalQ} câu hỏi. Bạn có chắc muốn nộp bài không?`)) {
        return
      }
    }

    try {
      setIsSubmitting(true)
      await apiClient.post(`/assignments/${activeAssignment.id}/submit`, {
        answers: mcqAnswers,
      })
      toast.success('Đã nộp bài thành công!')
      setSubmitMcqModalOpen(false)
      void reloadAssignments()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Nộp bài thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open Detailed Review
  const openSubmissionReview = async (assignment: any) => {
    const subId = assignment.my_submission?.id
    if (!subId || assignment.results_hidden || assignment.exam?.show_solution_mode === 'never') return
    setReviewData(null)
    setActiveAssignment(assignment)
    setReviewModalOpen(true)
    setIsLoadingReview(true)

    try {
      const res = await apiClient.get(`/assignments/submissions/${subId}`)
      setReviewData(res.data?.data)
    } catch {
      setReviewModalOpen(false)
      void reloadAssignments()
      toast.error('Không thể tải chi tiết bài nộp.')
    } finally {
      setIsLoadingReview(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50">Các bài tập của tôi</h1>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
          Xem danh sách bài tập được thầy cô giao theo từng lớp học, nộp bài trực tuyến, sửa bài khi đang chờ chấm và xem điểm số
        </p>
      </div>

      {/* Class Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-neutral-800 pb-3">
        <Button
          variant={selectedClassFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          className="text-xs h-8 rounded-xl font-medium dark:border-neutral-700"
          onClick={() => setSelectedClassFilter('all')}
        >
          <Layers className="h-3.5 w-3.5 mr-1" /> Tất cả ({assignments.length})
        </Button>

        {classes.map((c) => {
          const count = assignments.filter((a) => a.is_class && String(a.class_id) === String(c.id)).length
          return (
            <Button
              key={c.id}
              variant={selectedClassFilter === String(c.id) ? 'default' : 'outline'}
              size="sm"
              className="text-xs h-8 rounded-xl font-medium dark:border-neutral-700"
              onClick={() => setSelectedClassFilter(String(c.id))}
            >
              <GraduationCap className="h-3.5 w-3.5 mr-1" /> {c.name} ({count})
            </Button>
          )
        })}

        <Button
          variant={selectedClassFilter === 'individual' ? 'default' : 'outline'}
          size="sm"
          className="text-xs h-8 rounded-xl font-medium dark:border-neutral-700"
          onClick={() => setSelectedClassFilter('individual')}
        >
          <User className="h-3.5 w-3.5 mr-1" /> Giao riêng cho tôi ({assignments.filter((a) => !a.is_class).length})
        </Button>
      </div>

      {/* Assignment List */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 dark:border-orange-500 border-t-transparent mb-3" />
          <p className="text-xs text-slate-500 dark:text-neutral-400">Đang tải danh sách bài tập của bạn...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none rounded-2xl">
          <CardContent className="p-12 text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-blue-50 dark:bg-orange-500/10 text-blue-600 dark:text-orange-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-100">Không có bài tập nào</h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-sm mx-auto">
              Tuyệt vời! Bạn đã hoàn thành hết các bài tập hoặc lớp này chưa có bài tập mới được giao.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((item) => {
            const mySub = item.my_submission
            const isMcq = item.exam?.questions_count > 0
            const isGraded = mySub?.status === 'graded'
            const isSubmitted = mySub?.status === 'submitted' || isGraded
            const resultsHidden = item.results_hidden || item.exam?.show_solution_mode === 'never'
            const isHighlighted = highlightId === item.id

            return (
              <Card
                key={item.id}
                id={`highlight-item-${item.id}`}
                className={`border shadow-sm rounded-2xl transition-all overflow-hidden ${
                  isHighlighted
                    ? HIGHLIGHT_CARD_CLASS
                    : `bg-white dark:bg-neutral-900 ${
                        isGraded
                          ? 'border-emerald-200 dark:border-emerald-500/40 hover:border-emerald-300'
                          : isSubmitted
                          ? 'border-amber-200 dark:border-amber-500/40 hover:border-amber-300'
                          : 'border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700'
                      }`
                }`}
              >
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2.5 flex-1">
                    {/* Header Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      {item.is_class ? (
                        <Badge variant="secondary" className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700 font-semibold">
                          <GraduationCap className="h-3.5 w-3.5 mr-1 text-blue-600 dark:text-orange-400" />
                          {item.class_name || `Lớp học #${item.class_id}`}
                        </Badge>
                      ) : (
                        <Badge className="text-xs bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 font-semibold">
                          <User className="h-3 w-3 mr-1" /> Giao riêng cho bạn
                        </Badge>
                      )}

                      {isMcq ? (
                        <Badge className="bg-indigo-50 dark:bg-orange-500/15 text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-orange-500/30 text-xs font-semibold">
                          <Sparkles className="h-3 w-3 mr-1" /> Trắc nghiệm ({item.exam.questions_count} câu)
                        </Badge>
                      ) : (
                        <Badge className="bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 text-xs font-semibold">
                          <FileText className="h-3 w-3 mr-1 text-rose-500" /> Tự luận / Nộp file
                        </Badge>
                      )}

                      {/* Status Badges: Chờ chấm / Đã chấm / Chưa nộp */}
                      {isSubmitted && resultsHidden ? (
                        <Badge variant="secondary">Đã nộp bài</Badge>
                      ) : isGraded ? (
                        <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-xs font-bold px-2.5 py-0.5">
                          <Award className="h-3.5 w-3.5 mr-1 text-emerald-600 dark:text-emerald-400" />
                          Đã chấm: {mySub.score} / 10đ
                        </Badge>
                      ) : isSubmitted ? (
                        <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 text-xs font-semibold px-2.5 py-0.5 animate-pulse">
                          <Clock className="h-3.5 w-3.5 mr-1 text-amber-600 dark:text-amber-400" />
                          Đã nộp bài - Đang chờ chấm
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 text-xs font-semibold">
                          <AlertCircle className="h-3.5 w-3.5 mr-1 text-rose-600 dark:text-rose-400" /> Chưa nộp
                        </Badge>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-neutral-50 leading-snug">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">{item.description}</p>
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-neutral-400 pt-1">
                      <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-neutral-300">
                        <User className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" /> Giáo viên: {item.creator?.name || 'Thầy/Cô'}
                      </span>
                      <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                        <Clock className="h-3.5 w-3.5" /> Hạn nộp: {item.due_at || 'Không giới hạn'}
                      </span>
                      {mySub?.submitted_at && (
                        <span className="flex items-center gap-1 text-slate-500 dark:text-neutral-400">
                          <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" /> Nộp lúc: {mySub.submitted_at}
                        </span>
                      )}
                    </div>

                    {/* File Đề bài PDF đính kèm nếu có */}
                    {(item.pdf_url || item.exam?.pdf_url) && (
                      <div className="pt-1">
                        <a
                          href={item.pdf_url || item.exam?.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/30 border border-rose-200 dark:border-rose-800/40 px-3 py-1.5 rounded-xl font-semibold transition-colors"
                        >
                          <FileText className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Xem đề bài PDF trực tiếp
                        </a>
                      </div>
                    )}

                    {/* Nhận xét & Đánh giá của giáo viên (khi đã chấm) */}
                    {isGraded && !resultsHidden && (mySub?.feedback || mySub?.grade?.feedback) && (
                      <div className="mt-2 p-3.5 bg-emerald-50/90 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
                        <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-emerald-900 dark:text-emerald-300">
                            Nhận xét từ thầy cô ({mySub?.grade?.graded_at || 'Mới chấm'}):
                          </p>
                          <p className="text-xs text-emerald-900/90 dark:text-emerald-200/90 mt-0.5 whitespace-pre-wrap leading-relaxed">
                            {mySub.feedback || mySub.grade?.feedback}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Actions: Phân biệt rõ Chưa nộp / Chờ chấm (Cho sửa) / Đã chấm (Không cho sửa) */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end justify-center gap-2 pt-2 lg:pt-0 shrink-0">
                    {!isSubmitted ? (
                      // 1. Chưa nộp bài lần nào
                      isMcq ? (
                        <Button
                          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs h-9 px-5 rounded-xl font-semibold gap-1.5 shadow-xs"
                          onClick={() => openMcqModal(item)}
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Làm bài ngay
                        </Button>
                      ) : (
                        <Button
                          className="bg-blue-600 hover:bg-blue-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs h-9 px-5 rounded-xl font-semibold gap-1.5 shadow-xs"
                          onClick={() => openEssaySubmitModal(item)}
                        >
                          <UploadCloud className="h-3.5 w-3.5" /> Nộp bài giải (Ảnh / File PDF)
                        </Button>
                      )
                    ) : isGraded && resultsHidden ? null : isGraded ? (
                      // 2. ĐÃ CHẤM: Chỉ cho xem lại, KHÔNG CHO SỬA
                      <div className="flex flex-col items-stretch lg:items-end gap-1.5">
                        {isMcq ? (
                          <Button
                            variant="outline"
                            className="text-xs h-8 px-4 rounded-xl text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-orange-500/30 hover:bg-indigo-50 dark:hover:bg-orange-500/10 font-semibold gap-1.5"
                            onClick={() => openSubmissionReview(item)}
                          >
                            <Eye className="h-3.5 w-3.5 text-indigo-600 dark:text-orange-400" /> Xem lại bài làm & kết quả
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            className="text-xs h-8 px-4 rounded-xl text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-semibold gap-1.5"
                            onClick={() => {
                              setActiveAssignment(item)
                              setViewSubmissionModalOpen(true)
                            }}
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-neutral-400" /> Xem lại bài làm đã nộp
                          </Button>
                        )}
                        <span className="text-[11px] text-slate-400 dark:text-neutral-500 italic">
                          (Đã chấm điểm - Không thể chỉnh sửa)
                        </span>
                      </div>
                    ) : (
                      // 3. CHƯA CHẤM (CHỜ CHẤM): Cho phép XEM LẠI và CHO PHÉP SỬA
                      <div className="flex flex-col items-stretch lg:items-end gap-2">
                        <div className="flex items-center gap-2">
                          {/* Nút Xem lại bài làm */}
                          {resultsHidden ? null : isMcq ? (
                            <Button
                              variant="outline"
                              className="text-xs h-8 px-3 rounded-xl text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium gap-1.5"
                              onClick={() => openSubmissionReview(item)}
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-neutral-400" /> Xem lại bài làm
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              className="text-xs h-8 px-3 rounded-xl text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium gap-1.5"
                              onClick={() => {
                                setActiveAssignment(item)
                                setViewSubmissionModalOpen(true)
                              }}
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-neutral-400" /> Xem lại file đã nộp
                            </Button>
                          )}

                          {/* Nút Sửa bài làm */}
                          {isMcq ? (
                            <Button
                              className="bg-amber-600 hover:bg-amber-700 text-white text-xs h-8 px-3.5 rounded-xl font-semibold gap-1.5 shadow-xs"
                              onClick={() => openMcqModal(item)}
                            >
                              <Pencil className="h-3.5 w-3.5" /> Sửa bài làm
                            </Button>
                          ) : (
                            <Button
                              className="bg-amber-600 hover:bg-amber-700 text-white text-xs h-8 px-3.5 rounded-xl font-semibold gap-1.5 shadow-xs"
                              onClick={() => openEssaySubmitModal(item)}
                            >
                              <Pencil className="h-3.5 w-3.5" /> Sửa bài làm
                            </Button>
                          )}
                        </div>

                        {!resultsHidden && (
                          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Đang chờ chấm (Có thể sửa lại)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* 1. Modal Nộp & Chỉnh Sửa Tự Luận / File PDF */}
      <Dialog open={submitEssayModalOpen} onOpenChange={setSubmitEssayModalOpen}>
        <DialogContent
          busyMessage={isSubmitting ? 'Đang lưu bài nộp…' : undefined}
          className="max-w-xl bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100">
              {activeAssignment?.my_submission?.status === 'submitted'
                ? `Chỉnh sửa bài nộp: ${activeAssignment?.title}`
                : `Nộp bài tập tự luận: ${activeAssignment?.title}`}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400">
              {activeAssignment?.my_submission?.status === 'submitted'
                ? 'Bài làm đang chờ chấm. Bạn có thể thay đổi ảnh / file PDF hoặc cập nhật ghi chú bên dưới.'
                : 'Chụp ảnh bài làm ra giấy/vở hoặc tải lên file PDF để giáo viên chấm điểm'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Hướng dẫn của đề bài */}
            {activeAssignment?.description && (
              <div className="p-3 bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs text-slate-700 dark:text-neutral-300">
                <span className="font-semibold text-slate-900 dark:text-neutral-100">Yêu cầu đề bài: </span>
                {activeAssignment.description}
              </div>
            )}

            {/* Upload File / Ảnh */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
                Tải ảnh bài làm hoặc File PDF (*):
              </label>

              <div className="border-2 border-dashed border-slate-200 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-orange-500 bg-slate-50/50 dark:bg-neutral-950/50 rounded-2xl p-5 text-center transition-all cursor-pointer relative">
                <Input
                  type="file"
                  accept="image/*,application/pdf"
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      if (file.size > 15 * 1024 * 1024) {
                        toast.error('Kích thước file tối đa là 15MB.')
                        return
                      }
                      setFileName(file.name)
                      const reader = new FileReader()
                      reader.onload = (event) => {
                        const b64 = event.target?.result as string
                        setFileUrl(b64)
                      }
                      reader.readAsDataURL(file)
                    }
                  }}
                />

                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-orange-500/10 text-blue-600 dark:text-orange-400 flex items-center justify-center">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                      {fileUrl ? 'Nhấn để chọn ảnh hoặc file PDF khác thay thế' : 'Nhấn vào đây để tải ảnh hoặc file PDF bài làm'}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-neutral-500 mt-0.5">
                      Hỗ trợ định dạng PNG, JPG, JPEG hoặc PDF (Tối đa 15MB)
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview */}
              {fileUrl && (
                <div className="p-3 bg-slate-50 dark:bg-neutral-950/70 border border-slate-200 dark:border-neutral-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                      {fileUrl.startsWith('data:application/pdf') ? (
                        <FileText className="h-4 w-4 text-rose-500" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-blue-500 dark:text-orange-400" />
                      )}
                      Đã chọn: {fileName || 'Tài liệu bài làm'}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 h-6 px-2"
                      onClick={() => {
                        setFileUrl('')
                        setFileName('')
                      }}
                    >
                      Xóa file
                    </Button>
                  </div>

                  {!fileUrl.startsWith('data:application/pdf') && (
                    <img
                      src={fileUrl}
                      alt="Xem trước bài làm"
                      className="max-h-56 object-contain rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 mx-auto"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Lời giải hoặc ghi chú thêm */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
                Ghi chú lời giải trực tuyến (Tùy chọn):
              </label>
              <Textarea
                rows={3}
                placeholder="Nhập ghi chú hoặc tóm tắt các bước giải nếu muốn..."
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                className="text-xs rounded-xl dark:bg-neutral-950 dark:border-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500"
              />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-neutral-800">
            <Button variant="outline" className="text-xs rounded-xl dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={() => setSubmitEssayModalOpen(false)}>
              Hủy
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs rounded-xl px-5 font-semibold"
              onClick={handleSubmitEssay}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Đang lưu...'
                : activeAssignment?.my_submission?.status === 'submitted'
                ? 'Lưu thay đổi bài nộp'
                : 'Xác nhận nộp bài'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. Modal Làm & Chỉnh Sửa Bài Trắc Nghiệm Trực Tuyến */}
      <Dialog open={submitMcqModalOpen} onOpenChange={setSubmitMcqModalOpen}>
        <DialogContent
          busyMessage={isSubmitting ? 'Đang lưu bài nộp…' : undefined}
          className="max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50"
        >
          <DialogHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100">
                  {activeAssignment?.my_submission?.status === 'submitted'
                    ? `Chỉnh sửa bài làm: ${activeAssignment?.title}`
                    : `Làm bài: ${activeAssignment?.title}`}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  {activeAssignment?.my_submission?.status === 'submitted'
                    ? 'Bạn có thể thay đổi câu trả lời đã chọn và cập nhật lại bài nộp trước khi giáo viên chấm điểm'
                    : 'Chọn đáp án hoặc nhập câu trả lời cho từng câu rồi nộp bài.'}
                </DialogDescription>
              </div>
              <Badge className="bg-indigo-50 dark:bg-orange-500/15 text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-orange-500/30 text-xs shrink-0">
                Đã trả lời: {completedAnswerCount} / {assignmentQuestions.length} câu
              </Badge>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-5 py-3 pr-2">
            {!assignmentQuestions.length && <p role="status">Đang tải câu hỏi...</p>}
            {assignmentQuestions.map((item: any, idx: number) => {
              const q = item.question || item
              const qId = q.id
              const answer = mcqAnswers[qId]
              const selectedVal = typeof answer === 'string' ? answer : ''

              const section = item.section_index ?? q.section_index
              const previous = assignmentQuestions[idx - 1]
              const startsSection = section != null && section !== (previous?.section_index ?? previous?.question?.section_index)

              return (
                <Fragment key={qId}>
                  {startsSection && (
                    <h3 className="text-sm font-semibold">
                      {getExamSectionHeading(section, getExamSectionType(q), item.section_title ?? q.section_title)}
                    </h3>
                  )}
                <div className={`p-4 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl ${
                  q.type === 'true_false' ? 'grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto]' : 'space-y-3'
                }`}>
                  <div className="flex items-start justify-between gap-2 sm:col-span-full">
                    <span className="font-bold text-xs text-blue-700 dark:text-orange-400 bg-blue-50 dark:bg-orange-500/15 px-2 py-0.5 rounded-md border border-blue-100 dark:border-orange-500/30">
                      Câu {idx + 1}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-neutral-400">
                      ({item.score || 1.0} điểm)
                    </span>
                  </div>

                  <div className="min-w-0 space-y-3">
                    <div className="text-xs font-medium text-slate-800 dark:text-neutral-100 leading-relaxed">
                      <KaTeXRenderer content={q.content} />
                    </div>

                    <QuestionImagesGallery
                      images={q.images}
                      fallbackUrl={q.image_url}
                      maxHeightClass="max-h-48"
                    />
                  </div>

                  {q.type === 'true_false_group' ? (
                    <TrueFalseAnswerTable
                      questionId={qId}
                      options={q.options}
                      answers={typeof answer === 'object' ? answer : undefined}
                      onChange={(label, value) => setMcqAnswers((prev) => ({
                        ...prev,
                        [qId]: { ...(typeof prev[qId] === 'object' ? prev[qId] : {}), [label]: value },
                      }))}
                    />
                  ) : q.type === 'short_answer' ? (
                    <Input
                      aria-label={`Câu trả lời ngắn cho câu ${idx + 1}`}
                      value={selectedVal}
                      onChange={(e) => setMcqAnswers((prev) => ({ ...prev, [qId]: e.target.value }))}
                      placeholder="Nhập câu trả lời"
                    />
                  ) : (
                    <RadioGroup
                      value={selectedVal}
                      onValueChange={(val) => {
                        setMcqAnswers((prev) => ({
                          ...prev,
                          [qId]: val,
                        }))
                      }}
                      className={q.type === 'true_false' ? 'grid grid-cols-2 gap-2 pt-1' : 'grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1'}
                    >
                      {q.options?.map((opt: any) => {
                        const isChosen = selectedVal === opt.label
                        return (
                          <label
                            key={opt.id || opt.label}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                              isChosen
                                ? 'bg-blue-50 dark:bg-orange-500/20 border-blue-400 dark:border-orange-500 text-blue-900 dark:text-orange-200 shadow-xs'
                                : 'bg-white dark:bg-neutral-900/90 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 text-slate-700 dark:text-neutral-200'
                            }`}
                          >
                            <RadioGroupItem value={opt.label} id={`opt-${qId}-${opt.label}`} />
                            {q.type !== 'true_false' && (
                              <span className="font-bold text-xs text-slate-600 dark:text-neutral-300">{opt.label}.</span>
                            )}
                            <span className="flex-1 space-y-1.5">
                              {opt.content && <KaTeXRenderer content={opt.content} />}
                              {opt.image_url && (
                                <img
                                  src={opt.image_url}
                                  alt={`Đáp án ${opt.label}`}
                                  className="max-h-32 max-w-full object-contain rounded border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
                                />
                              )}
                            </span>
                          </label>
                        )
                      })}
                    </RadioGroup>
                  )}
                </div>
                </Fragment>
              )
            })}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between sm:justify-between">
            <span className="text-xs text-slate-500 dark:text-neutral-400">
              Hãy kiểm tra kỹ các câu hỏi trước khi nhấn nộp bài
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="text-xs rounded-xl dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={() => setSubmitMcqModalOpen(false)}>
                Hủy
              </Button>
              <Button
                className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs rounded-xl px-5 font-semibold"
                onClick={handleSubmitMcq}
                disabled={isSubmitting || !assignmentQuestions.length}
              >
                {isSubmitting
                  ? 'Đang lưu...'
                  : activeAssignment?.my_submission?.status === 'submitted'
                  ? 'Cập nhật bài làm'
                  : 'Nộp bài'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Modal Xem Lại Bài Làm (Hỗ trợ cả Chờ chấm & Đã chấm) */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
          <DialogHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100">
                  Xem lại bài làm: {activeAssignment?.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  {activeAssignment?.my_submission?.status === 'graded'
                    ? 'Bài đã được giáo viên chấm điểm. Đối chiếu câu trả lời của bạn với đáp án và lời giải chi tiết.'
                    : 'Bài đang chờ giáo viên chấm điểm. Bạn có thể xem lại các câu trả lời bạn đã chọn.'}
                </DialogDescription>
              </div>

              {activeAssignment?.my_submission?.status === 'graded' ? (
                <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-xs font-bold px-3 py-1 shrink-0">
                  Điểm số: {reviewData?.submission?.score || activeAssignment?.my_submission?.score} / 10đ
                </Badge>
              ) : (
                <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 text-xs font-semibold px-3 py-1 shrink-0 animate-pulse">
                  <Clock className="h-3 w-3 mr-1 inline" /> Đang chờ chấm
                </Badge>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-3 pr-2">
            {isLoadingReview ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-neutral-400">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 dark:border-orange-500 border-t-transparent mb-3" />
                <p>Đang tải bài làm của bạn...</p>
              </div>
            ) : reviewData?.questions?.length > 0 ? (
              reviewData.questions.map((q: any) => {
                const isGraded = activeAssignment?.my_submission?.status === 'graded'
                const isCorrect = q.is_correct

                return (
                  <div
                    key={q.question_id || q.order_index}
                    className={`p-4 rounded-2xl border transition-all ${
                      isGraded
                        ? isCorrect
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                          : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40'
                        : 'bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-800 dark:text-neutral-100">
                          Câu {q.order_index}
                        </span>

                        {isGraded ? (
                          isCorrect ? (
                            <Badge className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-none text-[10px] gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Đúng (+{q.score}đ)
                            </Badge>
                          ) : q.score > 0 ? (
                            <Badge variant="outline" className="border-amber-400 text-amber-800 dark:text-amber-300">
                              Đúng một phần (+{q.score}đ)
                            </Badge>
                          ) : (
                            <Badge className="bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 border-none text-[10px] gap-1">
                              <XCircle className="h-3 w-3" /> Sai (0đ)
                            </Badge>
                          )
                        ) : (
                          <Badge variant="outline" className="text-[10px] text-slate-600 dark:text-neutral-400 bg-white dark:bg-neutral-800 dark:border-neutral-700">
                            Đã chọn: <b className="ml-1 text-blue-700 dark:text-orange-400">{q.student_answer || 'Chưa chọn'}</b>
                          </Badge>
                        )}
                      </div>

                      {isGraded && (
                        <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                          Đáp án đúng: <b className="text-emerald-700 dark:text-emerald-400">{q.correct_answer}</b>
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-800 dark:text-neutral-100 font-medium">
                      <KaTeXRenderer content={q.content} />
                    </div>
                    {isGraded && (q.type === 'true_false_group' || q.type === 'short_answer') && (
                      <p className="mt-2 text-xs">Câu trả lời của bạn: {q.student_answer || 'Chưa trả lời'}</p>
                    )}

                    {/* Options list */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {q.options?.map((opt: any) => {
                        const isStudent = q.student_answer === opt.label
                        const isTargetCorrect = opt.is_correct || q.correct_answer === opt.label

                        let optClass = 'bg-white dark:bg-neutral-900/90 border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200'
                        if (isGraded) {
                          if (isTargetCorrect) {
                            optClass = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-semibold'
                          } else if (isStudent && !isCorrect) {
                            optClass = 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-900 dark:text-rose-200 line-through'
                          }
                        } else {
                          if (isStudent) {
                            optClass = 'bg-blue-50 dark:bg-orange-500/15 border-blue-400 dark:border-orange-500 text-blue-900 dark:text-orange-300 font-bold'
                          }
                        }

                        return (
                          <div key={opt.id || opt.label} className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${optClass}`}>
                            <span className="font-bold">{opt.label}.</span>
                            <span className="flex-1">
                              <KaTeXRenderer content={opt.content} />
                            </span>
                            {isStudent && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-current">
                                Bạn đã chọn
                              </Badge>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Solution / Giải thích khi đã chấm */}
                    {isGraded && q.solution && (
                      <div className="mt-3 p-2.5 bg-white dark:bg-neutral-950/70 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs text-slate-700 dark:text-neutral-200">
                        <span className="font-bold text-blue-700 dark:text-orange-400">Lời giải chi tiết: </span>
                        <KaTeXRenderer content={q.solution} />
                      </div>
                    )}

                    {/* Ảnh bài giải mẫu / Barem khi đã chấm */}
                    {isGraded && q.solution_image_url && (
                      <div className="mt-2.5 p-2.5 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-xs space-y-1.5">
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">Ảnh bài giải mẫu / Barem đáp án:</span>
                        <div>
                          <img
                            src={q.solution_image_url}
                            alt="Ảnh bài giải mẫu"
                            className="max-h-56 rounded-lg border border-emerald-200 dark:border-neutral-700 object-contain bg-white dark:bg-neutral-900 cursor-pointer"
                            onClick={() => window.open(q.solution_image_url, '_blank')}
                            title="Nhấn để xem kích thước đầy đủ"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-slate-500 dark:text-neutral-400 text-center py-8">
                Không tìm thấy dữ liệu chi tiết bài làm.
              </p>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between sm:justify-between">
            {activeAssignment?.my_submission?.status === 'submitted' ? (
              <Button
                variant="outline"
                className="text-xs rounded-xl text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/40 hover:bg-amber-50 dark:hover:bg-amber-500/10 font-semibold gap-1.5"
                onClick={() => {
                  setReviewModalOpen(false)
                  openMcqModal(activeAssignment)
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Sửa bài làm này
              </Button>
            ) : (
              <span className="text-[11px] text-slate-400 dark:text-neutral-500 italic">
                Bài làm đã chấm điểm không thể sửa lại
              </span>
            )}
            <Button className="text-xs rounded-xl dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" variant="outline" onClick={() => setReviewModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Modal Xem Ảnh / File Đã Nộp Tự Luận */}
      <Dialog open={viewSubmissionModalOpen} onOpenChange={setViewSubmissionModalOpen}>
        <DialogContent className="max-w-2xl bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100">
                  Bài làm đã nộp: {activeAssignment?.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Nộp lúc: {activeAssignment?.my_submission?.submitted_at || 'Mới nộp'}
                </DialogDescription>
              </div>
              {activeAssignment?.my_submission?.status === 'graded' ? (
                <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-xs font-bold">
                  Đã chấm: {activeAssignment?.my_submission?.score} / 10đ
                </Badge>
              ) : (
                <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 text-xs font-semibold animate-pulse">
                  <Clock className="h-3 w-3 mr-1 inline" /> Đang chờ chấm
                </Badge>
              )}
            </div>
          </DialogHeader>

          <div className="py-2 space-y-3">
            {activeAssignment?.my_submission?.file_url ? (
              activeAssignment.my_submission.file_url.startsWith('data:application/pdf') ? (
                <div className="text-center py-6 space-y-3">
                  <FileText className="h-12 w-12 text-rose-500 mx-auto" />
                  <p className="text-xs text-slate-700 dark:text-neutral-200 font-semibold">Tài liệu bài làm PDF</p>
                  <a
                    href={activeAssignment.my_submission.file_url}
                    download="Bai_lam.pdf"
                    className="inline-flex items-center gap-1.5 text-xs text-white bg-rose-600 hover:bg-rose-700 px-4 py-2 rounded-xl font-medium"
                  >
                    <Download className="h-3.5 w-3.5" /> Tải về máy
                  </a>
                </div>
              ) : (
                <img
                  src={activeAssignment.my_submission.file_url}
                  alt="Bài làm của bạn"
                  className="max-h-[60vh] object-contain rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 mx-auto"
                />
              )
            ) : (
              <p className="text-xs text-slate-500 dark:text-neutral-400 text-center py-4">Chưa có file đính kèm.</p>
            )}

            {/* Ghi chú nếu có */}
            {activeAssignment?.my_submission?.content && (
              <div className="p-3 bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 rounded-xl text-xs text-slate-700 dark:text-neutral-300">
                <span className="font-semibold text-slate-900 dark:text-neutral-100">Ghi chú bài làm: </span>
                {activeAssignment.my_submission.content}
              </div>
            )}
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between border-t border-slate-100 dark:border-neutral-800 pt-3">
            {activeAssignment?.my_submission?.status === 'submitted' ? (
              <Button
                variant="outline"
                className="text-xs rounded-xl text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/40 hover:bg-amber-50 dark:hover:bg-amber-500/10 font-semibold gap-1.5"
                onClick={() => {
                  setViewSubmissionModalOpen(false)
                  openEssaySubmitModal(activeAssignment)
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Sửa / Đổi bài nộp
              </Button>
            ) : (
              <span className="text-[11px] text-slate-400 dark:text-neutral-500 italic">
                Bài làm đã chấm điểm không thể sửa lại
              </span>
            )}
            <Button variant="outline" className="text-xs rounded-xl dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={() => setViewSubmissionModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
