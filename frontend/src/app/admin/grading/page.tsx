'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminGradingPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/admin/assignments')
  }, [router])

  return (
    <div className="flex items-center justify-center min-h-[50vh] text-xs text-slate-500">
      Đang chuyển tiếp tới trang Chấm bài & Nhận xét...
    </div>
  )
}
