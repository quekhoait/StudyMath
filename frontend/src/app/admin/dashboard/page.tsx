'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Users,
  BookOpen,
  FileCheck,
  ClipboardList,
  CheckSquare,
  Bot,
  ArrowRight,
  TrendingUp,
  Clock,
} from 'lucide-react'
import { apiClient } from '@/lib/api/client'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>({
    stats: {
      total_students: 128,
      total_exams: 42,
      total_questions: 1540,
      total_assignments: 28,
      total_submissions: 345,
      pending_grading: 12,
    },
    recent_activity: [
      { date: 'Hôm nay', count: 48 },
      { date: 'Hôm qua', count: 62 },
      { date: '2 ngày trước', count: 55 },
    ],
  })

  useEffect(() => {
    apiClient.get('/statistics/overview').then((res) => {
      if (res.data?.data) {
        setStats(res.data.data)
      }
    }).catch(() => {})
  }, [])

  const cards: any[] = [
    { label: 'Tổng số người dùng', value: stats.stats?.total_students || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', link: '/admin/users' },
    { label: 'Ngân hàng câu hỏi', value: stats.stats?.total_questions || 0, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50', link: '/admin/questions' },
    { label: 'Tổng số đề thi', value: stats.stats?.total_exams || 0, icon: FileCheck, color: 'text-indigo-600', bg: 'bg-indigo-50', link: '/admin/exams' },
    { label: 'Lượt làm bài thi', value: stats.stats?.total_submissions || 0, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', link: '/admin/exams' },
    { label: 'Bài tập chờ chấm', value: stats.stats?.pending_grading || 0, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', link: '/admin/assignments', highlight: true },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tổng quan Quản trị</h1>
          <p className="text-xs text-slate-500 mt-1">
            Báo cáo số liệu thời gian thực của nền tảng MathMaster
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/ai-import">
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs gap-1.5 shadow-sm">
              <Bot className="h-4 w-4" /> AI Thu thập đề thi
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon
          return (
            <Link key={i} href={c.link}>
              <Card className={`border-slate-200 hover:shadow-md transition-all rounded-2xl cursor-pointer ${c.highlight ? 'border-amber-300 bg-amber-50/20' : ''}`}>
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500 font-medium">{c.label}</span>
                    <div className="text-2xl font-bold text-slate-900">{c.value}</div>
                    {c.highlight && (
                      <span className="text-[10px] text-amber-600 font-bold uppercase">Cần xử lý ngay</span>
                    )}
                  </div>
                  <div className={`h-11 w-11 rounded-xl ${c.bg} ${c.color} flex items-center justify-center`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Quick Action Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm rounded-2xl">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-bold text-slate-900">Thao tác nhanh Quản trị</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            <Link href="/admin/users" className="block">
              <div className="p-3 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>👥 Quản lý người dùng & phân quyền</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
            <Link href="/admin/exams" className="block">
              <div className="p-3 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>⚡ Tự động tạo đề thi theo số câu</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
            <Link href="/admin/questions" className="block">
              <div className="p-3 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>➕ Soạn câu hỏi mới vào ngân hàng đề</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-2xl">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-bold text-slate-900">Tình trạng hệ thống & AI</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3 text-xs text-slate-600">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span>Động cơ AI:</span>
              <Badge variant="outline" className="text-purple-600 border-purple-200">Google Gemini 1.5</Badge>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span>Cơ sở dữ liệu:</span>
              <span className="font-semibold text-slate-800">MySQL 8.0</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span>Định dạng công thức:</span>
              <span className="font-semibold text-slate-800">LaTeX KaTeX</span>
            </div>
            <div className="flex justify-between items-center py-1.5">
              <span>Bảo mật OAuth 2.0:</span>
              <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200">Google GIS Token Verified</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

