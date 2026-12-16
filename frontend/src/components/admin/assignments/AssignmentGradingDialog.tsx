import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  CheckSquare,
  Clock,
  FileText,
  ZoomIn,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Save,
} from 'lucide-react'

interface AssignmentGradingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  submissionLoading: boolean
  submissionDetail: any
  gradeScore: string
  setGradeScore: (val: string) => void
  gradeFeedback: string
  setGradeFeedback: (val: string) => void
  isSavingGrade: boolean
  onSaveGrade: (e: React.FormEvent) => void
  onPreviewImage: (url: string) => void
}

export function AssignmentGradingDialog({
  open,
  onOpenChange,
  submissionLoading,
  submissionDetail,
  gradeScore,
  setGradeScore,
  gradeFeedback,
  setGradeFeedback,
  isSavingGrade,
  onSaveGrade,
  onPreviewImage,
}: AssignmentGradingDialogProps) {
  const quickFeedbacks = [
    'Bài làm rất tốt, trình bày khoa học và chính xác!',
    'Các bước giải đúng nhưng cần lưu ý điều kiện xác định.',
    'Bài làm còn nhầm lẫn ở bước biến đổi rút gọn, cần ôn lại công thức.',
    'Chữ viết rõ ràng, cách làm sáng tạo và đầy đủ.',
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-hidden flex flex-col p-0 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
        <div className="p-6 pb-4 border-b border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/50">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-indigo-600" />
                Chấm bài & Nhận xét bài làm
              </span>

              {submissionDetail?.score !== null && submissionDetail?.score !== undefined && (
                <Badge className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-xs px-2.5 py-0.5 font-bold">
                  Điểm hiện tại: {submissionDetail.score} / 10
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Xem bài làm chi tiết của học sinh, kiểm tra câu trả lời hoặc ảnh bài làm và nhập điểm số & nhận xét.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {submissionLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">
              Đang tải chi tiết bài làm của học sinh...
            </div>
          ) : !submissionDetail ? (
            <div className="py-20 text-center text-xs text-rose-500">
              Không tìm thấy dữ liệu bài nộp.
            </div>
          ) : (
            <>
              {/* Thông tin học sinh & bài nộp */}
              <div className="bg-slate-50 dark:bg-neutral-950/60 rounded-2xl p-4 border border-slate-200/80 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 border border-slate-200 dark:border-neutral-700">
                    <AvatarImage src={submissionDetail.student?.avatar} />
                    <AvatarFallback className="bg-indigo-600 text-white font-bold text-sm">
                      {submissionDetail.student?.name?.slice(0, 2).toUpperCase() || 'HS'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-neutral-100">{submissionDetail.student?.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">{submissionDetail.student?.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-neutral-300">
                  <div className="bg-white dark:bg-neutral-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-800">
                    <span className="text-slate-400 dark:text-neutral-500 mr-1">Bài tập:</span>
                    <strong className="text-slate-800 dark:text-neutral-200">
                      {submissionDetail.assignment?.title || 'Bài tập'}
                    </strong>
                  </div>
                  <div className="bg-white dark:bg-neutral-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-800 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" />
                    <span>Nộp lúc: {submissionDetail.submitted_at || '—'}</span>
                    {submissionDetail.is_late && (
                      <Badge variant="destructive" className="ml-1 text-[10px] py-0 px-1">
                        Nộp trễ
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* THỐNG KÊ NẾU CÓ ĐỀ THI TRẮC NGHIỆM */}
              {submissionDetail.stats && submissionDetail.stats.total_questions > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-neutral-950/60 rounded-xl border border-slate-200 dark:border-neutral-800 text-center">
                    <div className="text-xs text-slate-500 dark:text-neutral-400">Tổng số câu</div>
                    <div className="text-lg font-bold text-slate-800 dark:text-neutral-100 mt-0.5">
                      {submissionDetail.stats.total_questions}
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/25 rounded-xl border border-emerald-200 dark:border-emerald-800/40 text-center">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Số câu đúng</div>
                    <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {submissionDetail.stats.correct_count}
                    </div>
                  </div>
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/25 rounded-xl border border-rose-200 dark:border-rose-800/40 text-center">
                    <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">Số câu sai</div>
                    <div className="text-lg font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                      {submissionDetail.stats.wrong_count}
                    </div>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/25 rounded-xl border border-amber-200 dark:border-amber-800/40 text-center">
                    <div className="text-xs text-amber-600 dark:text-amber-400 font-medium">Chưa trả lời</div>
                    <div className="text-lg font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                      {submissionDetail.stats.unanswered_count}
                    </div>
                  </div>
                </div>
              )}

              {/* PHẦN 1: BÀI TẬP TỰ LUẬN NỘP ẢNH */}
              {submissionDetail.file_url && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-neutral-200 flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-indigo-600" />
                      Ảnh bài làm tự luận do học sinh tải lên:
                    </h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onPreviewImage(submissionDetail.file_url)}
                      className="text-xs h-7 gap-1 dark:border-neutral-700 dark:text-neutral-200"
                    >
                      <ZoomIn className="h-3 w-3" /> Xem ảnh kích thước gốc
                    </Button>
                  </div>

                  <div className="p-4 bg-slate-100 dark:bg-neutral-950/70 rounded-2xl border border-slate-200 dark:border-neutral-800 text-center flex justify-center">
                    <img
                      src={submissionDetail.file_url}
                      alt="Bài làm học sinh"
                      className="max-h-96 rounded-xl shadow-sm object-contain cursor-pointer hover:opacity-95 transition-opacity"
                      onClick={() => onPreviewImage(submissionDetail.file_url)}
                    />
                  </div>
                </div>
              )}

              {/* PHẦN 2: CHI TIẾT CÂU HỎI TRẮC NGHIỆM (NẾU CÓ) */}
              {submissionDetail.questions_review && submissionDetail.questions_review.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-neutral-200 flex items-center gap-1.5">
                    <CheckSquare className="h-4 w-4 text-indigo-600" />
                    Chi tiết câu hỏi & Lựa chọn của học sinh ({submissionDetail.questions_review.length} câu):
                  </h4>

                  <div className="space-y-3">
                    {submissionDetail.questions_review.map((q: any) => {
                      const isCorrect = q.is_correct
                      const answered = !!q.student_answer

                      return (
                        <div
                          key={q.question_id || q.order_index}
                          className={`p-4 rounded-xl border text-xs transition-colors ${
                            !answered
                              ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40'
                              : isCorrect
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                              : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1.5 flex-1">
                              <div className="font-semibold text-slate-900 dark:text-neutral-100 text-xs">
                                <span className="font-bold text-indigo-600 dark:text-indigo-400 mr-1.5">Câu {q.order_index}:</span>
                                {q.content}
                              </div>

                              {q.image_url && (
                                <img
                                  src={q.image_url}
                                  alt="Hình câu hỏi"
                                  className="max-h-36 rounded-lg my-1.5 object-contain"
                                />
                              )}

                              {/* Lựa chọn của câu hỏi */}
                              {(q.type === 'true_false_group' || q.type === 'short_answer') && (
                                <div className="mt-2 space-y-1">
                                  <p>Học sinh trả lời: {q.student_answer || 'Chưa trả lời'}</p>
                                  <p>Đáp án: {q.correct_answer}</p>
                                </div>
                              )}
                              {q.options && q.options.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                  {q.options.map((opt: any) => {
                                    const isChosen = q.student_answer === opt.label
                                    const isOptCorrect = opt.is_correct

                                    let optStyle = 'bg-white dark:bg-neutral-900/90 border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200'
                                    if (isOptCorrect) {
                                      optStyle =
                                        'bg-emerald-100/70 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-semibold'
                                    } else if (isChosen && !isOptCorrect) {
                                      optStyle = 'bg-rose-100/70 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-900 dark:text-rose-200 font-semibold'
                                    }

                                    return (
                                      <div
                                        key={opt.id || opt.label}
                                        className={`p-2 rounded-lg border text-[11px] flex items-center justify-between ${optStyle}`}
                                      >
                                        <span>
                                          <strong className="mr-1.5">{opt.label}.</strong> {opt.content}
                                        </span>
                                        {isChosen && (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] py-0 px-1 border-current"
                                          >
                                            Học sinh chọn
                                          </Badge>
                                        )}
                                      </div>
                                    )
                                  })}
                                </div>
                              )}

                              {q.solution && (
                                <div className="mt-2 text-[11px] bg-white/80 dark:bg-neutral-950/70 p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300">
                                  <strong className="text-indigo-600 dark:text-indigo-400">Lời giải: </strong>
                                  {q.solution}
                                </div>
                              )}

                              {q.solution_image_url && (
                                <div className="mt-2 text-[11px] bg-white/90 dark:bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800/40 text-slate-700 dark:text-neutral-300 space-y-1.5">
                                  <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                                    <span className="flex items-center gap-1">
                                      <ImageIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                      Ảnh đáp án & Barem chấm mẫu:
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onPreviewImage(q.solution_image_url)}
                                      className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                                    >
                                      Phóng to ảnh
                                    </button>
                                  </div>
                                  <img
                                    src={q.solution_image_url}
                                    alt="Ảnh đáp án"
                                    className="max-h-48 rounded border border-slate-200 dark:border-neutral-800 object-contain cursor-pointer bg-white dark:bg-neutral-900"
                                    onClick={() => onPreviewImage(q.solution_image_url)}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Badge kết quả câu hỏi */}
                            <div className="shrink-0">
                              {!answered ? (
                                <Badge className="bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 text-[10px]">
                                  Chưa chọn
                                </Badge>
                              ) : isCorrect ? (
                                <Badge className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-[10px] gap-1">
                                  <CheckCircle2 className="h-3 w-3" /> Đúng (+{q.score ?? 1}đ)
                                </Badge>
                              ) : (
                                <Badge className="bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-400 border-rose-300 dark:border-rose-500/30 text-[10px] gap-1">
                                  <XCircle className="h-3 w-3" /> Sai (0đ)
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* PHẦN 3: FORM NHẬP ĐIỂM SỐ & NHẬN XÉT CỦA GIÁO VIÊN */}
              <form
                onSubmit={onSaveGrade}
                className="bg-indigo-50/50 dark:bg-neutral-950/60 rounded-2xl p-5 border border-indigo-100 dark:border-neutral-800 space-y-4"
              >
                <h4 className="font-bold text-sm text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                  <Save className="h-4 w-4 text-indigo-600" />
                  Chấm điểm & Gửi nhận xét cho học sinh
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-1 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Điểm số (Thang điểm 10) *
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      max="10"
                      value={gradeScore}
                      onChange={(e) => setGradeScore(e.target.value)}
                      placeholder="Ví dụ: 8.5"
                      className="h-10 text-base font-bold text-indigo-700 dark:text-indigo-400 bg-white dark:bg-neutral-900 dark:border-neutral-700"
                      required
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Lời nhận xét / Lời phê của giáo viên:
                    </label>
                    <Textarea
                      rows={3}
                      value={gradeFeedback}
                      onChange={(e) => setGradeFeedback(e.target.value)}
                      placeholder="Nhập lời nhận xét chi tiết, khen ngợi hoặc lưu ý các lỗi sai cần khắc phục..."
                      className="text-xs bg-white dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                    />
                  </div>
                </div>

                {/* Gợi ý nhận xét nhanh */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 mr-1">Gợi ý nhanh:</span>
                  {quickFeedbacks.map((text) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => setGradeFeedback(text)}
                      className="text-[10px] bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 px-2.5 py-1 rounded-full transition-colors"
                    >
                      + {text.slice(0, 32)}...
                    </button>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={isSavingGrade}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-10 px-6 gap-2 shadow-sm"
                  >
                    <Save className="h-4 w-4" />
                    {isSavingGrade ? 'Đang lưu điểm...' : 'Lưu điểm & Gửi nhận xét'}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
