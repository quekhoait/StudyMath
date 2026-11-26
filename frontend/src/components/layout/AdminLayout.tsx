'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  FileCheck,
  ClipboardList,
  CheckSquare,
  Bot,
  School,
  LogOut,
  Bell,
  Menu,
  X,
  UserCog,
  Share2,
  Box,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown'
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/lib/api/auth'

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isTeacher = user?.role === 'teacher'

  // Bảo vệ phân quyền phía Client (chống giả mạo cookie `auth-role`)
  useEffect(() => {
    if (!user) return
    if (user.role === 'student') {
      router.replace('/dashboard')
      return
    }
    const strictAdminPrefixes = ['/admin/users', '/admin/students', '/admin/questions', '/admin/ai-import']
    if (user.role === 'teacher' && strictAdminPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      router.replace('/admin/dashboard')
    }
  }, [user, pathname, router])

  interface NavItem {
    label: string
    href: string
    icon: any
    badge?: string
  }

  const adminNav: NavItem[] = [
    { label: 'Dashboard Quản trị', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Quản lý Người dùng', href: '/admin/users', icon: Users },
    { label: 'Ngân hàng Câu hỏi', href: '/admin/questions', icon: BookOpen },
    { label: 'Quản lý Đề thi', href: '/admin/exams', icon: FileCheck },
    { label: 'AI Thu thập & Duyệt đề', href: '/admin/ai-import', icon: Bot, badge: 'AI' },
    { label: 'Mô hình 3D AI', href: '/admin/spatial-3d', icon: Box, badge: '3D' },
    { label: 'Hồ sơ & API Key', href: '/admin/profile', icon: UserCog },
  ]

  const teacherNav: NavItem[] = [
    { label: 'Bàn làm việc Giáo viên', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Lớp học & Học sinh', href: '/admin/classes', icon: School },
    { label: 'Quản lý Đề thi', href: '/admin/exams', icon: FileCheck },
    { label: 'Bài tập đã chia sẻ', href: '/admin/shared-assignments', icon: Share2 },
    { label: 'Chấm bài & Nhận xét', href: '/admin/assignments', icon: CheckSquare },
    { label: 'Mô hình 3D AI', href: '/admin/spatial-3d', icon: Box, badge: '3D' },
    { label: 'Hồ sơ & API Key', href: '/admin/profile', icon: UserCog },
  ]

  const currentNav = isTeacher ? teacherNav : adminNav

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      logout()
      router.push('/login')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-50 flex transition-colors">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-neutral-900 border-r border-neutral-800 text-neutral-50 fixed inset-y-0 z-30 transition-colors">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-neutral-800 gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-500/25 transition-colors">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-white text-base tracking-tight">
              Math<span className="text-orange-500">Master</span>
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge variant="outline" className="text-[9px] border-orange-500/30 text-orange-400 bg-orange-500/10 py-0 px-1">
                {isTeacher ? 'Giảng viên' : 'Quản trị viên'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {currentNav.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-neutral-500'}`} />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] bg-orange-500/20 text-orange-400 font-bold px-1.5 py-0.5 rounded-full border border-orange-500/30">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Card */}
        <div className="p-4 border-t border-neutral-800 flex items-center justify-between">
          <Link
            href="/admin/profile"
            className="flex items-center gap-3 hover:opacity-80 transition-opacity min-w-0"
            title="Đến trang Hồ sơ & API Key"
          >
            <Avatar className="h-9 w-9 border border-neutral-700 shrink-0">
              <AvatarImage src={user?.avatar || undefined} />
              <AvatarFallback className="bg-orange-500 text-white font-bold text-xs">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-semibold text-neutral-100 truncate max-w-[120px]">{user?.name || 'Người dùng'}</p>
              <p className="text-[10px] text-neutral-400 capitalize">{user?.role || 'Guest'}</p>
            </div>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-neutral-400 hover:text-orange-500 hover:bg-neutral-800 h-8 w-8 rounded-lg shrink-0"
            title="Đăng xuất"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-neutral-900/95 backdrop-blur border-b border-neutral-200 dark:border-neutral-800 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-neutral-600 dark:text-neutral-400"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 hidden sm:block">
              Hệ thống Giáo dục Trực tuyến MathMaster
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Theme Toggle Button */}
            <ThemeToggle />

            {/* Notification Dropdown with Real-time WebSocket */}
            <NotificationDropdown />
            <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800" />
            <Link
              href="/admin/profile"
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              title="Đến trang Hồ sơ & API Key"
            >
              <Avatar className="h-8 w-8 border border-neutral-200 dark:border-neutral-700">
                <AvatarImage src={user?.avatar || undefined} />
                <AvatarFallback className="bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-bold text-xs">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-100 hidden md:block">
                {user?.name || 'Tài khoản'}
              </span>
            </Link>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-neutral-950/50 backdrop-blur-sm">
            <div className="w-64 bg-neutral-900 border-r border-neutral-800 h-full p-4 flex flex-col transition-colors">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
                <span className="font-bold text-white text-base">
                  Math<span className="text-orange-500">Master</span>
                </span>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="text-white">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <nav className="flex-1 py-4 space-y-1">
                {currentNav.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold ${
                        isActive ? 'bg-orange-500 text-white' : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}