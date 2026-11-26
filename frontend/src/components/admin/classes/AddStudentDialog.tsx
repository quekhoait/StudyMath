import React from 'react'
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
import { UserPlus } from 'lucide-react'

interface AddStudentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedClassName?: string
  studentEmail: string
  setStudentEmail: (val: string) => void
  studentName: string
  setStudentName: (val: string) => void
  isSubmitting: boolean
  onSubmit: (e: React.FormEvent) => void
}

export function AddStudentDialog({
  open,
  onOpenChange,
  selectedClassName,
  studentEmail,
  setStudentEmail,
  studentName,
  setStudentName,
  isSubmitting,
  onSubmit,
}: AddStudentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-indigo-600" /> Thêm học sinh vào lớp {selectedClassName}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Nhập email học sinh. Nếu học sinh chưa có tài khoản, hệ thống sẽ tự động tạo tài khoản với mật khẩu mặc định (123456).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Email học sinh *</label>
            <Input
              type="email"
              placeholder="hocsinh@example.com"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              className="text-xs h-9 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Họ và tên học sinh (tùy chọn)</label>
            <Input
              placeholder="Ví dụ: Nguyễn Văn An"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="text-xs h-9"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
            >
              {isSubmitting ? 'Đang thêm...' : 'Thêm học sinh'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
