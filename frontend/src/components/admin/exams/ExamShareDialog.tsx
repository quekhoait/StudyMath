import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Share2, Check } from 'lucide-react'

interface ExamShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exam: any
  newShareEmails: string
  setNewShareEmails: (emails: string) => void
  isSubmitting: boolean
  onShare: () => void
  onRemoveSharedEmail: (email: string) => void
}

export function ExamShareDialog({
  open,
  onOpenChange,
  exam,
  newShareEmails,
  setNewShareEmails,
  isSubmitting,
  onShare,
  onRemoveSharedEmail,
}: ExamShareDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Share2 className="h-5 w-5 text-purple-600" /> Chia sẻ đề thi cho học sinh
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Đề thi: <strong>{exam?.title}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Danh sách email đã được chia sẻ hiện tại */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Email được chia sẻ riêng ({exam?.shared_emails?.length || 0})
            </label>

            <div className="max-h-36 overflow-y-auto border rounded-lg p-2 bg-slate-50 space-y-1 divide-y divide-slate-100">
              {exam?.shared_emails && exam.shared_emails.length > 0 ? (
                exam.shared_emails.map((email: string) => (
                  <div key={email} className="flex items-center justify-between pt-1 text-xs">
                    <span className="font-mono text-purple-900">{email}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveSharedEmail(email)}
                      className="text-red-500 hover:text-red-700 text-[11px] hover:underline"
                    >
                      Gỡ chia sẻ riêng
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-2 text-xs text-slate-400">
                  Chưa chia sẻ riêng cho học sinh nào.
                </div>
              )}
            </div>
          </div>

          {exam?.is_public && (
            <p className="text-xs text-slate-500">
              Đề đang công khai. Sau khi gỡ chia sẻ riêng, học sinh vẫn có thể mở đề trong ngân hàng đề.
            </p>
          )}

          {/* Ô nhập thêm email */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Thêm email học sinh:</label>
            <Input
              placeholder="an.nguyen@gmail.com, student2@mathmaster.vn..."
              value={newShareEmails}
              onChange={(e) => setNewShareEmails(e.target.value)}
              className="text-xs h-9 font-mono"
            />
            <p className="text-[10px] text-slate-400">Có thể nhập nhiều email, phân tách bằng dấu phẩy (,)</p>
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs">
            Đóng
          </Button>
          <Button
            size="sm"
            disabled={isSubmitting}
            onClick={onShare}
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5"
          >
            <Check className="h-3.5 w-3.5" />
            {isSubmitting ? 'Đang lưu...' : 'Thêm quyền cho học sinh'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
