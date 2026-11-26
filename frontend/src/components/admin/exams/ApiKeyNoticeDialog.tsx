import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Sparkles, AlertCircle, Key } from 'lucide-react'

interface ApiKeyNoticeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ApiKeyNoticeDialog({ open, onOpenChange }: ApiKeyNoticeDialogProps) {
  const router = useRouter()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-purple-950 dark:text-purple-200">
            <Sparkles className="h-5 w-5 text-purple-600" />
            Yêu cầu cấu hình Gemini API Key
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Để sử dụng tính năng quét đề tự động bằng AI, bạn cần cấu hình khóa Gemini API của riêng mình (hoàn toàn miễn phí).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-300 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Tài khoản chưa được thiết lập API Key
            </p>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-400/90">
              Hãy đến trang <strong>Hồ sơ cá nhân (Profile)</strong> để gắn Gemini API Key của bạn. Sau khi lưu, bạn có thể quét đề thi PDF không giới hạn.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs">
            Đóng
          </Button>
          <Button
            size="sm"
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5"
            onClick={() => {
              onOpenChange(false)
              router.push('/admin/profile')
            }}
          >
            <Key className="h-4 w-4" /> Đến trang Hồ sơ & Cài đặt Key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
