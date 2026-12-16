import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Award,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  Image as ImageIcon,
  CheckSquare,
  Check,
  HelpCircle,
} from 'lucide-react'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'

interface StudentSubmissionDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  loadingSubmission: boolean
  submissionDetail: any
  gradeScore: string
  setGradeScore: (val: string) => void
  gradeFeedback: string
  setGradeFeedback: (val: string) => void
  isGrading: boolean
  onSaveGrade: () => void
}

export function StudentSubmissionDetailDialog({
  open,
  onOpenChange,
  loadingSubmission,
  submissionDetail,
  gradeScore,
  setGradeScore,
  gradeFeedback,
  setGradeFeedback,
  isGrading,
  onSaveGrade,
}: StudentSubmissionDetailDialogProps) {
  const [questionFilter, setQuestionFilter] = useState<'all' | 'wrong' | 'correct'>('all')

  const questionsReview = submissionDetail?.questions_review || []
  const filteredQuestions = questionsReview.filter((q: any) => {
    if (questionFilter === 'wrong') return q.is_correct === false
    if (questionFilter === 'correct') return q.is_correct === true
    return true
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
        <DialogHeader className="border-b border-slate-100 dark:border-neutral-800 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-600" />
                Kết quả bài làm: {submissionDetail?.student?.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Bài tập:{' '}
                <strong className="text-slate-800 dark:text-neutral-200">
                  {submissionDetail?.assignment?.title || submissionDetail?.exam?.title || 'Bài tập'}
                </strong>{' '}
                • Nộp lúc: {submissionDetail?.submitted_at || 'Vừa xong'}
              </DialogDescription>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] text-slate-500 dark:text-neutral-400 uppercase font-bold tracking-wider">
                  Điểm số
                </div>
                <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                  {submissionDetail?.score !== null && submissionDetail?.score !== undefined
                    ? `${submissionDetail?.score}đ`
                    : 'Chưa chấm'}
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        {loadingSubmission ? (
          <div className="text-center py-16 text-xs text-slate-400">
            Đang tải kết quả bài làm...
          </div>
        ) : !submissionDetail ? (
          <div className="text-center py-12 text-xs text-slate-400">
            Không tìm thấy thông tin bài nộp.
          </div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* THỐNG KÊ NHANH NẾU LÀ BÀI TRẮC NGHIỆM */}
            {submissionDetail.stats && submissionDetail.stats.total_questions > 0 && (
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 rounded-xl flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Số câu đúng</div>
                    <div className="text-xl font-bold text-emerald-900 dark:text-emerald-200">
                      {submissionDetail.stats.correct_count} / {submissionDetail.stats.total_questions}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-rose-50 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/40 rounded-xl flex items-center gap-3">
                  <XCircle className="h-8 w-8 text-rose-600 dark:text-rose-400" />
                  <div>
                    <div className="text-xs text-rose-700 dark:text-rose-400 font-medium">Số câu sai</div>
                    <div className="text-xl font-bold text-rose-900 dark:text-rose-200">
                      {submissionDetail.stats.wrong_count} câu
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 rounded-xl flex items-center gap-3">
                  <AlertCircle className="h-8 w-8 text-slate-500 dark:text-neutral-400" />
                  <div>
                    <div className="text-xs text-slate-600 dark:text-neutral-400 font-medium">Chưa làm</div>
                    <div className="text-xl font-bold text-slate-800 dark:text-neutral-100">
                      {submissionDetail.stats.unanswered_count} câu
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* BÀI LÀM TỰ LUẬN (ẢNH HOẶC FILE DO HỌC SINH UPLOAD) */}
            {submissionDetail.file_url && (
              <div className="border border-slate-200 dark:border-neutral-800 rounded-xl p-4 bg-slate-50/50 dark:bg-neutral-950/60 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Ảnh bài làm tự luận do học sinh tải lên:
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 gap-1 dark:border-neutral-700 dark:text-neutral-200"
                    onClick={() => window.open(submissionDetail.file_url, '_blank')}
                  >
                    <ExternalLink className="h-3 w-3" /> Mở ảnh đầy đủ
                  </Button>
                </div>

                <div className="border border-slate-200 dark:border-neutral-800 rounded-lg overflow-hidden bg-white dark:bg-neutral-950 max-h-96 flex items-center justify-center p-2">
                  <img
                    src={submissionDetail.file_url}
                    alt="Bài làm của học sinh"
                    className="max-h-80 object-contain rounded cursor-pointer hover:opacity-95"
                    onClick={() => window.open(submissionDetail.file_url, '_blank')}
                  />
                </div>
              </div>
            )}

            {/* CHI TIẾT CÂU HỎI TRẮC NGHIỆM (ĐÚNG / SAI / LỜI GIẢI) */}
            {questionsReview && questionsReview.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pt-2">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Chi tiết từng câu hỏi & đáp án ({filteredQuestions.length}):
                  </h3>

                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-neutral-950 p-1 rounded-lg border border-slate-200 dark:border-neutral-800">
                    <button
                      onClick={() => setQuestionFilter('all')}
                      className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                        questionFilter === 'all'
                          ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 shadow-xs'
                          : 'text-slate-600 dark:text-neutral-400'
                      }`}
                    >
                      Tất cả ({questionsReview.length})
                    </button>
                    <button
                      onClick={() => setQuestionFilter('wrong')}
                      className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                        questionFilter === 'wrong'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      ❌ Câu sai ({submissionDetail.stats?.wrong_count || 0})
                    </button>
                    <button
                      onClick={() => setQuestionFilter('correct')}
                      className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                        questionFilter === 'correct'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      ✓ Câu đúng ({submissionDetail.stats?.correct_count || 0})
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredQuestions.map((q: any) => {
                    const isCorrect = q.is_correct === true
                    const isWrong = q.is_correct === false && q.student_answer

                    return (
                      <div
                        key={q.question_id || q.order_index}
                        className={`border rounded-xl p-4 transition-all ${
                          isCorrect
                            ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/20 dark:bg-emerald-950/20'
                            : isWrong
                            ? 'border-rose-300 dark:border-rose-800/40 bg-rose-50/20 dark:bg-rose-950/20 ring-1 ring-rose-200 dark:ring-rose-900/30'
                            : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-bold text-xs text-slate-800 dark:text-neutral-200">
                            Câu {q.order_index}:
                          </span>

                          {isCorrect ? (
                            <Badge className="bg-emerald-600 text-white text-[10px] gap-1">
                              <Check className="h-3 w-3" /> Đúng (+{q.score}đ)
                            </Badge>
                          ) : q.score > 0 ? (
                            <Badge variant="outline" className="border-amber-400 text-amber-800 dark:text-amber-300">
                              Đúng một phần (+{q.score}đ)
                            </Badge>
                          ) : isWrong ? (
                            <Badge className="bg-rose-600 text-white text-[10px] gap-1 font-bold">
                              ❌ SAI (0đ)
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-400 dark:text-neutral-500 text-[10px]">
                              Chưa trả lời
                            </Badge>
                          )}
                        </div>

                        <div className="text-xs text-slate-900 dark:text-neutral-100 font-medium leading-relaxed mb-3">
                          <KaTeXRenderer content={q.content} />
                        </div>
                        {(q.type === 'true_false_group' || q.type === 'short_answer') && (
                          <div className="mb-3 space-y-1 text-xs">
                            <p>Học sinh trả lời: {q.student_answer || 'Chưa trả lời'}</p>
                            <p>Đáp án: {q.correct_answer}</p>
                          </div>
                        )}

                        {q.image_url && (
                          <img
                            src={q.image_url}
                            alt="Hình minh họa"
                            className="max-h-48 object-contain rounded border border-slate-200 dark:border-neutral-800 mb-3 bg-white dark:bg-neutral-900"
                          />
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                          {q.options?.map((opt: any) => {
                            const isStudentPick =
                              String(q.student_answer || '').toUpperCase() ===
                              String(opt.label).toUpperCase()
                            const isTargetCorrect = opt.is_correct

                            let optClass = 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/90 text-slate-700 dark:text-neutral-200'
                            if (isTargetCorrect) {
                              optClass =
                                'border-emerald-500 dark:border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                            }
                            if (isStudentPick && !isTargetCorrect) {
                              optClass =
                                'border-rose-500 dark:border-rose-600 bg-rose-100 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold line-through'
                            }

                            return (
                              <div
                                key={opt.id || opt.label}
                                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${optClass}`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-neutral-800 flex items-center justify-center font-bold text-[10px] shrink-0 text-slate-700 dark:text-neutral-300">
                                    {opt.label}
                                  </span>
                                  <div className="text-xs">
                                    <KaTeXRenderer content={opt.content} />
                                  </div>
                                </div>

                                <div className="text-[10px] shrink-0 pl-2">
                                  {isTargetCorrect && (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                                      ✓ Đáp án đúng
                                    </span>
                                  )}
                                  {isStudentPick && !isTargetCorrect && (
                                    <span className="text-rose-700 dark:text-rose-400 font-bold flex items-center gap-0.5">
                                      ❌ Đã chọn (Sai)
                                    </span>
                                  )}
                                  {isStudentPick && isTargetCorrect && (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                                      (Bạn chọn đúng)
                                    </span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {q.solution && (
                          <div className="p-3 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-lg text-xs space-y-1">
                            <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1">
                              <HelpCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> Lời giải chi tiết:
                            </span>
                            <div className="text-amber-800 dark:text-amber-200 leading-relaxed">
                              <KaTeXRenderer content={q.solution} />
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* FORM CHẤM ĐIỂM & NHẬN XÉT CỦA GIÁO VIÊN */}
            <div className="border border-indigo-200 dark:border-neutral-800 bg-indigo-50/40 dark:bg-neutral-950/60 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Chấm điểm & Gửi nhận xét cho học sinh
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Điểm số (thang 10):</label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    placeholder="Ví dụ: 8.5"
                    value={gradeScore}
                    onChange={(e) => setGradeScore(e.target.value)}
                    className="text-xs h-9 font-bold bg-white dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100"
                  />
                </div>

                <div className="sm:col-span-3 space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                    Lời phê / Nhận xét của giáo viên:
                  </label>
                  <Input
                    placeholder="Ví dụ: Bài làm tốt, chú ý cách trình bày ở bước rút gọn..."
                    value={gradeFeedback}
                    onChange={(e) => setGradeFeedback(e.target.value)}
                    className="text-xs h-9 bg-white dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  size="sm"
                  disabled={isGrading}
                  onClick={onSaveGrade}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-8"
                >
                  <Check className="h-3.5 w-3.5" />
                  {isGrading ? 'Đang lưu...' : 'Lưu điểm & Nhận xét'}
                </Button>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="border-t border-slate-100 dark:border-neutral-800 pt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
