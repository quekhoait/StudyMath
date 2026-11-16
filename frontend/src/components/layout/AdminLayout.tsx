'use client'

import { useState } from 'react'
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/lib/api/auth'

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isTeacher = user?.role === 'teacher'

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
  ]

  const teacherNav: NavItem[] = [
    { label: 'Bàn làm việc Giáo viên', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Lớp học & Học sinh', href: '/admin/classes', icon: School },
    { label: 'Quản lý Đề thi', href: '/admin/exams', icon: FileCheck },
    { label: 'Chấm bài & Nhận xét', href: '/admin/assignments', icon: CheckSquare },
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
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 text-white fixed inset-y-0 z-30">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-white text-base tracking-tight">
              Math<span className="text-blue-400">Master</span>
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge variant="outline" className="text-[9px] border-blue-400/40 text-blue-300 py-0 px-1">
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
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] bg-blue-500/20 text-blue-300 font-bold px-1.5 py-0.5 rounded-full border border-blue-400/30">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Card */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border border-slate-700">
              <AvatarImage src={user?.avatar || undefined} />
              <AvatarFallback className="bg-blue-600 text-white font-bold text-xs">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white truncate max-w-[120px]">{user?.name || 'Người dùng'}</p>
              <p className="text-[10px] text-slate-400 capitalize">{user?.role || 'Guest'}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-slate-400 hover:text-rose-400 hover:bg-slate-800 h-8 w-8 rounded-lg"
            title="Đăng xuất"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-slate-600"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div className="text-xs font-semibold text-slate-500 hidden sm:block">
              Hệ thống Giáo dục Trực tuyến MathMaster
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-700 h-8 w-8 relative">
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
            </Button>
            <div className="h-4 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 border border-slate-200">
                <AvatarImage src={user?.avatar || undefined} />
                <AvatarFallback className="bg-slate-100 text-slate-700 font-bold text-xs">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs font-semibold text-slate-800 hidden md:block">
                {user?.name || 'Tài khoản'}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm">
            <div className="w-64 bg-slate-900 h-full p-4 flex flex-col">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <span className="font-bold text-white text-base">MathMaster</span>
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
                        isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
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
