import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  CheckSquare,
  Users,
  Clock,
  Trash2,
  FileCheck,
  School,
  User,
  FileText,
} from 'lucide-react'

import { HIGHLIGHT_CARD_CLASS } from '@/hooks/useHighlightParam'

interface AssignmentCardProps {
  item: any
  isHighlighted?: boolean
  onGradingClick: (item: any) => void
  onDelete: (item: any) => void
  onOpenGradingDetail: (submissionId: number) => void
}

export function AssignmentCard({
  item,
  isHighlighted = false,
  onGradingClick,
  onDelete,
  onOpenGradingDetail,
}: AssignmentCardProps) {
  const singlePrivateStudent =
    !item.is_class && item.target_students?.length === 1 ? item.target_students[0] : null

  return (
    <Card
      id={`highlight-item-${item.id}`}
      className={`border shadow-sm rounded-2xl hover:shadow-md transition-all ${
        isHighlighted
          ? HIGHLIGHT_CARD_CLASS
          : 'border-slate-200/90 dark:border-neutral-800 hover:border-indigo-200 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900'
      }`}
    >
      <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {/* Badge Đối tượng: Lớp hoặc Giao riêng */}
            {item.is_class ? (
              <Badge
                variant="secondary"
                className="text-xs font-semibold bg-indigo-50 dark:bg-orange-500/15 text-indigo-700 dark:text-orange-400 border border-indigo-200/60 dark:border-orange-500/30"
              >
                <School className="h-3.5 w-3.5 mr-1 text-indigo-600 dark:text-orange-400" />
                {item.class_name || `Lớp ID #${item.targets?.[0]?.target_id}`}
              </Badge>
            ) : singlePrivateStudent ? (
              <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 text-xs font-medium flex items-center gap-1">
                <User className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                Giao riêng cho: {singlePrivateStudent.name}
              </Badge>
            ) : (
              <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 text-xs font-medium flex items-center gap-1">
                <Users className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                Giao riêng ({item.target_students?.length || 0} học sinh)
              </Badge>
            )}

            {/* Badge Đề thi */}
            {item.exam ? (
              <Badge className="bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 text-xs flex items-center gap-1">
                <FileCheck className="h-3 w-3" /> Đề: {item.exam.title}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs text-slate-500 dark:text-neutral-400 border-slate-200 dark:border-neutral-700">
                <FileText className="h-3 w-3 mr-1 text-slate-400" /> Tự luận nộp ảnh
              </Badge>
            )}

            {/* Badge nếu có đính kèm file PDF */}
            {(item.pdf_url || item.exam?.pdf_url) && (
              <a
                href={item.pdf_url || item.exam?.pdf_url}
                target="_blank"
                rel="noreferrer"
                download={`${item.title}.pdf`}
                onClick={(e) => e.stopPropagation()}
              >
                <Badge
                  variant="outline"
                  className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <FileText className="h-3 w-3 text-red-500" /> Đề PDF
                </Badge>
              </a>
            )}

            {/* Hạn nộp */}
            <span className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-rose-500" /> Hạn: {item.due_at || 'Không giới hạn'}
            </span>
          </div>

          <h3 className="text-base font-bold text-slate-900 dark:text-neutral-50 leading-snug">{item.title}</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2">
            {item.description || 'Không có hướng dẫn / yêu cầu bổ sung.'}
          </p>

          {/* Danh sách học sinh giao riêng và nút chấm bài trực tiếp */}
          {!item.is_class && item.target_students && item.target_students.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-neutral-800">
              <span className="text-xs font-semibold text-slate-600 dark:text-neutral-400">Học sinh được giao:</span>
              {item.target_students.map((st: any) => (
                <div
                  key={st.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs bg-slate-50 dark:bg-neutral-800/80 border-slate-200 dark:border-neutral-700"
                >
                  <span className="font-medium text-slate-800 dark:text-neutral-200">{st.name}</span>
                  {st.has_submitted && st.submission_id ? (
                    st.status === 'graded' ? (
                      <Badge
                        className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-[10px] px-2 py-0.5 cursor-pointer font-bold"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenGradingDetail(st.submission_id)
                        }}
                        title="Nhấn để xem lại hoặc sửa điểm"
                      >
                        Đã chấm: {st.score}đ
                      </Badge>
                    ) : (
                      <Badge
                        className="bg-purple-600 text-white hover:bg-purple-700 text-[10px] px-2 py-0.5 cursor-pointer shadow-2xs font-semibold"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenGradingDetail(st.submission_id)
                        }}
                        title="Nhấn để chấm bài cho học sinh này"
                      >
                        {st.score !== null ? `Chấm bài (Máy chấm: ${st.score}đ)` : 'Chấm bài ngay'}
                      </Badge>
                    )
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Chưa nộp bài</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Thống kê bài nộp */}
          <div className="text-right min-w-[90px]">
            <div className="text-sm font-bold text-slate-900">
              {item.submitted_count || 0} / {item.total_assigned || 0}
            </div>
            <div className="text-[11px] text-slate-400">Đã nộp bài</div>
          </div>

          {/* Nút Chấm bài: Nếu là lớp -> mở list học sinh; nếu giao riêng -> vào xem bài và chấm luôn */}
          <Button
            size="sm"
            onClick={() => onGradingClick(item)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-9 px-4 gap-1.5 shadow-sm shadow-indigo-600/20"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            {item.is_class ? 'Chấm bài (Chọn học sinh)' : 'Chấm bài giao riêng'}
          </Button>

          {/* Nút xóa bài tập */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(item)}
            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-9 w-9 p-0"
            title="Xóa bài tập này"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
