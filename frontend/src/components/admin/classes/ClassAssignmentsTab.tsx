import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BookOpen, Plus, Clock, Pencil, Trash2, CheckSquare, Search, Users, UserCheck } from 'lucide-react'

interface ClassAssignmentsTabProps {
  loadingAssignments: boolean
  classAssignments: any[]
  onOpenCreateAssignment: () => void
  onOpenEditAssignment: (assignment: any) => void
  onDeleteAssignment: (assignment: any) => void
  onOpenSubmissionDetail: (submissionId: number) => void
  emptyMessage?: string
  filterTypeLabel?: string
}

export function ClassAssignmentsTab({
  loadingAssignments,
  classAssignments,
  onOpenCreateAssignment,
  onOpenEditAssignment,
  onDeleteAssignment,
  onOpenSubmissionDetail,
  emptyMessage,
  filterTypeLabel,
}: ClassAssignmentsTabProps) {
  const [searchTerm, setSearchTerm] = useState('')

  if (loadingAssignments) {
    return (
      <div className="text-center py-12 text-xs text-slate-400 dark:text-neutral-500">
        <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-indigo-600 dark:border-orange-500 border-t-transparent mb-2" />
        <p>Đang tải danh sách bài tập đã giao...</p>
      </div>
    )
  }

  const filteredList = classAssignments.filter((a) => {
    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase()
    return (
      a.title?.toLowerCase().includes(term) ||
      a.description?.toLowerCase().includes(term) ||
      a.assigned_student_names?.some((name: string) => name.toLowerCase().includes(term))
    )
  })

  if (classAssignments.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400 dark:text-neutral-500 space-y-3">
        <BookOpen className="h-10 w-10 mx-auto text-slate-300 dark:text-neutral-600" />
        <p className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
          {emptyMessage || 'Chưa có bài tập nào trong mục này.'}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-neutral-500 max-w-sm mx-auto">
          Nhấn nút <strong>"Giao bài tập"</strong> để tạo bài tập mới giao cho lớp hoặc học sinh.
        </p>
        <Button
          size="sm"
          onClick={onOpenCreateAssignment}
          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs gap-1.5 h-8 mt-2 rounded-xl"
        >
          <Plus className="h-3.5 w-3.5" /> Giao bài tập ngay
        </Button>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      {/* Tìm kiếm nhanh khi có từ 2 bài tập trở lên */}
      {classAssignments.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm bài tập..."
              className="pl-8 text-xs h-8 rounded-xl bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
            />
          </div>
          <span className="text-[11px] text-slate-400 dark:text-neutral-500">
            Hiển thị {filteredList.length} / {classAssignments.length} bài tập
          </span>
        </div>
      )}

      {filteredList.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-400 dark:text-neutral-500">
          Không tìm thấy bài tập nào khớp với từ khóa "{searchTerm}".
        </div>
      ) : (
        filteredList.map((assignment: any) => (
          <div
            key={assignment.id}
            className="border border-slate-200 dark:border-neutral-800 rounded-2xl p-4 bg-white dark:bg-neutral-900 shadow-xs space-y-3 transition-colors"
          >
            {/* Header Bài tập & Action buttons: Sửa / Xóa */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-neutral-100">{assignment.title}</span>

                  {assignment.is_whole_class ? (
                    <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold">
                      <Users className="h-3 w-3 mr-1 inline" /> Toàn bộ lớp
                    </Badge>
                  ) : (
                    <Badge className="bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 text-[10px] font-bold">
                      <UserCheck className="h-3 w-3 mr-1 inline" /> Giao riêng ({assignment.assigned_student_names?.length || 0} học sinh)
                    </Badge>
                  )}

                  {assignment.exam ? (
                    <Badge variant="outline" className="text-[10px] text-indigo-600 dark:text-orange-400 border-indigo-200 dark:border-orange-500/30">
                      Đề thi: {assignment.exam.title} ({assignment.exam.duration_minutes || 45}p)
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-slate-600 dark:text-neutral-400 border-slate-200 dark:border-neutral-700">
                      Tự luận / Nộp bài làm
                    </Badge>
                  )}
                </div>

                {!assignment.is_whole_class && (
                  <p className="text-[11px] text-purple-700 dark:text-purple-300 font-medium">
                    <span className="font-semibold">Học sinh được giao: </span>
                    {assignment.assigned_student_names?.join(', ') || 'Chưa chọn học sinh'}
                  </p>
                )}

                <p className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2">
                  {assignment.description || 'Không có mô tả chi tiết.'}
                </p>
              </div>

              <div className="flex items-center gap-2 sm:self-start">
                <div className="text-right">
                  <Badge variant="secondary" className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700 font-semibold">
                    Đã nộp: {assignment.submitted_count} / {assignment.total_assigned}
                  </Badge>
                  <div className="text-[11px] text-slate-400 dark:text-neutral-500 mt-1 flex items-center sm:justify-end gap-1">
                    <Clock className="h-3 w-3 text-rose-500" />
                    Hạn: {assignment.due_at || 'Không có'}
                  </div>
                </div>

                <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-neutral-800">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-indigo-600 dark:hover:text-orange-400 hover:bg-indigo-50 dark:hover:bg-neutral-800 rounded-lg"
                    onClick={() => onOpenEditAssignment(assignment)}
                    title="Chỉnh sửa bài tập"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 dark:hover:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-500/10 rounded-lg"
                    onClick={() => onDeleteAssignment(assignment)}
                    title="Xóa bài tập này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Bảng danh sách học sinh và trạng thái nộp bài */}
            <div className="rounded-xl border border-slate-200/80 dark:border-neutral-800 overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-neutral-950/80 text-[11px]">
                  <TableRow className="border-b border-slate-200/80 dark:border-neutral-800">
                    <TableHead className="py-2 text-slate-600 dark:text-neutral-300">Học sinh</TableHead>
                    <TableHead className="py-2 text-slate-600 dark:text-neutral-300">Trạng thái làm bài</TableHead>
                    <TableHead className="py-2 text-slate-600 dark:text-neutral-300">Điểm số</TableHead>
                    <TableHead className="py-2 text-slate-600 dark:text-neutral-300">Thời gian nộp</TableHead>
                    <TableHead className="py-2 text-slate-600 dark:text-neutral-300 text-right">Xem bài làm</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {assignment.students_progress && assignment.students_progress.length > 0 ? (
                    assignment.students_progress.map((sp: any) => (
                      <TableRow key={sp.student_id} className="hover:bg-slate-50/60 dark:hover:bg-neutral-800/40 border-b border-slate-100 dark:border-neutral-800/60">
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6 border border-slate-200 dark:border-neutral-700">
                              <AvatarImage src={sp.student_avatar} />
                              <AvatarFallback className="text-[10px] bg-indigo-50 dark:bg-neutral-800 text-indigo-700 dark:text-neutral-300">
                                {sp.student_name?.charAt(0) || 'H'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <span className="font-semibold text-slate-900 dark:text-neutral-100">{sp.student_name}</span>
                              <span className="text-[10px] text-slate-400 dark:text-neutral-500 block font-mono">
                                {sp.student_email}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-2.5">
                          {sp.status === 'graded' ? (
                            <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px]">
                              ● Đã chấm điểm
                            </Badge>
                          ) : sp.status === 'submitted' ? (
                            <Badge className="bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 text-[10px]">
                              ● Đã nộp bài
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700 text-[10px]">
                              ○ Chưa nộp
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="py-2.5 font-bold">
                          {sp.status === 'graded' && sp.score !== null ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">{sp.score} / 10đ</span>
                          ) : sp.status === 'submitted' && sp.score !== null ? (
                            <span
                              className="text-indigo-600 dark:text-orange-400 text-[11px] bg-indigo-50 dark:bg-orange-500/10 px-2 py-0.5 rounded border border-indigo-100 dark:border-orange-500/30 font-medium"
                              title="Điểm trắc nghiệm tự động (chờ bạn xác nhận chấm)"
                            >
                              Máy chấm: {sp.score}đ
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-neutral-600 font-normal">-</span>
                          )}
                        </TableCell>

                        <TableCell className="py-2.5 text-slate-500 dark:text-neutral-400 text-[11px]">
                          {sp.submitted_at || '-'}
                          {sp.is_late && (
                            <span className="text-rose-500 dark:text-rose-400 font-semibold ml-1">(Trễ hạn)</span>
                          )}
                        </TableCell>

                        <TableCell className="py-2.5 text-right">
                          {sp.submission_id ? (
                            sp.status === 'graded' ? (
                              <Button
                                size="sm"
                                onClick={() => onOpenSubmissionDetail(sp.submission_id)}
                                className="bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold text-xs h-7 px-2.5 gap-1 border border-emerald-200 dark:border-emerald-500/30 rounded-lg"
                              >
                                <CheckSquare className="h-3.5 w-3.5" /> Xem lại / Sửa điểm
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => onOpenSubmissionDetail(sp.submission_id)}
                                className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white font-bold text-xs h-7 px-2.5 gap-1 rounded-lg shadow-xs"
                              >
                                <CheckSquare className="h-3.5 w-3.5" /> Chấm bài ngay
                              </Button>
                            )
                          ) : (
                            <span className="text-slate-300 dark:text-neutral-600 text-[11px] italic">Chưa có bài</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-slate-400 dark:text-neutral-500 text-xs">
                        Không có học sinh nào được giao bài tập này.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
