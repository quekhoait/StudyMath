'use client'

import { useState, useEffect } from 'react'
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
  Image as ImageIcon
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)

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
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, string>>({})
  const [reviewData, setReviewData] = useState<any>(null)
  const [isLoadingReview, setIsLoadingReview] = useState(false)

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [resAssignments, resClasses] = await Promise.all([
        apiClient.get('/assignments'),
        apiClient.get('/classes').catch(() => ({ data: { data: [] } })),
      ])

      const aList = resAssignments.data?.data || []
      const cList = resClasses.data?.data || []

      setAssignments(aList)
      setClasses(cList)
    } catch {
      toast.error('Không thể tải danh sách bài tập.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Filter assignments based on tab selection
  const filteredAssignments = assignments.filter((item) => {
    if (selectedClassFilter === 'all') return true
    if (selectedClassFilter === 'individual') return !item.is_class
    return item.is_class && String(item.class_id) === String(selectedClassFilter)
  })

  // Open Essay / PDF Modal
  const openEssaySubmitModal = (assignment: any) => {
    setActiveAssignment(assignment)
    setSolutionText('')
    setFileUrl(assignment.my_submission?.file_url || '')
    setFileName('')
    setSubmitEssayModalOpen(true)
  }

  // Handle Essay / PDF Submit
  const handleSubmitEssay = async () => {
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
      toast.success('Đã nộp bài tập thành công! Giáo viên sẽ sớm chấm bài cho bạn.')
      setSubmitEssayModalOpen(false)
      loadData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Nộp bài thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open MCQ Modal
  const openMcqModal = (assignment: any) => {
    setActiveAssignment(assignment)
    setMcqAnswers({})
    setSubmitMcqModalOpen(true)
  }

  // Handle MCQ Submit
  const handleSubmitMcq = async () => {
    const questions = activeAssignment?.exam?.questions || []
    const totalQ = questions.length
    const answeredCount = Object.keys(mcqAnswers).length

    if (answeredCount < totalQ) {
      if (!confirm(`Bạn mới trả lời ${answeredCount}/${totalQ} câu hỏi. Bạn có chắc muốn nộp bài không?`)) {
        return
      }
    }

    try {
      setIsSubmitting(true)
      const res = await apiClient.post(`/assignments/${activeAssignment.id}/submit`, {
        answers: mcqAnswers,
      })
      const scored = res.data?.data?.score
      toast.success(
        scored !== undefined && scored !== null
          ? `Đã nộp bài trắc nghiệm thành công! Điểm của bạn: ${scored} / 10đ`
          : 'Đã nộp bài trắc nghiệm thành công!'
      )
      setSubmitMcqModalOpen(false)
      loadData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Nộp bài trắc nghiệm thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open Detailed Review
  const openSubmissionReview = async (assignment: any) => {
    const subId = assignment.my_submission?.id
    if (!subId) return
    setActiveAssignment(assignment)
    setReviewModalOpen(true)
    setIsLoadingReview(true)

    try {
      const res = await apiClient.get(`/assignments/submissions/${subId}`)
      setReviewData(res.data?.data)
    } catch {
      toast.error('Không thể tải chi tiết bài nộp.')
    } finally {
      setIsLoadingReview(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Các bài tập của tôi</h1>
        <p className="text-xs text-slate-500 mt-1">
          Xem danh sách bài tập được thầy cô giao theo từng lớp học, nộp bài tự luận/PDF hoặc làm trắc nghiệm trực tuyến
        </p>
      </div>

      {/* Class Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <Button
          variant={selectedClassFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          className="text-xs h-8 rounded-xl font-medium"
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
              className="text-xs h-8 rounded-xl font-medium"
              onClick={() => setSelectedClassFilter(String(c.id))}
            >
              <GraduationCap className="h-3.5 w-3.5 mr-1" /> {c.name} ({count})
            </Button>
          )
        })}

        <Button
          variant={selectedClassFilter === 'individual' ? 'default' : 'outline'}
          size="sm"
          className="text-xs h-8 rounded-xl font-medium"
          onClick={() => setSelectedClassFilter('individual')}
        >
          <User className="h-3.5 w-3.5 mr-1" /> Giao riêng cho tôi ({assignments.filter((a) => !a.is_class).length})
        </Button>
      </div>

      {/* Assignment List */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent mb-3" />
          <p className="text-xs text-slate-500">Đang tải danh sách bài tập của bạn...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 bg-white shadow-none rounded-2xl">
          <CardContent className="p-12 text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Không có bài tập nào</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tuyệt vời! Bạn đã hoàn thành hết các bài tập hoặc lớp này chưa có bài tập mới được giao.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((item) => {
            const mySub = item.my_submission
            const isMcq = item.exam && item.exam.questions && item.exam.questions.length > 0
            const isGraded = mySub?.status === 'graded'
            const isSubmitted = mySub?.status === 'submitted' || isGraded

            return (
              <Card
                key={item.id}
                className={`border shadow-sm rounded-2xl transition-all overflow-hidden bg-white ${
                  isGraded
                    ? 'border-emerald-200 hover:border-emerald-300'
                    : isSubmitted
                    ? 'border-blue-200 hover:border-blue-300'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2.5 flex-1">
                    {/* Header Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      {item.is_class ? (
                        <Badge variant="secondary" className="text-xs bg-slate-100 text-slate-700 font-semibold">
                          <GraduationCap className="h-3.5 w-3.5 mr-1 text-blue-600" />
                          {item.class_name || `Lớp học #${item.class_id}`}
                        </Badge>
                      ) : (
                        <Badge className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-semibold">
                          <User className="h-3 w-3 mr-1" /> Giao riêng cho bạn
                        </Badge>
                      )}

                      {isMcq ? (
                        <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs font-semibold">
                          <Sparkles className="h-3 w-3 mr-1" /> Trắc nghiệm ({item.exam.questions.length} câu)
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold">
                          <FileText className="h-3 w-3 mr-1" /> Tự luận / Nộp file
                        </Badge>
                      )}

                      {/* Status Badges */}
                      {isGraded ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-xs font-bold px-2.5 py-0.5">
                          <Award className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                          Điểm số: {mySub.score} / 10
                        </Badge>
                      ) : isSubmitted ? (
                        <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold">
                          <Clock className="h-3 w-3 mr-1 text-blue-600" /> Đã nộp (Chờ giáo viên chấm)
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-semibold">
                          <AlertCircle className="h-3 w-3 mr-1 text-rose-600" /> Chưa nộp
                        </Badge>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <span className="flex items-center gap-1 font-medium text-slate-600">
                        <User className="h-3.5 w-3.5 text-slate-400" /> Giáo viên: {item.creator?.name || 'Thầy/Cô'}
                      </span>
                      <span className="flex items-center gap-1 text-rose-600 font-medium">
                        <Clock className="h-3.5 w-3.5" /> Hạn nộp: {item.due_at || 'Không giới hạn'}
                      </span>
                      {mySub?.submitted_at && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" /> Đã nộp lúc: {mySub.submitted_at}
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
                          download={`${item.title}.pdf`}
                          className="inline-flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl font-semibold transition-colors"
                        >
                          <Download className="h-3.5 w-3.5 text-rose-600" /> Tải đề bài PDF đính kèm
                        </a>
                      </div>
                    )}

                    {/* Nhận xét & Đánh giá của giáo viên */}
                    {(mySub?.feedback || mySub?.grade?.feedback) && (
                      <div className="mt-2 p-3.5 bg-emerald-50/90 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-start gap-2.5">
                        <MessageSquare className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-emerald-900">
                            Nhận xét từ thầy cô ({mySub?.grade?.graded_at || 'Mới chấm'}):
                          </p>
                          <p className="text-xs text-emerald-900/90 mt-0.5 whitespace-pre-wrap leading-relaxed">
                            {mySub.feedback || mySub.grade?.feedback}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end justify-center gap-2 pt-2 lg:pt-0 shrink-0">
                    {!isSubmitted ? (
                      isMcq ? (
                        <Button
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 px-5 rounded-xl font-semibold gap-1.5 shadow-xs"
                          onClick={() => openMcqModal(item)}
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Làm bài trắc nghiệm ngay
                        </Button>
                      ) : (
                        <Button
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-9 px-5 rounded-xl font-semibold gap-1.5 shadow-xs"
                          onClick={() => openEssaySubmitModal(item)}
                        >
                          <UploadCloud className="h-3.5 w-3.5" /> Nộp bài giải (Ảnh / File PDF)
                        </Button>
                      )
                    ) : (
                      <div className="flex flex-col gap-2">
                        {isMcq ? (
                          <Button
                            variant="outline"
                            className="text-xs h-8 px-4 rounded-xl text-indigo-700 border-indigo-200 hover:bg-indigo-50 font-semibold gap-1.5"
                            onClick={() => openSubmissionReview(item)}
                          >
                            <Eye className="h-3.5 w-3.5 text-indigo-600" /> Xem chi tiết bài làm & câu sai
                          </Button>
                        ) : mySub?.file_url ? (
                          <Button
                            variant="outline"
                            className="text-xs h-8 px-4 rounded-xl text-slate-700 border-slate-200 hover:bg-slate-50 font-semibold gap-1.5"
                            onClick={() => {
                              setActiveAssignment(item)
                              setViewSubmissionModalOpen(true)
                            }}
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" /> Xem ảnh/file đã nộp
                          </Button>
                        ) : (
                          <Button variant="outline" disabled className="text-xs h-8 rounded-xl text-emerald-700 bg-emerald-50 border-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" /> Đã nộp bài
                          </Button>
                        )}

                        {/* Cho phép nộp lại nếu giáo viên chưa chấm hoặc tự luận */}
                        {!isGraded && !isMcq && (
                          <Button
                            variant="ghost"
                            className="text-[11px] text-blue-600 hover:text-blue-700 h-7 px-2"
                            onClick={() => openEssaySubmitModal(item)}
                          >
                            Nộp lại bài làm khác
                          </Button>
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

      {/* 1. Modal Nộp Tự Luận & Upload Ảnh / PDF */}
      <Dialog open={submitEssayModalOpen} onOpenChange={setSubmitEssayModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Nộp bài tập tự luận: {activeAssignment?.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Chụp ảnh bài làm ra giấy/vở hoặc tải lên file PDF để giáo viên chấm điểm
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Hướng dẫn của đề bài */}
            {activeAssignment?.description && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Yêu cầu đề bài: </span>
                {activeAssignment.description}
              </div>
            )}

            {/* Upload File / Ảnh */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-800">
                Tải ảnh bài làm hoặc File PDF (*):
              </label>

              <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 rounded-2xl p-5 text-center transition-all cursor-pointer relative">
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
                  <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      Nhấn vào đây để tải ảnh hoặc file PDF bài làm
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Hỗ trợ định dạng PNG, JPG, JPEG hoặc PDF (Tối đa 15MB)
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview */}
              {fileUrl && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      {fileUrl.startsWith('data:application/pdf') ? (
                        <FileText className="h-4 w-4 text-rose-500" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-blue-500" />
                      )}
                      Đã chọn: {fileName || 'Tài liệu bài làm'}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs text-rose-600 hover:text-rose-700 h-6 px-2"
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
                      className="max-h-56 object-contain rounded-lg border border-slate-200 mx-auto"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Lời giải hoặc ghi chú thêm */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800">
                Ghi chú lời giải trực tuyến (Tùy chọn):
              </label>
              <Textarea
                rows={3}
                placeholder="Nhập ghi chú hoặc tóm tắt các bước giải nếu muốn..."
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                className="text-xs rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button variant="outline" className="text-xs rounded-xl" onClick={() => setSubmitEssayModalOpen(false)}>
              Hủy
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-xl px-5"
              onClick={handleSubmitEssay}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Đang nộp...' : 'Xác nhận nộp bài'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. Modal Làm Bài Trắc Nghiệm Trực Tuyến */}
      <Dialog open={submitMcqModalOpen} onOpenChange={setSubmitMcqModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Làm bài trắc nghiệm: {activeAssignment?.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Chọn câu trả lời đúng cho từng câu hỏi bên dưới và nhấn nộp bài
                </DialogDescription>
              </div>
              <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs shrink-0">
                Đã làm: {Object.keys(mcqAnswers).length} / {activeAssignment?.exam?.questions?.length || 0} câu
              </Badge>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-5 py-3 pr-2">
            {activeAssignment?.exam?.questions?.map((item: any, idx: number) => {
              const q = item.question || item
              const qId = q.id
              const selectedVal = mcqAnswers[qId] || ''

              return (
                <div key={qId} className="p-4 bg-slate-50/70 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                      Câu {idx + 1}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      ({item.score || 1.0} điểm)
                    </span>
                  </div>

                  <div className="text-xs font-medium text-slate-800 leading-relaxed">
                    <KaTeXRenderer content={q.content} />
                  </div>

                  {q.image_url && (
                    <img
                      src={q.image_url}
                      alt={`Câu hỏi ${idx + 1}`}
                      className="max-h-48 object-contain rounded-lg border border-slate-200 mx-auto"
                    />
                  )}

                  {/* Options */}
                  <RadioGroup
                    value={selectedVal}
                    onValueChange={(val) => {
                      setMcqAnswers((prev) => ({
                        ...prev,
                        [qId]: val,
                      }))
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1"
                  >
                    {q.options?.map((opt: any) => {
                      const isChosen = selectedVal === opt.label
                      return (
                        <label
                          key={opt.id || opt.label}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            isChosen
                              ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <RadioGroupItem value={opt.label} id={`opt-${qId}-${opt.label}`} />
                          <span className="font-bold text-xs text-slate-600">{opt.label}.</span>
                          <span className="flex-1">
                            <KaTeXRenderer content={opt.content} />
                          </span>
                        </label>
                      )
                    })}
                  </RadioGroup>
                </div>
              )
            })}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-between sm:justify-between">
            <span className="text-xs text-slate-500">
              Hãy kiểm tra kỹ các câu hỏi trước khi nhấn nộp bài
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="text-xs rounded-xl" onClick={() => setSubmitMcqModalOpen(false)}>
                Hủy
              </Button>
              <Button
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded-xl px-5 font-semibold"
                onClick={handleSubmitMcq}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang chấm điểm...' : 'Nộp bài trắc nghiệm'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Modal Xem Chi Tiết Bài Làm & Câu Sai Trắc Nghiệm */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Kết quả chi tiết: {activeAssignment?.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Đối chiếu câu trả lời của bạn với đáp án chính xác và lời giải chi tiết
                </DialogDescription>
              </div>
              {reviewData && (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-xs font-bold px-3 py-1">
                  Điểm số: {reviewData.submission?.score} / 10đ
                </Badge>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-3 pr-2">
            {isLoadingReview ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Đang tải kết quả bài làm...
              </div>
            ) : reviewData?.questions?.length > 0 ? (
              reviewData.questions.map((q: any) => {
                const isCorrect = q.is_correct
                return (
                  <div
                    key={q.question_id || q.order_index}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs px-2 py-0.5 rounded-md bg-white border border-slate-200">
                          Câu {q.order_index}
                        </span>
                        {isCorrect ? (
                          <Badge className="bg-emerald-100 text-emerald-700 border-none text-[10px] gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Đúng (+{q.score}đ)
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-100 text-rose-700 border-none text-[10px] gap-1">
                            <XCircle className="h-3 w-3" /> Sai (0đ)
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Đáp án đúng: <b className="text-emerald-700">{q.correct_answer}</b>
                      </span>
                    </div>

                    <div className="text-xs text-slate-800 font-medium">
                      <KaTeXRenderer content={q.content} />
                    </div>

                    {/* Options list */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {q.options?.map((opt: any) => {
                        const isStudent = q.student_answer === opt.label
                        const isTargetCorrect = opt.is_correct || q.correct_answer === opt.label

                        let optClass = 'bg-white border-slate-200 text-slate-700'
                        if (isTargetCorrect) {
                          optClass = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold'
                        } else if (isStudent && !isCorrect) {
                          optClass = 'bg-rose-50 border-rose-400 text-rose-900 line-through'
                        }

                        return (
                          <div key={opt.id || opt.label} className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${optClass}`}>
                            <span className="font-bold">{opt.label}.</span>
                            <span className="flex-1">
                              <KaTeXRenderer content={opt.content} />
                            </span>
                            {isStudent && (
                              <Badge variant="outline" className="text-[9px] px-1 py-0 border-current">
                                Bạn chọn
                              </Badge>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Solution / Giải thích */}
                    {q.solution && (
                      <div className="mt-3 p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700">
                        <span className="font-bold text-blue-700">Lời giải chi tiết: </span>
                        <KaTeXRenderer content={q.solution} />
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-slate-500 text-center py-8">
                Không tìm thấy dữ liệu chi tiết bài làm.
              </p>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100">
            <Button className="text-xs rounded-xl" onClick={() => setReviewModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Modal Xem Ảnh / File Đã Nộp */}
      <Dialog open={viewSubmissionModalOpen} onOpenChange={setViewSubmissionModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Bài làm đã nộp: {activeAssignment?.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Nộp lúc: {activeAssignment?.my_submission?.submitted_at}
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-3">
            {activeAssignment?.my_submission?.file_url ? (
              activeAssignment.my_submission.file_url.startsWith('data:application/pdf') ? (
                <div className="text-center py-6 space-y-3">
                  <FileText className="h-12 w-12 text-rose-500 mx-auto" />
                  <p className="text-xs text-slate-700 font-semibold">Tài liệu bài làm PDF</p>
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
                  className="max-h-[60vh] object-contain rounded-xl border border-slate-200 mx-auto"
                />
              )
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">Chưa có file đính kèm.</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" className="text-xs rounded-xl" onClick={() => setViewSubmissionModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
