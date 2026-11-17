'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { GraduationCap, UserCheck, Check, Loader2 } from 'lucide-react'

interface RoleSelectionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userName?: string
  userEmail?: string
  userAvatar?: string
  onConfirmRole: (role: 'student' | 'teacher') => Promise<void>
  isLoading?: boolean
}

export function RoleSelectionModal({
  open,
  onOpenChange,
  userName,
  userEmail,
  userAvatar,
  onConfirmRole,
  isLoading = false,
}: RoleSelectionModalProps) {
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher'>('student')

  const handleConfirm = async () => {
    await onConfirmRole(selectedRole)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 rounded-2xl bg-neutral-900 border-neutral-800 text-neutral-50 shadow-2xl">
        <DialogHeader className="text-center space-y-2">
          {userAvatar ? (
            <div className="mx-auto w-14 h-14 rounded-full overflow-hidden border-2 border-orange-500 shadow-md shadow-orange-500/20">
              <img src={userAvatar} alt="Google Avatar" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="mx-auto w-12 h-12 rounded-2xl bg-orange-500 text-neutral-50 flex items-center justify-center shadow-md shadow-orange-500/20">
              <GraduationCap className="w-7 h-7" />
            </div>
          )}
          <DialogTitle className="text-xl font-bold text-neutral-50">
            {userName ? `Chào mừng ${userName}! 🎉` : 'Chọn vai trò của bạn'}
          </DialogTitle>
          <DialogDescription className="text-xs text-neutral-400">
            Tài khoản Google <span className="font-semibold text-neutral-200">{userEmail}</span> lần đầu đăng nhập. Vui lòng chọn vai trò để hệ thống thiết lập trang phù hợp cho bạn:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-3">
          {/* Lựa chọn Học sinh */}
          <div
            onClick={() => setSelectedRole('student')}
            className={`cursor-pointer p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
              selectedRole === 'student'
                ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/30'
                : 'border-neutral-800 bg-neutral-850 hover:border-neutral-700 hover:bg-neutral-800/80'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl ${
                selectedRole === 'student' ? 'bg-orange-500 text-neutral-50 shadow-sm shadow-orange-500/25' : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-neutral-50">Tôi là Học sinh</h4>
                {selectedRole === 'student' && <Check className="w-4 h-4 text-orange-500 stroke-[3]" />}
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Luyện tập giải toán THCS, thi thử trực tuyến, xem lời giải KaTeX chi tiết và hỏi đáp gia sư MathBot AI.
              </p>
            </div>
          </div>

          {/* Lựa chọn Giáo viên */}
          <div
            onClick={() => setSelectedRole('teacher')}
            className={`cursor-pointer p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
              selectedRole === 'teacher'
                ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/30'
                : 'border-neutral-800 bg-neutral-850 hover:border-neutral-700 hover:bg-neutral-800/80'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl ${
                selectedRole === 'teacher' ? 'bg-orange-500 text-neutral-50 shadow-sm shadow-orange-500/25' : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              <UserCheck className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-neutral-50">Tôi là Giáo viên</h4>
                {selectedRole === 'teacher' && <Check className="w-4 h-4 text-orange-500 stroke-[3]" />}
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Tạo ngân hàng câu hỏi, soạn đề thi, quét tài liệu PDF bằng AI, quản lý học sinh và giao bài tập về nhà.
              </p>
            </div>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleConfirm}
          disabled={isLoading}
          className="w-full py-2.5 font-bold text-neutral-50 bg-orange-500 hover:bg-orange-400 shadow-md shadow-orange-500/20 transition-all"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Đang thiết lập tài khoản...
            </>
          ) : (
            `Xác nhận là ${selectedRole === 'teacher' ? 'Giáo viên' : 'Học sinh'} & Bắt đầu`
          )}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
