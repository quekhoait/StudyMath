import { Fragment } from 'react'
import { getExamSectionHeading, getExamSectionType } from '@/lib/examSections'
import { getQuestionTypeLabel } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { QuestionImagesGallery } from '@/components/math/QuestionImagesGallery'
import {
  FileCheck,
  Lock,
  Globe,
  ExternalLink,
  Share2,
  Plus,
  Mail,
  BookOpen,
  HelpCircle,
  Image as ImageIcon,
  FileText,
  Edit3,
} from 'lucide-react'

interface ExamDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  examDetail: any
  loading: boolean
  onOpenShare: (exam: any) => void
  onOpenEdit: (exam: any) => void
}

export function ExamDetailDialog({
  open,
  onOpenChange,
  examDetail,
  loading,
  onOpenShare,
  onOpenEdit,
}: ExamDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
        <DialogHeader className="border-b border-slate-100 dark:border-neutral-800 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-indigo-600" />
                {examDetail?.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Khối {examDetail?.grade} • Thời gian: {examDetail?.duration_minutes} phút • Thang điểm: {examDetail?.total_score}đ
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2">
              {examDetail?.status === 'private' ? (
                <Badge className="bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-500/30 text-xs">
                  <Lock className="h-3 w-3 mr-1" /> Riêng tư (Private)
                </Badge>
              ) : examDetail?.is_public ? (
                <Badge className="bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-xs">
                  <Globe className="h-3 w-3 mr-1" /> Công khai (Public)
                </Badge>
              ) : (
                <Badge className="bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 text-xs">
                  Chờ duyệt / Bản nháp
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-16 text-xs text-slate-400 dark:text-neutral-500">Đang tải chi tiết đề thi...</div>
        ) : !examDetail ? (
          <div className="text-center py-12 text-xs text-slate-400 dark:text-neutral-500">Không tìm thấy thông tin đề thi.</div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* Thống kê nhanh */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-neutral-950/60 p-3 rounded-xl border border-slate-100 dark:border-neutral-800 text-xs">
              <div>
                <span className="text-slate-400 dark:text-neutral-500 block text-[10px]">Tác giả</span>
                <span className="font-semibold text-slate-800 dark:text-neutral-200">{examDetail.author_name || 'Giáo viên'}</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-neutral-500 block text-[10px]">Độ khó</span>
                <span className="font-semibold text-slate-800 dark:text-neutral-200 uppercase">{examDetail.difficulty}</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-neutral-500 block text-[10px]">Số lượng câu hỏi</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">{examDetail.questions?.length || 0} câu</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-neutral-500 block text-[10px]">Chế độ</span>
                <span className="font-semibold text-slate-800 dark:text-neutral-200">
                  {examDetail.status === 'private' ? 'Chia sẻ riêng' : 'Mở công khai'}
                </span>
              </div>
            </div>

            {/* Nếu đề thi có đính kèm file PDF */}
            {examDetail.pdf_url && (
              <div className="space-y-3 p-4 bg-rose-50/60 dark:bg-rose-950/20 rounded-2xl border border-rose-200 dark:border-rose-800/40 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                      PDF
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                        Tài liệu / Đề thi PDF (Lưu trên Cloudinary)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                        Bạn có thể xem toàn bộ đề thi trực tiếp ngay bên dưới mà không cần tải về máy
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={examDetail.pdf_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-rose-900/30 border border-rose-300 dark:border-rose-700/60 px-3 py-1.5 rounded-lg font-semibold shadow-2xs transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Mở tab riêng
                    </a>
                  </div>
                </div>

                {/* KHUNG XEM TRỰC TIẾP FILE PDF TRÊN WEB */}
                <div className="w-full h-[650px] rounded-xl overflow-hidden border border-slate-300 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-950 shadow-inner">
                  <iframe
                    src={examDetail.pdf_url}
                    className="w-full h-full border-none"
                    title="Nội dung đề thi PDF"
                  />
                </div>
              </div>
            )}

            {/* Nếu là đề Private: Hiển thị danh sách email được chia sẻ */}
            {examDetail.status === 'private' && (
              <div className="border border-purple-200 dark:border-purple-800/40 bg-purple-50/40 dark:bg-purple-950/20 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                    <Share2 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    Danh sách email học sinh được quyền làm bài ({examDetail.shared_emails?.length || 0}):
                  </span>
                  <Button
                    size="sm"
                    onClick={() => onOpenShare(examDetail)}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Thêm email
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {examDetail.shared_emails && examDetail.shared_emails.length > 0 ? (
                    examDetail.shared_emails.map((email: string) => (
                      <Badge key={email} variant="outline" className="text-xs bg-white dark:bg-neutral-900 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-700 py-1 px-2 gap-1.5">
                        <Mail className="h-3 w-3 text-purple-500" />
                        <span className="font-mono">{email}</span>
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-neutral-500 italic">Chưa chia sẻ cho học sinh nào.</span>
                  )}
                </div>
              </div>
            )}

            {/* Danh sách các câu hỏi trong đề */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Nội dung chi tiết các câu hỏi ({examDetail.questions?.length || 0} câu):
              </h3>

              {examDetail.questions && examDetail.questions.length > 0 ? (
                examDetail.questions.map((q: any, idx: number) => {
                  const isEssay = q.type === 'essay'
                  const startsSection = q.section_index != null && q.section_index !== examDetail.questions[idx - 1]?.section_index
                  return (
                    <Fragment key={q.id || idx}>
                      {startsSection && (
                        <h3 className="pt-2 text-sm font-semibold">
                          {getExamSectionHeading(q.section_index, getExamSectionType(q), q.section_title)}
                        </h3>
                      )}
                    <div className="border border-slate-200 dark:border-neutral-800 rounded-xl p-4 bg-white dark:bg-neutral-950/60 space-y-3 shadow-xs">
                      {/* Header câu hỏi */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-neutral-100">
                            Câu {q.order_index || idx + 1}:
                          </span>
                          <Badge variant="outline" className="text-[10px] dark:border-neutral-700 dark:text-neutral-300">
                            {getQuestionTypeLabel(q.type)}
                          </Badge>
                        </div>
                        <Badge className="bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30 text-xs font-bold">
                          {q.score || 1.0} điểm
                        </Badge>
                      </div>

                      {/* Nội dung đề bài */}
                      <div className="text-xs text-slate-800 dark:text-neutral-200 font-medium leading-relaxed">
                        <KaTeXRenderer content={q.content} />
                      </div>

                      {/* Ảnh đính kèm câu hỏi nếu có */}
                      <QuestionImagesGallery
                        images={q.images}
                        fallbackUrl={q.image_url}
                        maxHeightClass="max-h-48"
                      />

                      {/* Các phương án trắc nghiệm A, B, C, D */}
                      {!isEssay && q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {q.options.map((opt: any) => (
                            <div
                              key={opt.id}
                              className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                                opt.is_correct
                                  ? 'border-emerald-500 dark:border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                                  : 'border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/90 text-slate-700 dark:text-neutral-200'
                              }`}
                            >
                              <div className="flex items-start gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-slate-200/80 dark:bg-neutral-800 flex items-center justify-center font-bold text-[10px] shrink-0 text-slate-700 dark:text-neutral-300 mt-0.5">
                                  {q.type === 'true_false_group' ? opt.label.toLowerCase() : opt.label}
                                </span>
                                <div className="text-xs space-y-1.5 min-w-0">
                                  {opt.content && <KaTeXRenderer content={opt.content} />}
                                  {opt.image_url && (
                                    <img
                                      src={opt.image_url}
                                      alt={`Đáp án ${opt.label}`}
                                      className="max-h-28 max-w-full object-contain rounded border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                                    />
                                  )}
                                </div>
                              </div>
                              {q.type === 'true_false_group' ? (
                                <span className="shrink-0 font-semibold">{opt.is_correct ? 'Đúng' : 'Sai'}</span>
                              ) : opt.is_correct && (
                                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold shrink-0">
                                  ✓ Đáp án đúng
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Lời giải chi tiết / Barem chấm */}
                      {q.solution && (
                        <div className="p-3 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-lg text-xs space-y-1">
                          <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1">
                            <HelpCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                            {isEssay ? 'Hướng dẫn giải & Barem biểu điểm:' : 'Lời giải chi tiết:'}
                          </span>
                          <div className="text-amber-800 dark:text-amber-200 leading-relaxed whitespace-pre-line">
                            <KaTeXRenderer content={q.solution} />
                          </div>
                        </div>
                      )}

                      {/* Ảnh đáp án / Barem chấm đính kèm nếu có */}
                      {q.solution_image_url && (
                        <div className="p-3 bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-lg text-xs space-y-2">
                          <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            Ảnh đáp án & Barem chấm mẫu:
                          </span>
                          <div className="relative group max-w-sm rounded-lg overflow-hidden border border-emerald-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1">
                            <img
                              src={q.solution_image_url}
                              alt="Ảnh đáp án"
                              className="w-full max-h-56 object-contain rounded-md"
                            />
                            <div className="pt-1.5 px-1 flex items-center justify-between">
                              <span className="text-[10px] text-slate-500 dark:text-neutral-400 font-medium">Barem ảnh Cloudinary</span>
                              <a
                                href={q.solution_image_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 font-semibold"
                              >
                                <ExternalLink className="h-3 w-3" /> Xem ảnh gốc
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    </Fragment>
                  )
                })
              ) : examDetail.pdf_url ? (
                <div className="p-4 bg-slate-50 dark:bg-neutral-950/60 border border-dashed border-slate-200 dark:border-neutral-800 rounded-xl text-center text-xs text-slate-500 dark:text-neutral-400 flex items-center justify-center gap-2">
                  <FileText className="h-4 w-4 text-rose-500" />
                  Đề thi này được biên soạn dưới dạng tệp PDF nguyên bản. Bạn có thể theo dõi và xem chi tiết toàn bộ nội dung ở khung tài liệu phía trên.
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 dark:text-neutral-500">
                  Đề thi hiện chưa có câu hỏi nào.
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="border-t border-slate-100 dark:border-neutral-800 pt-3 flex items-center justify-between">
          <div>
            {examDetail?.status === 'private' && (!examDetail.shared_emails || examDetail.shared_emails.length === 0) && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs text-amber-700 dark:text-amber-400 hover:text-amber-800 border-amber-300 dark:border-amber-500/40 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 font-semibold"
                onClick={() => {
                  onOpenChange(false)
                  onOpenEdit(examDetail)
                }}
                title="Chỉnh sửa đề thi này"
              >
                <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa đề thi
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800">
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
