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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { School } from 'lucide-react'

interface CreateClassDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  className: string
  setClassName: (val: string) => void
  classGrade: string
  setClassGrade: (val: string) => void
  classDesc: string
  setClassDesc: (val: string) => void
  isSubmitting: boolean
  onSubmit: (e: React.FormEvent) => void
}

export function CreateClassDialog({
  open,
  onOpenChange,
  className,
  setClassName,
  classGrade,
  setClassGrade,
  classDesc,
  setClassDesc,
  isSubmitting,
  onSubmit,
}: CreateClassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <School className="h-5 w-5 text-indigo-600" /> Tạo lớp học mới
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Nhập tên lớp và chọn khối học để quản lý học sinh và bài tập
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Tên lớp học *</label>
            <Input
              placeholder="Ví dụ: Lớp 9A1 - Ôn thi Chuyên Toán"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="text-xs h-9"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Khối lớp *</label>
            <Select value={classGrade} onValueChange={setClassGrade}>
              <SelectTrigger className="text-xs h-9">
                <SelectValue placeholder="Chọn khối" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6">Toán Lớp 6</SelectItem>
                <SelectItem value="7">Toán Lớp 7</SelectItem>
                <SelectItem value="8">Toán Lớp 8</SelectItem>
                <SelectItem value="9">Toán Lớp 9</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Ghi chú / Mô tả</label>
            <Input
              placeholder="Ví dụ: Nhóm học sinh bồi dưỡng học kỳ 2"
              value={classDesc}
              onChange={(e) => setClassDesc(e.target.value)}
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
              {isSubmitting ? 'Đang tạo...' : 'Tạo lớp học'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
