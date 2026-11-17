import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { GraduationCap, BookOpen, Sparkles } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-neutral-950 text-slate-900 dark:text-neutral-50 transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/90 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:supports-[backdrop-filter]:bg-neutral-950/80 transition-colors">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 dark:bg-orange-500 text-white dark:text-neutral-50 shadow-md shadow-blue-500/20 dark:shadow-orange-500/20 transition-colors">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-neutral-50">
                Math<span className="text-blue-600 dark:text-orange-500">Master</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-neutral-400 uppercase font-medium tracking-wider">THCS Luyện Thi AI</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-neutral-400">
            <Link href="/" className="transition hover:text-blue-600 dark:hover:text-orange-400">
              Trang chủ
            </Link>
            <Link href="#grades" className="transition hover:text-blue-600 dark:hover:text-orange-400">
              Khối lớp
            </Link>
            <Link href="#features" className="transition hover:text-blue-600 dark:hover:text-orange-400">
              Tính năng AI
            </Link>
            <Link href="#exams" className="transition hover:text-blue-600 dark:hover:text-orange-400">
              Đề thi mẫu
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Theme Toggle Button (Light Blue vs Dark Orange) */}
            <ThemeToggle />

            <Link href="/login">
              <Button variant="ghost" className="text-slate-700 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-orange-400 hover:bg-slate-100 dark:hover:bg-neutral-900">
                Đăng nhập
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-blue-600 dark:bg-orange-500 hover:bg-blue-700 dark:hover:bg-orange-400 text-white dark:text-neutral-50 shadow-md shadow-blue-500/20 dark:shadow-orange-500/20 font-semibold transition-all">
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
      <footer className="border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 py-12 text-slate-600 dark:text-neutral-400 transition-colors">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 dark:bg-orange-500 text-white dark:text-neutral-50 shadow-md shadow-blue-500/20 dark:shadow-orange-500/20">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-bold text-slate-900 dark:text-neutral-50 text-lg">MathMaster</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-neutral-400">
              Hệ thống học tập và luyện thi môn Toán cấp THCS chuẩn chương trình mới GDPT 2018, tích hợp trợ lý AI thông minh.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-neutral-50 mb-3 text-sm">Khối lớp</h4>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-neutral-400">
              <li><Link href="/exams?grade=6" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Toán lớp 6</Link></li>
              <li><Link href="/exams?grade=7" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Toán lớp 7</Link></li>
              <li><Link href="/exams?grade=8" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Toán lớp 8</Link></li>
              <li><Link href="/exams?grade=9" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Toán lớp 9 (Luyện thi vào 10)</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-neutral-50 mb-3 text-sm">Tính năng</h4>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-neutral-400">
              <li><Link href="/ai-tutor" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Trợ lý giải Toán AI</Link></li>
              <li><Link href="/exams" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Ngân hàng đề thi THCS</Link></li>
              <li><Link href="/statistics" className="hover:text-blue-600 dark:hover:text-orange-400 transition-colors">Phân tích năng lực cá nhân</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-neutral-50 mb-3 text-sm">Liên hệ</h4>
            <p className="text-sm text-slate-500 dark:text-neutral-400">Email: support@mathmaster.vn</p>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-1">Hà Nội, Việt Nam</p>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-8 pt-6 border-t border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-400 dark:text-neutral-500">
          © {new Date().getFullYear()} MathMaster Platform. Bản quyền thuộc về MathMaster team.
        </div>
      </footer>
    </div>
  )
}

