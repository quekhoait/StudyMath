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
import { Trash2 } from 'lucide-react'

interface ClassStudentsTabProps {
  students: any[]
  onRemoveStudent: (student: any) => void
}

export function ClassStudentsTab({
  students,
  onRemoveStudent,
}: ClassStudentsTabProps) {
  return (
    <Table>
      <TableHeader className="bg-slate-50 dark:bg-neutral-950/80">
        <TableRow className="border-b border-slate-200/80 dark:border-neutral-800">
          <TableHead className="text-xs font-semibold text-slate-600 dark:text-neutral-300">Học sinh</TableHead>
          <TableHead className="text-xs font-semibold text-slate-600 dark:text-neutral-300">Email</TableHead>
          <TableHead className="text-xs font-semibold text-slate-600 dark:text-neutral-300">Trạng thái</TableHead>
          <TableHead className="text-xs font-semibold text-slate-600 dark:text-neutral-300 text-right">Hành động</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students && students.length > 0 ? (
          students.map((student: any) => (
            <TableRow key={student.id} className="hover:bg-slate-50/60 dark:hover:bg-neutral-800/40 border-b border-slate-100 dark:border-neutral-800/60">
              <TableCell>
                <div className="flex items-center gap-2.5">
                  <Avatar className="h-8 w-8 border border-slate-200 dark:border-neutral-700">
                    <AvatarImage src={student.avatar} />
                    <AvatarFallback className="bg-indigo-50 dark:bg-neutral-800 text-indigo-700 dark:text-neutral-300 font-bold text-xs">
                      {student.name?.charAt(0)?.toUpperCase() || 'H'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-semibold text-xs text-slate-900 dark:text-neutral-100">{student.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-xs text-slate-600 dark:text-neutral-300 font-mono">
                {student.email}
              </TableCell>
              <TableCell>
                {student.is_active ? (
                  <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px]">
                    ● Đang học
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700 text-[10px]">
                    Tạm khóa
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onRemoveStudent(student)}
                  className="h-8 px-2 text-xs text-red-500 hover:text-red-700 dark:text-rose-400 dark:hover:text-rose-300 hover:bg-red-50 dark:hover:bg-rose-500/10 rounded-lg"
                  title="Xóa khỏi lớp này"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Bỏ khỏi lớp
                </Button>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-12 text-xs text-slate-400 dark:text-neutral-500">
              Lớp học chưa có học sinh nào. Hãy nhấn nút <strong>"Thêm học sinh bằng Email"</strong> ở trên để thêm học sinh vào lớp.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
