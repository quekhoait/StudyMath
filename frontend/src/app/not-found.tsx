import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-50">
      <div className="h-16 w-16 rounded-2xl bg-indigo-100 dark:bg-neutral-800 text-indigo-600 dark:text-orange-500 flex items-center justify-center font-black text-2xl mb-4">
        404
      </div>
      <h1 className="text-2xl font-bold tracking-tight mb-2">Trang không tồn tại</h1>
      <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-sm mb-6">
        Đường dẫn bạn yêu cầu không tìm thấy hoặc đã được di chuyển.
      </p>
      <Link href="/dashboard">
        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5">
          <Home className="h-4 w-4" /> Về trang chủ
        </Button>
      </Link>
    </div>
  )
}
