'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import {
  Award,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  BrainCircuit,
  Eye,
  Clock,
  XCircle,
  Calendar,
  Layers,
  ArrowRight,
  Filter
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { StreakBadgeCard } from '@/components/student/StreakBadgeCard'

export default function StudentStatisticsPage() {
  const [stats, setStats] = useState<any>({
    summary: {
      total_exams_done: 0,
      total_questions: 0,
      correct_questions: 0,
      average_score: 0.0,
      highest_score: 0.0,
      accuracy_rate: 0.0,
    },
    history: [],
    topic_performance: [],
  })
  const [isLoading, setIsLoading] = useState(true)

  // Review Dialog State
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null)
  const [reviewData, setReviewData] = useState<any>(null)
  const [isLoadingReview, setIsLoadingReview] = useState(false)
  const [filterWrongOnly, setFilterWrongOnly] = useState<'all' | 'wrong' | 'correct'>('all')

  const fetchStats = async () => {
    try {
      setIsLoading(true)
      const res = await apiClient.get('/statistics/my')
      if (res.data?.data) {
        setStats(res.data.data)
      }
    } catch {
      toast.error('Không thể tải thống kê kết quả học tập.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  // Open Exam Review Detail
  const openExamReview = async (item: any) => {
    setSelectedSubmission(item)
    setReviewModalOpen(true)
    setIsLoadingReview(true)
    setFilterWrongOnly('all')

    try {
      const res = await apiClient.get(`/statistics/submissions/${item.submission_id}`)
      setReviewData(res.data?.data)
    } catch {
      toast.error('Không thể tải chi tiết bài thi.')
    } finally {
      setIsLoadingReview(false)
    }
  }

  // Filter questions in modal
  const allReviewQuestions: any[] = reviewData?.questions || reviewData?.questions_review || []
  const displayedQuestions = allReviewQuestions.filter((q: any) => {
    if (filterWrongOnly === 'wrong') return !q.is_correct
    if (filterWrongOnly === 'correct') return q.is_correct
    return true
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50">Thống kê kết quả luyện đề</h1>
            <Badge className="bg-blue-50 dark:bg-orange-500/10 text-blue-700 dark:text-orange-400 border-blue-200 dark:border-orange-500/30 text-xs font-semibold">
              Ngân hàng đề thi
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Tổng hợp kết quả các đề thi bạn đã làm trong ngân hàng đề, theo dõi tiến độ và xem lại đáp án chi tiết
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="text-xs h-9 gap-1.5 rounded-xl font-medium dark:border-neutral-700 dark:text-neutral-200">
          <Link href="/exams">
            <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-orange-400" /> Đến Ngân hàng đề thi
          </Link>
        </Button>
      </div>

      {/* Streak & Huy hiệu Ngọn lửa */}
      <StreakBadgeCard streak={stats.streak} />

      {/* Summary Score Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Điểm trung bình</span>
            <div className="text-2xl font-bold text-blue-600 dark:text-orange-500">
              {stats.summary?.average_score || 0}
              <span className="text-xs font-normal text-slate-400 dark:text-neutral-500"> / 10đ</span>
            </div>
            <span className="text-[11px] text-slate-400 dark:text-neutral-500 block">Từ các đề trong Ngân hàng</span>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Số đề đã hoàn thành</span>
            <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">
              {stats.summary?.total_exams_done || 0}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium block">Đề thi công khai</span>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Tỷ lệ chính xác</span>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.summary?.accuracy_rate || 0}%
            </div>
            <span className="text-[11px] text-slate-400 dark:text-neutral-500 block">
              {stats.summary?.correct_questions || 0}/{stats.summary?.total_questions || 0} câu đúng
            </span>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Điểm cao nhất</span>
            <div className="text-2xl font-bold text-purple-600 dark:text-orange-400">
              {stats.summary?.highest_score || 0}
              <span className="text-xs font-normal text-slate-400 dark:text-neutral-500"> / 10đ</span>
            </div>
            <span className="text-[11px] text-purple-600 dark:text-orange-400 font-medium block">Kỷ lục bài thi</span>
          </CardContent>
        </Card>
      </div>

      {/* Main Section: Exam Bank Practice History */}
      <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <CardHeader className="border-b border-slate-100 dark:border-neutral-800 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
                <Layers className="h-4 w-4 text-blue-600 dark:text-orange-500" /> Lịch sử luyện đề trong Ngân hàng đề thi
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Danh sách các bài thi đã nộp. Nhấn &quot;Xem lại bài làm&quot; để đối chiếu câu đã chọn và đáp án đúng.
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs text-slate-500 dark:text-neutral-400 font-normal self-start sm:self-auto">
              {stats.history?.length || 0} lượt làm bài
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-500">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent mb-3" />
              <p>Đang tải lịch sử luyện đề của bạn...</p>
            </div>
          ) : !stats.history || stats.history.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <BookOpen className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Bạn chưa luyện đề nào trong Ngân hàng đề thi</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Hãy bắt đầu thử sức với các đề thi chuẩn THCS trong Ngân hàng đề để hệ thống phân tích kết quả và ghi nhận thành tích của bạn.
              </p>
              <div className="pt-2">
                <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-9 px-5 rounded-xl font-medium">
                  <Link href="/exams">
                    Luyện đề ngay <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.history.map((item: any, idx: number) => {
                const score = item.score !== undefined && item.score !== null ? item.score : 0
                const isPassed = score >= 5.0
                const totalQ = item.total_questions || 0
                const correctCount = item.correct_count || 0
                const incorrectCount = item.incorrect_count || 0

                return (
                  <div
                    key={item.submission_id || idx}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-[11px] font-bold bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700">
                          Toán {item.grade || 9}
                        </Badge>
                        <Badge
                          className={`text-xs font-bold px-2 py-0.5 ${
                            score >= 8.0
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30'
                              : score >= 5.0
                              ? 'bg-blue-50 dark:bg-orange-500/15 text-blue-700 dark:text-orange-400 border-blue-200 dark:border-orange-500/30'
                              : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30'
                          }`}
                        >
                          <Award className="h-3 w-3 mr-1 inline" />
                          Điểm: {score} / {item.total_score || 10}đ
                        </Badge>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {item.submitted_at || 'Mới hoàn thành'}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.exam_title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" /> {item.duration_minutes || 45} phút
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {correctCount} câu đúng
                        </span>
                        {incorrectCount > 0 && (
                          <span className="flex items-center gap-1 font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                            <XCircle className="h-3 w-3 text-rose-600" /> {incorrectCount} câu sai
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-9 px-4 rounded-xl font-semibold gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                        onClick={() => openExamReview(item)}
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-600" /> Xem lại bài làm & Đáp án
                      </Button>
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="text-xs h-9 px-3 text-slate-600 hover:text-blue-600 rounded-xl"
                      >
                        <Link href={`/practice/${item.exam_id}`}>
                          Làm lại đề
                        </Link>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Topic Mastery Progress & AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200/90 dark:border-neutral-800 shadow-sm rounded-2xl bg-white dark:bg-neutral-900">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-orange-400" /> Năng lực theo Mức độ kiến thức
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">
              Tỷ lệ làm đúng các câu hỏi theo từng cấp độ tư duy từ các bài luyện đề
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.topic_performance?.map((tp: any, index: number) => (
              <div key={index} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-800 dark:text-neutral-200">{tp.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 dark:text-neutral-300">{tp.mastery}%</span>
                    <Badge variant="outline" className="text-[10px] py-0 px-1.5 dark:border-neutral-700 dark:text-neutral-300">
                      {tp.status}
                    </Badge>
                  </div>
                </div>
                <Progress value={tp.mastery} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-blue-200 dark:border-orange-500/30 bg-blue-50/40 dark:bg-orange-500/10 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-blue-900 dark:text-orange-400 flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-blue-600 dark:text-orange-400" /> Lời khuyên cá nhân hóa từ AI MathBot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-blue-800 dark:text-neutral-300">
            <p className="leading-relaxed">
              {stats.ai_advice || (stats.summary?.total_exams_done === 0
                ? 'Bạn chưa hoàn thành bài luyện đề nào trong Ngân hàng đề thi. Hãy chọn một đề thi và bắt đầu làm bài để AI phân tích năng lực toán học của bạn!'
                : `Dựa trên kết quả luyện đề trong Ngân hàng đề thi, bạn đang đạt điểm trung bình ${stats.summary?.average_score || 0}đ với tỷ lệ làm đúng ${stats.summary?.accuracy_rate || 0}%. Hãy chú ý xem lại các câu làm sai để nâng cao điểm số.`)}
            </p>
            <div className="pt-1">
              <Link href="/exams" className="text-blue-700 dark:text-orange-400 font-bold hover:underline inline-flex items-center gap-1">
                Luyện thêm đề thi mới trong Ngân hàng →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Review Dialog: Xem lại bài đã làm, câu đã chọn & đáp án đúng */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col p-6 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
          <DialogHeader className="border-b border-slate-100 dark:border-neutral-800 pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-50 leading-snug">
                  Xem lại bài làm: {selectedSubmission?.exam_title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Đối chiếu câu trả lời bạn đã chọn với đáp án chính xác của hệ thống
                </DialogDescription>
              </div>

              {selectedSubmission && (
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 text-xs font-bold px-3 py-1">
                    Điểm số: {selectedSubmission.score} / {selectedSubmission.total_score || 10}đ
                  </Badge>
                </div>
              )}
            </div>

            {/* Filter Pills: Tất cả / Chỉ câu sai / Chỉ câu đúng */}
            <div className="flex items-center gap-2 pt-3">
              <Button
                variant={filterWrongOnly === 'all' ? 'default' : 'outline'}
                size="sm"
                className="text-xs h-7 px-3 rounded-lg dark:border-neutral-700"
                onClick={() => setFilterWrongOnly('all')}
              >
                Tất cả ({allReviewQuestions.length})
              </Button>
              <Button
                variant={filterWrongOnly === 'wrong' ? 'default' : 'outline'}
                size="sm"
                className="text-xs h-7 px-3 rounded-lg text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                onClick={() => setFilterWrongOnly('wrong')}
              >
                <XCircle className="h-3 w-3 mr-1" />
                Câu sai ({allReviewQuestions.filter((q: any) => !q.is_correct).length})
              </Button>
              <Button
                variant={filterWrongOnly === 'correct' ? 'default' : 'outline'}
                size="sm"
                className="text-xs h-7 px-3 rounded-lg text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                onClick={() => setFilterWrongOnly('correct')}
              >
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Câu đúng ({allReviewQuestions.filter((q: any) => q.is_correct).length})
              </Button>
            </div>
          </DialogHeader>

          {/* Question List View */}
          <div className="flex-1 overflow-y-auto space-y-4 py-3 pr-2">
            {isLoadingReview ? (
              <div className="py-16 text-center text-xs text-slate-500">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent mb-3" />
                <p>Đang tải chi tiết các câu hỏi và đáp án...</p>
              </div>
            ) : displayedQuestions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Không có câu hỏi nào phù hợp với bộ lọc đã chọn.
              </div>
            ) : (
              displayedQuestions.map((q: any) => {
                const isCorrect = q.is_correct
                const studentAns = q.student_answer ? String(q.student_answer).trim() : ''
                const correctAns = q.correct_answer ? String(q.correct_answer).trim() : ''

                return (
                  <div
                    key={q.question_id || q.order_index}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCorrect
                        ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                        : 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40'
                    }`}
                  >
                    {/* Question Header */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs px-2.5 py-0.5 rounded-lg bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-800 dark:text-neutral-100 shadow-2xs">
                          Câu {q.order_index}
                        </span>
                        {isCorrect ? (
                          <Badge className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border-none text-[10px] gap-1 font-semibold">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> Đúng (+{q.score}đ)
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-400 border-none text-[10px] gap-1 font-semibold">
                            <XCircle className="h-3 w-3 text-rose-600 dark:text-rose-400" /> Sai (0đ)
                          </Badge>
                        )}
                      </div>

                      {/* Quick Answer Summary */}
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-600 dark:text-neutral-400">
                          Bạn chọn:{' '}
                          <b className={isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                            {studentAns || 'Chưa chọn'}
                          </b>
                        </span>
                        {!isCorrect && (
                          <span className="text-slate-600 dark:text-neutral-400">
                            | Đáp án đúng:{' '}
                            <b className="text-emerald-700 dark:text-emerald-400">{correctAns || 'N/A'}</b>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Question Content */}
                    <div className="text-xs text-slate-800 dark:text-neutral-100 font-medium leading-relaxed my-2">
                      <KaTeXRenderer content={q.content} />
                    </div>

                    {q.image_url && (
                      <div className="my-2">
                        <img
                          src={q.image_url}
                          alt={`Câu hỏi ${q.order_index}`}
                          className="max-h-52 object-contain rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 mx-auto"
                        />
                      </div>
                    )}

                    {/* Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {q.options?.map((opt: any) => {
                        const optLabel = String(opt.label).trim()
                        const isStudentChoice = studentAns.toUpperCase() === optLabel.toUpperCase()
                        const isOptionCorrect =
                          Boolean(opt.is_correct) || correctAns.toUpperCase() === optLabel.toUpperCase()

                        let containerStyle = 'bg-white dark:bg-neutral-900/90 border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200'
                        let badgeElement = null

                        if (isOptionCorrect) {
                          // Luôn tô xanh đáp án đúng
                          containerStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-500 text-emerald-950 dark:text-emerald-200 font-semibold shadow-2xs'
                          badgeElement = (
                            <Badge className="bg-emerald-600 text-white text-[9px] px-1.5 py-0 border-none shrink-0">
                              Đáp án đúng
                            </Badge>
                          )
                        } else if (isStudentChoice && !isCorrect) {
                          // Nếu học sinh chọn câu này và sai -> tô đỏ nổi bật
                          containerStyle = 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-500 text-rose-950 dark:text-rose-200 font-semibold shadow-2xs'
                          badgeElement = (
                            <Badge className="bg-rose-600 text-white text-[9px] px-1.5 py-0 border-none shrink-0">
                              Bạn đã chọn (Sai)
                            </Badge>
                          )
                        } else if (isStudentChoice && isCorrect) {
                          // Học sinh chọn đúng
                          badgeElement = (
                            <Badge className="bg-emerald-600 text-white text-[9px] px-1.5 py-0 border-none shrink-0">
                              Bạn đã chọn
                            </Badge>
                          )
                        }

                        return (
                          <div
                            key={opt.id || opt.label}
                            className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all ${containerStyle}`}
                          >
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-bold text-xs">{opt.label}.</span>
                              <span className="flex-1">
                                <KaTeXRenderer content={opt.content} />
                              </span>
                            </div>
                            {badgeElement}
                          </div>
                        )
                      })}
                    </div>

                    {/* Detailed Solution / Lời giải chi tiết */}
                    {q.solution && (
                      <div className="mt-3 p-3 bg-white dark:bg-neutral-950/70 border border-slate-200/90 dark:border-neutral-800 rounded-xl text-xs text-slate-800 dark:text-neutral-200 shadow-2xs">
                        <span className="font-bold text-blue-700 dark:text-orange-400 block mb-0.5">
                          💡 Lời giải & Phương pháp giải chi tiết:
                        </span>
                        <div className="leading-relaxed text-slate-700 dark:text-neutral-300">
                          <KaTeXRenderer content={q.solution} />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between sm:justify-between">
            <span className="text-[11px] text-slate-500 dark:text-neutral-400">
              Mẹo: Nhấn &quot;Câu sai&quot; để tập trung ôn lại những câu bạn làm chưa đúng.
            </span>
            <Button variant="outline" className="text-xs rounded-xl px-5 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={() => setReviewModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
