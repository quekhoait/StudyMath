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
  ExternalLink,
  Lock,
  ArrowRight
} from 'lucide-react'
import { apiClient } from '@/lib/api/client'

export default function SharedExamsPage() {
  const [exams, setExams] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchSharedExams = async () => {
    try {
      setIsLoading(true)
      const res = await apiClient.get('/exams', {
        params: { scope: 'shared' }
      })
      const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
      setExams(items)
    } catch {
      setExams([])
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bài học được chia sẻ</h1>
            <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 gap-1 text-xs font-semibold">
              <Lock className="h-3 w-3" /> Riêng tư
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tổng hợp các đề thi, chuyên đề và bài học do giáo viên chỉ định giao riêng cho tài khoản của bạn
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm kiếm đề thi riêng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 bg-white"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSharedExams}
            className="text-xs h-9"
          >
            Làm mới
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent mb-3" />
          <p className="text-xs text-slate-500">Đang tải danh sách bài học được chia sẻ...</p>
        </div>
      ) : filteredExams.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 bg-white shadow-none">
          <CardContent className="p-12 text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Share2 className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Chưa có bài học nào được chia sẻ riêng</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Khi giáo viên tạo đề thi riêng tư hoặc chuyên đề và phân quyền tới email của bạn, bài học sẽ xuất hiện tại đây.
            </p>
            <div className="pt-2">
              <Button asChild variant="outline" className="text-xs h-9 gap-1.5">
                <Link href="/exams">
                  <BookOpen className="h-3.5 w-3.5 text-blue-600" /> Đến Ngân hàng đề công khai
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
              className="border-slate-200/90 shadow-sm rounded-2xl hover:shadow-md hover:border-indigo-300 transition-all flex flex-col bg-white overflow-hidden group"
            >
              <div className="p-5 flex-1 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[11px] font-semibold">
                    Toán {exam.grade || 9}
                  </Badge>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <User className="h-3 w-3" /> {exam.author_name || 'Thầy/Cô'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                    {exam.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                    {exam.description || 'Chuyên đề toán học được chia sẻ riêng cho học sinh.'}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-500" /> {exam.duration_minutes || 45} phút
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-blue-500" /> {exam.questions_count || 10} câu hỏi
                  </span>
                  <span className="flex items-center gap-1">
                    Thang điểm: {exam.total_score || 10}đ
                  </span>
                </div>

                {exam.pdf_url && (
                  <div className="pt-1">
                    <a
                      href={exam.pdf_url}
                      target="_blank"
                      rel="noreferrer"
                      download={`${exam.title}.pdf`}
                      className="inline-flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-lg font-medium transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <FileText className="h-3.5 w-3.5 text-rose-600" /> Tải đề PDF đính kèm
                    </a>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-200 bg-white">
                  Được chia sẻ riêng
                </Badge>
                <Button
                  asChild
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 px-4 rounded-xl gap-1 shadow-xs"
                >
                  <Link href={`/practice/${exam.id}`}>
                    Làm bài thi <ArrowRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

