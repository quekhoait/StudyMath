'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  BookOpen,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  TrendingUp,
  BrainCircuit,
  FileText,
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { apiClient } from '@/lib/api/client'

export default function StudentDashboardPage() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<any>({
    summary: {
      total_exams_done: 8,
      total_questions: 160,
      correct_questions: 132,
      average_score: 8.25,
      accuracy_rate: 82.5,
    },
    weekly_scores: [
      { date: 'Thứ 2', score: 7.5 },
      { date: 'Thứ 3', score: 8.0 },
      { date: 'Thứ 4', score: 8.5 },
      { date: 'Thứ 5', score: 7.8 },
      { date: 'Thứ 6', score: 9.0 },
      { date: 'Thứ 7', score: 8.5 },
      { date: 'CN', score: 8.8 },
    ],
  })

  const [assignments, setAssignments] = useState<any[]>([
    {
      id: 1,
      title: 'Bài tập tuần 12: Đa thức và phân tích đa thức',
      due_at: '2026-11-10 23:59',
      allow_late: true,
      creator: { name: 'Thầy Hoàng Tuấn' },
      my_submission_status: null,
    },
    {
      id: 2,
      title: 'Kiểm tra 15 phút: Tam giác đồng dạng và định lý Thalès',
      due_at: '2026-11-08 20:00',
      allow_late: false,
      creator: { name: 'Cô Mai Lan' },
      my_submission_status: 'submitted',
    },
  ])

  const [suggestedExams, setSuggestedExams] = useState<any[]>([
    {
      id: 1,
      title: 'Luyện đề khảo sát Toán 8 học kỳ I - Đề số 03',
      grade: 8,
      duration_minutes: 60,
      total_score: 10,
      difficulty: 'medium',
      questions_count: 25,
    },
    {
      id: 2,
      title: 'Bộ câu hỏi vận dụng cao: Bất đẳng thức & Cực trị đại số',
      grade: 9,
      duration_minutes: 45,
      total_score: 10,
      difficulty: 'hard',
      questions_count: 15,
    },
  ])

  useEffect(() => {
    // Gọi API lấy dữ liệu thực tế
    apiClient.get('/statistics/my').then((res) => {
      if (res.data?.data) {
        setStats(res.data.data)
      }
    }).catch(() => {})

    apiClient.get('/assignments').then((res) => {
      if (res.data?.data?.length > 0) {
        setAssignments(res.data.data)
      }
    }).catch(() => {})

    apiClient.get('/exams?per_page=4').then((res) => {
      if (res.data?.data?.length > 0) {
        setSuggestedExams(res.data.data)
      }
    }).catch(() => {})
  }, [])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Greeting */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-blue-500/10">
        <div className="relative z-10 max-w-2xl space-y-2">
          <Badge className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs px-2.5 py-0.5">
            👋 Chào mừng trở lại
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Chào {user?.name || 'bạn học sinh'}, hôm nay bạn muốn học gì?
          </h1>
          <p className="text-blue-100 text-xs sm:text-sm">
            Mỗi ngày luyện tập một đề Toán sẽ giúp bạn tự tin đạt điểm 9+ trong các kỳ thi sắp tới!
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href="/exams">
              <Button size="sm" className="bg-white text-blue-700 hover:bg-slate-100 font-semibold text-xs h-9">
                Luyện đề ngay <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/ai-tutor">
              <Button size="sm" variant="outline" className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs h-9">
                <BrainCircuit className="mr-1.5 h-3.5 w-3.5" /> Hỏi bài MathBot AI
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Tổng số đề đã làm</span>
              <div className="text-2xl font-bold text-slate-900">{stats.summary?.total_exams_done || 0}</div>
              <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Đã hoàn thành
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Điểm trung bình</span>
              <div className="text-2xl font-bold text-blue-600">{stats.summary?.average_score || '0.0'}</div>
              <span className="text-[11px] text-slate-400">Thang điểm 10</span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Tỷ lệ trả lời đúng</span>
              <div className="text-2xl font-bold text-emerald-600">
                {stats.summary?.accuracy_rate || 0}%
              </div>
              <span className="text-[11px] text-slate-400">
                {stats.summary?.correct_questions || 0}/{stats.summary?.total_questions || 0} câu
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Bài tập cần làm</span>
              <div className="text-2xl font-bold text-rose-600">
                {assignments.filter((a) => !a.my_submission_status).length}
              </div>
              <span className="text-[11px] text-slate-400">Giáo viên đã giao</span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grid: Upcoming Assignments & Suggested Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignments */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">Bài tập được giao</CardTitle>
              <CardDescription className="text-xs text-slate-500">Bài tập từ giáo viên của bạn</CardDescription>
            </div>
            <Link href="/assignments">
              <Button variant="ghost" size="sm" className="text-xs text-blue-600">Xem tất cả</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Hiện chưa có bài tập nào được giao.</p>
            ) : (
              assignments.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-semibold text-slate-800 truncate">{item.title}</h4>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>Người giao: {item.creator?.name || 'Giáo viên'}</span>
                      <span className="flex items-center gap-1 text-amber-600">
                        <Clock className="h-3 w-3" /> Hạn: {item.due_at}
                      </span>
                    </div>
                  </div>
                  <div>
                    {item.my_submission_status ? (
                      <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-600 border-emerald-200">
                        Đã nộp
                      </Badge>
                    ) : (
                      <Link href={`/assignments/${item.id}`}>
                        <Button size="sm" className="h-8 text-xs bg-blue-600 hover:bg-blue-700">Làm bài</Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Suggested Exams */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">Đề thi đề xuất</CardTitle>
              <CardDescription className="text-xs text-slate-500">Phù hợp với lộ trình học tập của bạn</CardDescription>
            </div>
            <Link href="/exams">
              <Button variant="ghost" size="sm" className="text-xs text-blue-600">Tất cả đề</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {suggestedExams.map((exam) => (
              <div key={exam.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">Lớp {exam.grade}</Badge>
                    <span className="text-[11px] text-slate-400">Thời gian: {exam.duration_minutes} phút</span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-800 truncate">{exam.title}</h4>
                </div>
                <Link href={`/practice/${exam.id}`}>
                  <Button size="sm" variant="outline" className="h-8 text-xs text-blue-600 hover:bg-blue-50 border-blue-200">
                    Bắt đầu
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

