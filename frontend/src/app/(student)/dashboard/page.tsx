'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  BookOpen,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  BrainCircuit,
  FileText,
  Loader2,
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { apiClient } from '@/lib/api/client'
import { StreakBadgeCard } from '@/components/student/StreakBadgeCard'

export default function StudentDashboardPage() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<any>({
    summary: {
      total_exams_done: 0,
      total_questions: 0,
      correct_questions: 0,
      average_score: 0.0,
      accuracy_rate: 0.0,
    },
    weekly_scores: [],
  })

  const [assignments, setAssignments] = useState<any[]>([])
  const [suggestedExams, setSuggestedExams] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(true)
    Promise.allSettled([
      apiClient.get('/statistics/my'),
      apiClient.get('/assignments'),
      apiClient.get('/exams?scope=public&per_page=4'),
    ]).then(([statsRes, assignRes, examsRes]) => {
      if (statsRes.status === 'fulfilled' && statsRes.value.data?.data) {
        setStats(statsRes.value.data.data)
      }
      if (assignRes.status === 'fulfilled') {
        const aData = assignRes.value.data?.data
        const aList = Array.isArray(aData) ? aData : (aData?.items || [])
        setAssignments(aList)
      }
      if (examsRes.status === 'fulfilled') {
        const eData = examsRes.value.data?.data
        const eList = Array.isArray(eData) ? eData : (eData?.items || [])
        setSuggestedExams(eList)
      }
    }).finally(() => {
      setIsLoading(false)
    })
  }, [])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Greeting */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-neutral-900 dark:via-neutral-800 dark:to-neutral-900 dark:border dark:border-neutral-800 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-blue-500/10 dark:shadow-none">
        <div className="relative z-10 max-w-2xl space-y-2">
          <Badge className="bg-white/20 dark:bg-orange-500/20 hover:bg-white/30 text-white dark:text-orange-400 border-0 text-xs px-2.5 py-0.5">
            👋 Chào mừng trở lại
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white dark:text-neutral-50">
            Chào {user?.name || 'bạn học sinh'}, hôm nay bạn muốn học gì?
          </h1>
          <p className="text-blue-100 dark:text-neutral-400 text-xs sm:text-sm">
            {stats.ai_advice || 'Mỗi ngày luyện tập một đề Toán sẽ giúp bạn tự tin đạt điểm 9+ trong các kỳ thi sắp tới!'}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href="/exams">
              <Button size="sm" className="bg-white text-blue-700 hover:bg-slate-100 dark:bg-orange-500 dark:text-white dark:hover:bg-orange-400 font-semibold text-xs h-9">
                Luyện đề ngay <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/ai-tutor">
              <Button size="sm" variant="outline" className="bg-white/10 hover:bg-white/20 text-white border-white/30 dark:border-neutral-700 dark:hover:bg-neutral-800 text-xs h-9">
                <BrainCircuit className="mr-1.5 h-3.5 w-3.5 text-blue-200 dark:text-orange-400" /> Hỏi bài MathBot AI
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Streak & Huy hiệu Ngọn lửa */}
      <StreakBadgeCard streak={stats.streak} />

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Tổng số đề đã làm</span>
              <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">{stats.summary?.total_exams_done || 0}</div>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Đã hoàn thành
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-orange-500/10 text-blue-600 dark:text-orange-500 flex items-center justify-center">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Điểm trung bình</span>
              <div className="text-2xl font-bold text-blue-600 dark:text-orange-500">{stats.summary?.average_score !== undefined ? stats.summary.average_score : '0.0'}</div>
              <span className="text-[11px] text-slate-400 dark:text-neutral-500">Thang điểm 10</span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Tỷ lệ trả lời đúng</span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats.summary?.accuracy_rate || 0}%
              </div>
              <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                {stats.summary?.correct_questions || 0}/{stats.summary?.total_questions || 0} câu
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Bài tập cần làm</span>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {assignments.filter((a) => !a.my_submission_status).length}
              </div>
              <span className="text-[11px] text-slate-400 dark:text-neutral-500">Giáo viên đã giao</span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grid: Upcoming Assignments & Suggested Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignments */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-50">Bài tập được giao</CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">Bài tập từ giáo viên của bạn</CardDescription>
            </div>
            <Link href="/assignments">
              <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-orange-400 hover:text-blue-700 dark:hover:text-orange-300">Xem tất cả</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <div className="flex items-center justify-center py-8 text-slate-400 text-xs">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Đang tải bài tập...
              </div>
            ) : assignments.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <FileText className="h-8 w-8 mx-auto text-slate-300 dark:text-neutral-600" />
                <p className="text-xs text-slate-400 dark:text-neutral-500">Hiện chưa có bài tập nào được giao.</p>
              </div>
            ) : (
              assignments.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-semibold text-slate-800 dark:text-neutral-200 truncate">{item.title}</h4>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-neutral-400">
                      <span>Người giao: {item.creator?.name || 'Giáo viên'}</span>
                      {item.due_at && (
                        <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Clock className="h-3 w-3" /> Hạn: {item.due_at}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    {item.my_submission_status ? (
                      <Badge variant="outline" className="text-[10px] bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30">
                        Đã nộp
                      </Badge>
                    ) : (
                      <Link href={`/assignments/${item.id}`}>
                        <Button size="sm" className="h-8 text-xs bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white">Làm bài</Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Suggested Exams */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-50">Đề thi đề xuất</CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">Các đề thi công khai mới nhất trong hệ thống</CardDescription>
            </div>
            <Link href="/exams">
              <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-orange-400 hover:text-blue-700 dark:hover:text-orange-300">Tất cả đề</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <div className="flex items-center justify-center py-8 text-slate-400 text-xs">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Đang tải đề thi...
              </div>
            ) : suggestedExams.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <BookOpen className="h-8 w-8 mx-auto text-slate-300 dark:text-neutral-600" />
                <p className="text-xs text-slate-400 dark:text-neutral-500">
                  Hiện chưa có đề thi công khai nào trong ngân hàng đề.
                </p>
              </div>
            ) : (
              suggestedExams.map((exam) => (
                <div key={exam.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px] dark:bg-neutral-700 dark:text-neutral-200">Lớp {exam.grade || 9}</Badge>
                      <span className="text-[11px] text-slate-400 dark:text-neutral-400">Thời gian: {exam.duration_minutes || 45} phút</span>
                      {exam.questions_count !== undefined && exam.questions_count > 0 && (
                        <span className="text-[11px] text-slate-400 dark:text-neutral-400">· {exam.questions_count} câu</span>
                      )}
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800 dark:text-neutral-200 truncate">{exam.title}</h4>
                  </div>
                  <Link href={`/practice/${exam.id}`}>
                    <Button size="sm" variant="outline" className="h-8 text-xs text-blue-600 dark:text-orange-400 hover:bg-blue-50 dark:hover:bg-neutral-800 border-blue-200 dark:border-neutral-700">
                      Bắt đầu
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
