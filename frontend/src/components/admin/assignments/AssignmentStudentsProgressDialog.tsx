import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { School, Users, CheckCircle2, Clock, CheckSquare } from 'lucide-react'

interface AssignmentStudentsProgressDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: any
  onOpenGradingDetail: (submissionId: number) => void
}

export function AssignmentStudentsProgressDialog({
  open,
  onOpenChange,
  assignment,
  onOpenGradingDetail,
}: AssignmentStudentsProgressDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
        <div className="p-6 pb-4 border-b border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/50">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
              {assignment?.is_class ? (
                <>
                  <School className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Danh sách Học sinh nộp bài - {assignment?.class_name || assignment?.title}
                </>
              ) : (
                <>
                  <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  Danh sách Học sinh được giao riêng - {assignment?.title}
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              {assignment?.is_class ? 'Lớp học' : 'Hình thức'}:{' '}
              <strong className="text-slate-800 dark:text-neutral-200">{assignment?.class_name || 'Giao riêng cho từng học sinh'}</strong> • Tiến độ
              nộp bài: {assignment?.submitted_count}/{assignment?.total_assigned}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pt-2">
          {!assignment?.target_students || assignment.target_students.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 dark:text-neutral-500">
              Không tìm thấy danh sách học sinh nào được giao bài tập này.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 dark:bg-neutral-950/80 hover:bg-slate-50 dark:hover:bg-neutral-950/80 border-b border-slate-200 dark:border-neutral-800">
                  <TableHead className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Học sinh</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Trạng thái nộp</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Thời gian nộp</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Điểm số</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-700 dark:text-neutral-300 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignment.target_students.map((student: any) => {
                  const hasSub = student.has_submitted && student.submission_id
                  const isGraded = student.status === 'graded'

                  return (
                    <TableRow key={student.id} className="hover:bg-slate-50/80 dark:hover:bg-neutral-800/40 border-b border-slate-100 dark:border-neutral-800/60">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={student.avatar} />
                            <AvatarFallback className="bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                              {student.name?.slice(0, 2).toUpperCase() || 'HS'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-xs text-slate-900 dark:text-neutral-100">{student.name}</div>
                            <div className="text-[11px] text-slate-400 dark:text-neutral-500">{student.email}</div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        {!hasSub ? (
                          <Badge variant="outline" className="text-[11px] text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700">
                            Chưa nộp bài
                          </Badge>
                        ) : isGraded ? (
                          <Badge className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-[11px] gap-1 font-bold">
                            <CheckCircle2 className="h-3 w-3" /> Đã chấm điểm
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 text-[11px] gap-1 font-semibold animate-pulse">
                            <Clock className="h-3 w-3" /> Chờ chấm
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-xs text-slate-500 dark:text-neutral-400">
                        {student.submitted_at || '—'}
                        {student.is_late && (
                          <span className="ml-1 text-[10px] text-rose-500 font-medium">(Nộp trễ)</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {isGraded && student.score !== null ? (
                          <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">{student.score} / 10đ</span>
                        ) : hasSub && student.score !== null ? (
                          <span
                            className="font-semibold text-xs text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg border border-indigo-100 dark:border-indigo-800/40"
                            title="Điểm trắc nghiệm tự động (chờ bạn duyệt chấm)"
                          >
                            Máy chấm: {student.score}đ
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-neutral-500 text-xs">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        {hasSub ? (
                          <Button
                            size="sm"
                            onClick={() => onOpenGradingDetail(student.submission_id)}
                            className="text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white gap-1"
                          >
                            <CheckSquare className="h-3 w-3" />
                            {isGraded ? 'Xem lại / Sửa điểm' : 'Chấm bài'}
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" disabled className="text-xs h-8 text-slate-300 dark:text-neutral-600">
                            Chưa có bài
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
