import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Lock,
  Globe,
  Share2,
  Layers,
  Clock,
  Award,
  Eye,
  Edit3,
  CheckCircle,
  X,
  Trash2,
} from 'lucide-react'

import { HIGHLIGHT_CARD_CLASS } from '@/hooks/useHighlightParam'

interface ExamCardProps {
  exam: any
  isAdmin: boolean
  isHighlighted?: boolean
  onOpenDetail: (id: number) => void
  onOpenEdit: (exam: any) => void
  onOpenShare: (exam: any) => void
  onApprove: (exam: any) => void
  onReject: (exam: any) => void
  onDelete: (exam: any) => void
  onChangeVisibility: (exam: any, newVisibility: 'public' | 'private') => void
}

export function ExamCard({
  exam,
  isAdmin,
  isHighlighted = false,
  onOpenDetail,
  onOpenEdit,
  onOpenShare,
  onApprove,
  onReject,
  onDelete,
  onChangeVisibility,
}: ExamCardProps) {
  return (
    <Card
      id={`highlight-item-${exam.id}`}
      className={`border shadow-xs rounded-2xl flex flex-col justify-between hover:shadow-md transition-all ${
        isHighlighted
          ? HIGHLIGHT_CARD_CLASS
          : exam.status === 'pending_review'
          ? 'border-amber-300 bg-amber-50/15'
          : 'border-slate-200'
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="text-xs font-semibold bg-indigo-50 text-indigo-700">
              Toán {exam.grade}
            </Badge>
            {exam.pdf_url && (
              <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200 flex items-center gap-1">
                <FileText className="h-2.5 w-2.5 text-red-500" /> PDF
              </Badge>
            )}
          </div>

          {exam.status === 'pending_review' ? (
            <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[11px] font-semibold flex items-center gap-1">
              ⏳ Chờ duyệt
            </Badge>
          ) : exam.status === 'rejected' ? (
            <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[11px] font-semibold flex items-center gap-1">
              ❌ Bị từ chối
            </Badge>
          ) : exam.status === 'private' ? (
            <Badge className="bg-purple-100 text-purple-800 border-purple-300 text-[11px] font-semibold flex items-center gap-1">
              <Lock className="h-3 w-3" /> Riêng tư (Private)
            </Badge>
          ) : exam.is_public ? (
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold flex items-center gap-1">
              <Globe className="h-3 w-3" /> Công khai
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[11px] text-slate-400">
              Bản nháp
            </Badge>
          )}
        </div>

        <CardTitle className="text-sm font-bold text-slate-900 leading-snug">
          {exam.title}
        </CardTitle>
        <CardDescription className="text-[11px] text-slate-500 line-clamp-1 mt-1">
          {exam.author_name ? `Người tạo: ${exam.author_name}` : `Đề thi Toán THCS lớp ${exam.grade}`}
        </CardDescription>

        {/* Phần chia sẻ cho đề Private */}
        {exam.status === 'private' && (
          <div className="mt-2 text-[11px] text-purple-700 bg-purple-50 p-2 rounded-lg flex items-center justify-between">
            <span>
              Đã chia sẻ: <strong>{exam.shared_emails?.length ?? 0} email</strong>
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-1.5 text-[10px] text-purple-700 hover:bg-purple-100"
              onClick={() => onOpenShare(exam)}
            >
              <Share2 className="h-3 w-3 mr-0.5" /> Quản lý email
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-0 space-y-4">
        <div className="grid grid-cols-3 text-center py-2.5 px-2 bg-slate-50 dark:bg-neutral-800/60 rounded-xl border border-slate-100 dark:border-neutral-700/60 text-xs text-slate-600 dark:text-neutral-400">
          <div>
            <div className="text-[10px] text-slate-400 dark:text-neutral-500 font-medium">Số câu</div>
            <div className="font-bold text-indigo-600 dark:text-orange-400 mt-0.5 flex items-center justify-center gap-1">
              <Layers className="h-3 w-3" /> {exam.questions_count ?? 0} câu
            </div>
          </div>
          <div className="border-x border-slate-200 dark:border-neutral-700/60">
            <div className="text-[10px] text-slate-400 dark:text-neutral-500 font-medium">Thời gian</div>
            <div className="font-bold text-slate-700 dark:text-neutral-200 mt-0.5 flex items-center justify-center gap-1">
              <Clock className="h-3 w-3" /> {exam.duration_minutes}p
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 dark:text-neutral-500 font-medium">Thang điểm</div>
            <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
              <Award className="h-3 w-3" /> {exam.total_score}đ
            </div>
          </div>
        </div>

        {/* Các nút hành động */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2">
            {/* Nút Xem chi tiết đề */}
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs h-8 text-indigo-600 hover:text-indigo-700 border-indigo-200 hover:bg-indigo-50 gap-1 font-semibold"
              onClick={() => onOpenDetail(exam.id)}
            >
              <Eye className="h-3.5 w-3.5" /> Xem chi tiết đề
            </Button>

            {/* Nút Chỉnh sửa: Chỉ khi đề ở trạng thái Riêng tư và chưa chia sẻ tới bất kỳ email nào */}
            {exam.status === 'private' && (!exam.shared_emails || exam.shared_emails.length === 0) && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-8 text-amber-700 hover:text-amber-800 border-amber-300 hover:bg-amber-50 gap-1 font-semibold"
                onClick={() => onOpenEdit(exam)}
                title="Chỉnh sửa đề thi (Riêng tư & chưa chia sẻ email)"
              >
                <Edit3 className="h-3.5 w-3.5" /> Sửa
              </Button>
            )}

            {/* Nút Admin duyệt hoặc từ chối nếu đang chờ duyệt */}
            {isAdmin && exam.status === 'pending_review' ? (
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  className="text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                  onClick={() => onApprove(exam)}
                >
                  <CheckCircle className="h-3.5 w-3.5" /> Duyệt
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-8 text-rose-600 hover:bg-rose-50 border-rose-200 gap-1"
                  onClick={() => onReject(exam)}
                >
                  <X className="h-3.5 w-3.5" /> Từ chối
                </Button>
              </div>
            ) : null}

            {/* Nút xóa */}
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-red-600 hover:bg-red-50 h-8 px-2"
              onClick={() => onDelete(exam)}
              title="Xóa đề thi"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          {/* Chuyển đổi trạng thái Public <-> Private */}
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 text-slate-500">
            <span>Chế độ:</span>
            {exam.status === 'private' ? (
              <button
                onClick={() => onChangeVisibility(exam, 'public')}
                className="text-indigo-600 hover:underline font-semibold flex items-center gap-1"
              >
                <Globe className="h-3 w-3" /> Chuyển sang Công khai (Public)
              </button>
            ) : (
              <button
                onClick={() => onChangeVisibility(exam, 'private')}
                className="text-purple-600 hover:underline font-semibold flex items-center gap-1"
              >
                <Lock className="h-3 w-3" /> Chuyển sang Riêng tư (Private)
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
