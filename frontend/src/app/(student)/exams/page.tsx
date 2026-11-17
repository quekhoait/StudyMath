'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, Clock, Award, BookOpen, Filter, FileText, CheckCircle2 } from 'lucide-react'
import { apiClient } from '@/lib/api/client'

export default function ExamsPage() {
  const [grade, setGrade] = useState<string>('all')
  const [difficulty, setDifficulty] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [exams, setExams] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const defaultMockExams = [
    {
      id: 1,
      title: 'Đề kiểm tra giữa học kỳ 1 môn Toán 6 - Mã đề 101',
      grade: 6,
      duration_minutes: 60,
      total_score: 10,
      difficulty: 'medium',
      questions_count: 20,
    },
    {
      id: 2,
      title: 'Chuyên đề số học: Số nguyên tố và hợp số - Toán 6',
      grade: 6,
      duration_minutes: 45,
      total_score: 10,
      difficulty: 'easy',
      questions_count: 15,
    },
    {
      id: 3,
      title: 'Kiểm tra 1 tiết: Số hữu tỉ và số thực - Toán 7',
      grade: 7,
      duration_minutes: 45,
      total_score: 10,
      difficulty: 'medium',
      questions_count: 20,
    },
    {
      id: 4,
      title: 'Đề thi cuối học kỳ 1 môn Toán 8 - Đề số 02',
      grade: 8,
      duration_minutes: 90,
      total_score: 10,
      difficulty: 'hard',
      questions_count: 25,
    },
    {
      id: 5,
      title: 'Khảo sát chất lượng vào lớp 10 môn Toán - Đề chuẩn cấu trúc Sở GD&ĐT',
      grade: 9,
      duration_minutes: 120,
      total_score: 10,
      difficulty: 'very_hard',
      questions_count: 30,
    },
    {
      id: 6,
      title: 'Chuyên đề ôn thi vào 10: Rút gọn biểu thức chứa căn bậc hai',
      grade: 9,
      duration_minutes: 60,
      total_score: 10,
      difficulty: 'medium',
      questions_count: 20,
    },
  ]

  const fetchExams = async () => {
    try {
      setIsLoading(true)
      const params: any = { scope: 'public' }
      if (grade !== 'all') params.grade = grade
      if (difficulty !== 'all') params.difficulty = difficulty
      if (search) params.search = search

      const res = await apiClient.get('/exams', { params })
      const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
      if (items.length > 0) {
        setExams(items)
      } else {
        setExams(defaultMockExams)
      }
    } catch {
      setExams(defaultMockExams)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchExams()
  }, [grade, difficulty])

  const filteredExams = exams.filter((exam) => {
    const matchGrade = grade === 'all' || String(exam.grade) === grade
    const matchDiff = difficulty === 'all' || exam.difficulty === difficulty
    const matchSearch = !search || exam.title.toLowerCase().includes(search.toLowerCase())
    return matchGrade && matchDiff && matchSearch
  })

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'easy':
        return <Badge className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30">Dễ</Badge>
      case 'medium':
        return <Badge className="bg-blue-50 dark:bg-orange-500/10 text-blue-600 dark:text-orange-400 border-blue-200 dark:border-orange-500/30">Trung bình</Badge>
      case 'hard':
        return <Badge className="bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30">Khó</Badge>
      case 'very_hard':
        return <Badge className="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30">Vận dụng cao</Badge>
      default:
        return <Badge variant="outline" className="dark:border-neutral-700 dark:text-neutral-300">Tiêu chuẩn</Badge>
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50">Ngân hàng Đề thi</h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Chọn lớp học và bắt đầu luyện thi trực tuyến có bấm giờ
          </p>
        </div>
      </div>

      {/* Grade Selector Tabs */}
      <Tabs defaultValue="all" onValueChange={setGrade} className="w-full">
        <TabsList className="bg-slate-100 dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-1 rounded-xl">
          <TabsTrigger value="all" className="text-xs rounded-lg dark:data-[state=active]:bg-neutral-800 dark:data-[state=active]:text-orange-400">Tất cả các lớp</TabsTrigger>
          <TabsTrigger value="6" className="text-xs rounded-lg dark:data-[state=active]:bg-neutral-800 dark:data-[state=active]:text-orange-400">Lớp 6</TabsTrigger>
          <TabsTrigger value="7" className="text-xs rounded-lg dark:data-[state=active]:bg-neutral-800 dark:data-[state=active]:text-orange-400">Lớp 7</TabsTrigger>
          <TabsTrigger value="8" className="text-xs rounded-lg dark:data-[state=active]:bg-neutral-800 dark:data-[state=active]:text-orange-400">Lớp 8</TabsTrigger>
          <TabsTrigger value="9" className="text-xs rounded-lg dark:data-[state=active]:bg-neutral-800 dark:data-[state=active]:text-orange-400">Lớp 9 (Luyện thi vào 10)</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-neutral-500" />
          <Input
            placeholder="Tìm kiếm theo tên đề thi, chuyên đề..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs h-10 bg-white dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100"
          />
        </div>

        <Select value={difficulty} onValueChange={setDifficulty}>
          <SelectTrigger className="w-full sm:w-44 text-xs h-10 bg-white dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
            <SelectValue placeholder="Độ khó" />
          </SelectTrigger>
          <SelectContent className="bg-white dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
            <SelectItem value="all">Tất cả mức độ</SelectItem>
            <SelectItem value="easy">Dễ (Nhận biết)</SelectItem>
            <SelectItem value="medium">Trung bình (Thông hiểu)</SelectItem>
            <SelectItem value="hard">Khó (Vận dụng)</SelectItem>
            <SelectItem value="very_hard">Vận dụng cao</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Exams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredExams.map((exam) => (
          <Card key={exam.id} className="border-slate-200 dark:border-neutral-800 hover:border-blue-400 dark:hover:border-orange-500/50 hover:shadow-md transition-all rounded-2xl flex flex-col justify-between overflow-hidden bg-white dark:bg-neutral-900">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between mb-2">
                <Badge variant="secondary" className="text-[11px] font-bold dark:bg-neutral-800 dark:text-neutral-200">Toán {exam.grade || 9}</Badge>
                <div className="flex items-center gap-1.5">
                  <Badge className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px] gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Đã kiểm duyệt
                  </Badge>
                  {getDifficultyBadge(exam.difficulty)}
                </div>
              </div>
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50 leading-snug line-clamp-2">
                {exam.title}
              </CardTitle>
              {exam.author_name && (
                <p className="text-[11px] text-slate-400 dark:text-neutral-500 mt-0.5">Tác giả: {exam.author_name}</p>
              )}
            </CardHeader>

            <CardContent className="pt-0 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400 py-2 border-y border-slate-100 dark:border-neutral-800">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" /> {exam.duration_minutes || 45} phút
                </span>
                <span className="flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" /> {exam.questions_count || 20} câu
                </span>
                <span className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" /> Thang {exam.total_score || 10}đ
                </span>
              </div>

              {exam.pdf_url && (
                <div className="pt-0.5">
                  <a
                    href={exam.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 px-2.5 py-1 rounded-lg font-medium transition-colors w-full justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <FileText className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Xem đề PDF trực tiếp
                  </a>
                </div>
              )}

              <Link href={`/practice/${exam.id}`} className="block">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white text-xs h-9 font-medium rounded-xl">
                  Bắt đầu làm bài
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

