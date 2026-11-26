'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  FileText,
  LineChart,
  BrainCircuit,
  LogOut,
  Bell,
  Menu,
  X,
  User as UserIcon,
  Share2,
  ClipboardList,
  Box,
  Flame,
  Snowflake,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/lib/api/auth'
import { apiClient } from '@/lib/api/client'
import type { StreakInfo } from '@/components/student/StreakBadgeCard'

export function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [streak, setStreak] = useState<StreakInfo | null>(null)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    apiClient
      .get('/statistics/streak')
      .then((res) => {
        if (!cancelled && res.data?.data) {
          setStreak(res.data.data)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user?.id, pathname])

  const navItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Ngân hàng đề thi', href: '/exams', icon: BookOpen },
    { label: 'Bài học được chia sẻ', href: '/shared-exams', icon: Share2, badge: 'Đề riêng' },
    { label: 'Các bài tập của tôi', href: '/assignments', icon: ClipboardList },
    { label: 'Thống kê kết quả', href: '/statistics', icon: LineChart },
    { label: 'Trợ lý AI MathBot', href: '/ai-tutor', icon: BrainCircuit, badge: 'AI' },
    { label: 'Hình học 3D AI', href: '/spatial-3d', icon: Box, badge: '3D' },
    { label: 'Hồ sơ & API Key', href: '/profile', icon: UserIcon },
  ]

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      logout()
      router.push('/login')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-50 flex transition-colors">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white dark:bg-neutral-900 border-r border-slate-200/80 dark:border-neutral-800 fixed inset-y-0 z-30 transition-colors">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-slate-200/80 dark:border-neutral-800 gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-blue-600 dark:bg-orange-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 dark:shadow-orange-500/20 transition-colors">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 dark:text-neutral-50 text-lg tracking-tight">
              Math<span className="text-blue-600 dark:text-orange-500">Master</span>
            </span>
            <div className="text-[10px] font-medium text-slate-400 dark:text-neutral-400">Học sinh THCS</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-orange-500/15 dark:text-orange-400 dark:border dark:border-orange-500/20 shadow-sm'
                    : 'text-slate-600 dark:text-neutral-400 hover:bg-slate-50 dark:hover:bg-neutral-800/80 hover:text-slate-900 dark:hover:text-neutral-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-blue-600 dark:text-orange-500' : 'text-slate-400 dark:text-neutral-500'}`} />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] bg-purple-100 text-purple-700 dark:bg-orange-500/20 dark:text-orange-400 font-bold px-1.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Card footer */}
        <div className="p-3 border-t border-slate-200/80 dark:border-neutral-800">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-100 dark:border-neutral-700/60 transition-colors">
            <Link href="/profile" className="flex items-center gap-2.5 flex-1 min-w-0 hover:opacity-80 transition-opacity">
              <Avatar className="h-9 w-9 border border-blue-200 dark:border-orange-500/30 shrink-0">
                <AvatarImage src={user?.avatar || ''} />
                <AvatarFallback className="bg-blue-600 dark:bg-orange-500 text-white text-xs font-bold">
                  {user?.name?.slice(0, 2).toUpperCase() || 'HS'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-neutral-100 truncate">{user?.name || 'Học sinh'}</p>
                <p className="text-[11px] text-slate-400 dark:text-neutral-400 truncate">{user?.email || ''}</p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="text-slate-400 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 h-8 w-8 shrink-0"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Header Topbar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-neutral-900/95 backdrop-blur border-b border-slate-200/80 dark:border-neutral-800 px-4 sm:px-6 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-slate-600 dark:text-neutral-400"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <span className="font-semibold text-slate-800 dark:text-neutral-200 text-sm hidden sm:inline-block">
              Nền tảng Luyện thi & Học tập Toán THCS
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Theme Toggle Button (Light Blue vs Dark Orange) */}
            <ThemeToggle />

            {/* Streak Pill bên cạnh chuông thông báo */}
            {(() => {
              const cur = streak?.current_streak ?? (user as any)?.current_streak ?? 0
              const longest = streak?.longest_streak ?? (user as any)?.longest_streak ?? 0
              const freezes = streak?.streak_freezes ?? (user as any)?.streak_freezes ?? 0
              const tier = streak?.badge?.tier || (cur >= 30 ? 'diamond' : cur >= 14 ? 'gold' : cur >= 7 ? 'silver' : cur >= 1 ? 'bronze' : 'none')
              const pillStyle =
                tier === 'diamond'
                  ? 'bg-cyan-50 dark:bg-cyan-950/50 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                  : tier === 'gold'
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                  : tier === 'silver'
                  ? 'bg-slate-100 dark:bg-neutral-800 border-slate-300 dark:border-neutral-600 text-slate-700 dark:text-neutral-200'
                  : tier === 'bronze'
                  ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400'
                  : 'bg-slate-50 dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400'

              return (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className={`h-8 px-2.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all hover:opacity-90 cursor-pointer ${pillStyle}`}
                      title={`Chuỗi học tập: ${cur} ngày (${streak?.badge?.name || 'Chưa thắp lửa'})`}
                    >
                      <Flame className={`h-3.5 w-3.5 ${cur > 0 ? 'fill-current' : ''}`} />
                      <span>{cur}</span>
                      {freezes > 0 && (
                        <span className="hidden sm:inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l border-current/25 text-sky-600 dark:text-sky-400">
                          <Snowflake className="h-3 w-3" />
                          {freezes}
                        </span>
                      )}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-64 p-3 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="h-4 w-4 text-orange-500" />
                        <span className="text-xs font-bold">{cur} ngày giữ chuỗi</span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
                        {streak?.badge?.name || 'Chưa thắp lửa'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 leading-relaxed">
                      {streak?.studied_today
                        ? 'Hôm nay bạn đã hoàn thành mục tiêu giữ chuỗi!'
                        : 'Làm 1 đề, nộp 1 bài tập hoặc hỏi MathBot AI hôm nay để +1 chuỗi.'}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800 flex items-center gap-1.5">
                        <Snowflake className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold">{freezes} lượt</div>
                          <div className="text-[10px] text-slate-400">Đóng băng</div>
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800 flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold">{longest} ngày</div>
                          <div className="text-[10px] text-slate-400">Kỷ lục</div>
                        </div>
                      </div>
                    </div>

                    <DropdownMenuSeparator className="dark:bg-neutral-800" />
                    <DropdownMenuItem asChild className="text-xs cursor-pointer justify-center font-semibold text-blue-600 dark:text-orange-400">
                      <Link href="/statistics">Xem chi tiết thành tích</Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            })()}

            {/* Notification Dropdown with Real-time WebSocket */}
            <NotificationDropdown />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 outline-none">
                  <Avatar className="h-8 w-8 border border-slate-200 dark:border-neutral-700">
                    <AvatarImage src={user?.avatar || ''} />
                    <AvatarFallback className="bg-blue-600 dark:bg-orange-500 text-white text-xs">
                      {user?.name?.slice(0, 2).toUpperCase() || 'HS'}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-xs font-semibold text-slate-900 dark:text-neutral-50">{user?.name}</div>
                  <div className="text-[11px] text-slate-400 dark:text-neutral-400 truncate">{user?.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="dark:bg-neutral-800" />
                <DropdownMenuItem asChild className="text-xs cursor-pointer">
                  <Link href="/profile" className="flex items-center">
                    <UserIcon className="mr-2 h-3.5 w-3.5" /> Hồ sơ & API Key
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-xs text-red-600 dark:text-red-400 cursor-pointer">
                  <LogOut className="mr-2 h-3.5 w-3.5" /> Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)}>
            <div
              className="w-64 bg-white dark:bg-neutral-900 border-r border-slate-200 dark:border-neutral-800 h-full p-4 flex flex-col space-y-4 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800">
                <span className="font-bold text-slate-900 dark:text-neutral-50">MathMaster</span>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="text-slate-500 dark:text-neutral-400">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    <item.icon className="h-4 w-4 text-slate-500 dark:text-neutral-400" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

