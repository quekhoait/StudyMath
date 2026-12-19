'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Share2,
  BookOpen,
  Clock,
  Award,
  Search,
  FileText,
  User,
  Lock,
  ArrowRight
} from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { useHighlightParam, HIGHLIGHT_CARD_CLASS } from '@/hooks/useHighlightParam'
import { SharedExamHistory } from './SharedExamHistory'

export default function SharedExamsPage() {
  const [exams, setExams] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [search, setSearch] = useState('')
  const highlightId = useHighlightParam(!isLoading)

  const fetchSharedExams = async (nextPage = 1) => {
    try {
      setIsLoading(true)
      setLoadError(false)
      const res = await apiClient.get('/exams', {
        params: { scope: 'shared', page: nextPage, per_page: 12 }
      })
      const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
      setPage(nextPage)
      setTotal(res.data?.data?.total ?? items.length)
      setExams(prev => nextPage === 1 ? items : [...prev, ...items])
    } catch {
      setLoadError(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSharedExams()
  }, [])

  const filteredExams = exams.filter((exam) => {
    return !search || exam.title?.toLowerCase().includes(search.toLowerCase()) ||
      exam.description?.toLowerCase().includes(search.toLowerCase()) ||
      exam.author_name?.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50">Bài học được chia sẻ</h1>
            <Badge className="bg-indigo-50 dark:bg-orange-500/10 text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-orange-500/30 gap-1 text-xs font-semibold">
              <Lock className="h-3 w-3" /> Riêng tư
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Tổng hợp các đề thi, chuyên đề và bài học do giáo viên chỉ định giao riêng cho tài khoản của bạn
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-neutral-500" />
            <Input
              placeholder="Tìm kiếm đề thi riêng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 bg-white dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSharedExams()}
            disabled={isLoading}
            className="text-xs h-9 dark:border-neutral-700 dark:text-neutral-200"
          >
            Làm mới
          </Button>
        </div>
      </div>

      {/* Content */}
      {loadError && <p role="alert" className="text-sm text-rose-600">Không thể tải danh sách bài học. Hãy bấm Làm mới để thử lại.</p>}
      {isLoading && !exams.length ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 dark:border-orange-500 border-t-transparent mb-3" />
          <p className="text-xs text-slate-500 dark:text-neutral-400">Đang tải danh sách bài học được chia sẻ...</p>
        </div>
      ) : !exams.length && !loadError ? (
        <Card className="border-dashed border-2 border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none">
          <CardContent className="p-12 text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-orange-500/10 text-indigo-600 dark:text-orange-500 flex items-center justify-center mx-auto">
              <Share2 className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-100">Chưa có bài học nào được chia sẻ riêng</h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
              Khi giáo viên tạo đề thi riêng tư hoặc chuyên đề và phân quyền tới email của bạn, bài học sẽ xuất hiện tại đây.
            </p>
            <div className="pt-2">
              <Button asChild variant="outline" className="text-xs h-9 gap-1.5 dark:border-neutral-700 dark:text-neutral-200">
                <Link href="/exams">
                  <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-orange-400" /> Đến Ngân hàng đề công khai
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => (
            <Card
              key={exam.id}
              id={`highlight-item-${exam.id}`}
              className={`border shadow-sm rounded-2xl hover:shadow-md transition-all flex flex-col overflow-hidden group ${
                highlightId === exam.id
                  ? HIGHLIGHT_CARD_CLASS
                  : 'border-slate-200/90 dark:border-neutral-800 hover:border-indigo-300 dark:hover:border-orange-500/50 bg-white dark:bg-neutral-900'
              }`}
            >
              <div className="p-5 flex-1 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-indigo-50 dark:bg-neutral-800 text-indigo-700 dark:text-orange-400 border-indigo-200 dark:border-neutral-700 text-[11px] font-semibold">
                    Toán {exam.grade || 9}
                  </Badge>
                  <span className="text-[11px] text-slate-400 dark:text-neutral-500 flex items-center gap-1">
                    <User className="h-3 w-3" /> {exam.author_name || 'Thầy/Cô'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-50 group-hover:text-indigo-600 dark:group-hover:text-orange-400 transition-colors line-clamp-2">
                    {exam.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2 mt-1">
                    {exam.description || 'Chuyên đề toán học được chia sẻ riêng cho học sinh.'}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-neutral-400 pt-1 border-t border-slate-100 dark:border-neutral-800">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-500" /> {exam.duration_minutes || 45} phút
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-blue-500 dark:text-orange-400" /> {exam.questions_count ?? 0} câu hỏi
                  </span>
                  <span className="flex items-center gap-1">
                    Thang điểm: {exam.total_score || 10}đ
                  </span>
                </div>

                {exam.history?.[0]?.score != null && (
                  <p className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
                    Điểm lần gần nhất · {exam.history[0].score} / {exam.total_score}
                  </p>
                )}
                {exam.pdf_url && (
                  <div className="pt-1">
                    <a
                      href={exam.pdf_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 px-2.5 py-1 rounded-lg font-medium transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <FileText className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Xem đề PDF trực tiếp
                    </a>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 dark:bg-neutral-800/60 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap gap-2 items-center justify-between">
                <SharedExamHistory exam={exam} />
                <Button
                  asChild
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white text-xs h-8 px-4 rounded-xl gap-1 shadow-xs"
                >
                  <Link href={`/practice/${exam.id}?from=shared`}>
                    {exam.history?.length ? 'Làm lượt mới' : 'Làm bài thi'} <ArrowRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {!filteredExams.length && exams.length > 0 && <p className="text-sm">Không tìm thấy bài học phù hợp trong danh sách đã tải.</p>}
      {exams.length < total && (
        <Button variant="outline" className="mx-auto flex" disabled={isLoading} onClick={() => fetchSharedExams(page + 1)}>
          {isLoading ? 'Đang tải…' : 'Xem thêm bài học'}
        </Button>
      )}
    </div>
  )
}

