import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { GraduationCap, BookOpen, Sparkles } from 'lucide-react'

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-md shadow-blue-500/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Math<span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Master</span>
              </span>
              <span className="text-[10px] text-muted-foreground uppercase font-medium tracking-wider">THCS Luyện Thi AI</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="transition hover:text-blue-600">
              Trang chủ
            </Link>
            <Link href="#grades" className="transition hover:text-blue-600">
              Khối lớp
            </Link>
            <Link href="#features" className="transition hover:text-blue-600">
              Tính năng AI
            </Link>
            <Link href="#exams" className="transition hover:text-blue-600">
              Đề thi mẫu
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="text-slate-700 hover:text-blue-600">
                Đăng nhập
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20">
                Bắt đầu học ngay
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t bg-white py-12 text-slate-600">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-bold text-slate-900 text-lg">MathMaster</span>
            </div>
            <p className="text-sm text-slate-500">
              Hệ thống học tập và luyện thi môn Toán cấp THCS chuẩn chương trình mới GDPT 2018, tích hợp trợ lý AI thông minh.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-3 text-sm">Khối lớp</h4>
            <ul className="space-y-2 text-sm text-slate-500">
              <li><Link href="/exams?grade=6" className="hover:text-blue-600">Toán lớp 6</Link></li>
              <li><Link href="/exams?grade=7" className="hover:text-blue-600">Toán lớp 7</Link></li>
              <li><Link href="/exams?grade=8" className="hover:text-blue-600">Toán lớp 8</Link></li>
              <li><Link href="/exams?grade=9" className="hover:text-blue-600">Toán lớp 9 (Luyện thi vào 10)</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-3 text-sm">Tính năng</h4>
            <ul className="space-y-2 text-sm text-slate-500">
              <li><Link href="/ai-tutor" className="hover:text-blue-600">Trợ lý giải Toán AI</Link></li>
              <li><Link href="/exams" className="hover:text-blue-600">Ngân hàng đề thi THCS</Link></li>
              <li><Link href="/statistics" className="hover:text-blue-600">Phân tích năng lực cá nhân</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-3 text-sm">Liên hệ</h4>
            <p className="text-sm text-slate-500">Email: support@mathmaster.vn</p>
            <p className="text-sm text-slate-500 mt-1">Hà Nội, Việt Nam</p>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-8 pt-6 border-t text-center text-xs text-slate-400">
          © {new Date().getFullYear()} MathMaster Platform. Bản quyền thuộc về MathMaster team.
        </div>
      </footer>
    </div>
  )
}

