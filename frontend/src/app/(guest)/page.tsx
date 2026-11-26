'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Award,
  Clock,
  CheckCircle2,
  BrainCircuit,
  ArrowRight,
  TrendingUp,
  FileCheck,
} from 'lucide-react'
import { apiClient } from '@/lib/api/client'

export default function HomePage() {
  const [sampleExams, setSampleExams] = useState<any[]>([])
  const [isLoadingExams, setIsLoadingExams] = useState(true)

  useEffect(() => {
    setIsLoadingExams(true)
    apiClient.get('/exams?scope=public&per_page=4')
      .then((res) => {
        const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
        setSampleExams(items)
      })
      .catch(() => {
        setSampleExams([])
      })
      .finally(() => {
        setIsLoadingExams(false)
      })
  }, [])

  const grades = [
    {
      grade: 6,
      title: 'Toán Lớp 6',
      desc: 'Tập hợp, số tự nhiên, phân số, hình học trực quan cơ bản.',
      topicsCount: 18,
      examsCount: 'Đầy đủ',
      color: 'from-orange-500 to-amber-500',
    },
    {
      grade: 7,
      title: 'Toán Lớp 7',
      desc: 'Số hữu tỉ, số thực, góc và đường thẳng song song, tam giác bằng nhau.',
      topicsCount: 22,
      examsCount: 'Đầy đủ',
      color: 'from-amber-500 to-yellow-500',
    },
    {
      grade: 8,
      title: 'Toán Lớp 8',
      desc: 'Hằng đẳng thức, đa thức, tứ giác, định lí Thalès, tam giác đồng dạng.',
      topicsCount: 26,
      examsCount: 'Đầy đủ',
      color: 'from-orange-600 to-red-500',
    },
    {
      grade: 9,
      title: 'Toán Lớp 9',
      desc: 'Căn bậc hai, phương trình & hệ phương trình, đường tròn, ôn thi vào 10.',
      topicsCount: 30,
      examsCount: 'Trọng tâm',
      color: 'from-orange-500 to-amber-600',
      badge: 'Trọng tâm vào 10',
    },
  ]

  const features = [
    {
      icon: <BrainCircuit className="h-6 w-6 text-orange-500" />,
      title: 'Trợ lý AI giải Toán THCS',
      desc: 'Không chỉ đưa ra đáp án, AI MathBot gợi ý phương pháp giải từng bước giúp học sinh hiểu bản chất vấn đề.',
    },
    {
      icon: <BookOpen className="h-6 w-6 text-amber-500" />,
      title: 'Ngân hàng đề thi đa dạng',
      desc: 'Câu hỏi phân loại theo khối lớp, chương, chuyên đề và 4 mức độ: Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao.',
    },
    {
      icon: <Clock className="h-6 w-6 text-orange-400" />,
      title: 'Luyện thi bấm giờ thực tế',
      desc: 'Mô phỏng kỳ thi học kỳ và tuyển sinh vào 10 với hệ thống đếm giờ, lưu bài tự động và nộp bài trực tuyến.',
    },
    {
      icon: <TrendingUp className="h-6 w-6 text-amber-400" />,
      title: 'Phân tích tiến độ học tập',
      desc: 'Biểu đồ trực quan chỉ ra các mảng kiến thức còn yếu, dạng bài thường sai để đề xuất lộ trình cải thiện cá nhân hóa.',
    },
  ]

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/50 via-white to-white dark:from-neutral-900/60 dark:via-neutral-950 dark:to-neutral-950 pt-16 pb-20 md:pt-24 md:pb-28 border-b border-slate-100 dark:border-neutral-800 transition-colors">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center max-w-4xl">
         

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-neutral-50 leading-[1.15] mb-6">
            Bứt phá điểm số môn <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-orange-500 dark:to-amber-500 bg-clip-text text-transparent">Toán THCS</span> cùng Trợ lý AI
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-neutral-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Ngân hàng hàng ngàn đề thi trắc nghiệm & tự luận lớp 6, 7, 8, 9 chuẩn cấu trúc Bộ GD&ĐT. AI giải thích chi tiết từng bước, gợi ý phương pháp giải chuẩn mực.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white dark:text-neutral-50 px-8 py-6 text-sm font-semibold shadow-lg shadow-blue-500/25 dark:shadow-orange-500/20 rounded-xl transition-all">
                Bắt đầu học thử miễn phí <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="#grades" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-900 px-8 py-6 text-sm font-semibold rounded-xl transition-all">
                Xem chương trình học
              </Button>
            </Link>
          </div>

          {/* Quick stats banner */}
          <div className="mt-14 pt-8 border-t border-slate-200/60 dark:border-neutral-800/80 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto text-left">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-orange-400 flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900 dark:text-neutral-50">Lớp 6 - 9</div>
                <div className="text-xs text-slate-500 dark:text-neutral-400">Chương trình chuẩn</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-50 dark:bg-neutral-800 text-purple-600 dark:text-orange-400 flex items-center justify-center">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900 dark:text-neutral-50">AI Trợ lý</div>
                <div className="text-xs text-slate-500 dark:text-neutral-400">Giải đáp 24/7</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-neutral-800 text-emerald-600 dark:text-orange-400 flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900 dark:text-neutral-50">Thi bấm giờ</div>
                <div className="text-xs text-slate-500 dark:text-neutral-400">Chấm điểm tức thì</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-neutral-800 text-amber-600 dark:text-orange-400 flex items-center justify-center">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900 dark:text-neutral-50">Phân tích</div>
                <div className="text-xs text-slate-500 dark:text-neutral-400">Lộ trình cá nhân</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Grade Levels Section */}
      <section id="grades" className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-500 dark:border-orange-500/20 mb-2">Khối lớp THCS</Badge>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-neutral-50">Lộ trình học theo từng khối lớp</h2>
          <p className="text-slate-600 dark:text-neutral-400 text-sm mt-2">
            Hệ thống bài giảng và đề thi bám sát theo bộ sách giáo khoa mới (Kết nối tri thức, Cánh diều, Chân trời sáng tạo).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {grades.map((item) => (
            <Card key={item.grade} className="border border-slate-200 dark:border-neutral-800 hover:border-blue-400 dark:hover:border-orange-500/50 hover:shadow-lg transition-all rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 dark:text-neutral-500">THCS</span>
                  {item.badge && (
                    <Badge className="bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 text-[10px]">
                      {item.badge}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg font-bold text-slate-900 dark:text-neutral-50">{item.title}</CardTitle>
                <CardDescription className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2">
                  {item.desc}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div className="flex justify-between text-xs text-slate-500 dark:text-neutral-400 py-2 border-y border-slate-100 dark:border-neutral-800">
                  <span>{item.topicsCount} chuyên đề</span>
                  <span>{item.examsCount} đề luyện</span>
                </div>
                <Link href={`/exams?grade=${item.grade}`} className="block">
                  <Button variant="outline" className="w-full text-xs font-semibold bg-slate-50 dark:bg-neutral-800/80 border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-blue-50 dark:hover:bg-orange-500 hover:text-blue-600 dark:hover:text-white hover:border-blue-300 dark:hover:border-orange-500 transition-all">
                    Vào luyện tập
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-slate-100/60 dark:bg-neutral-900/40 py-16 border-y border-slate-200/80 dark:border-neutral-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-orange-500/10 dark:text-orange-500 dark:border-orange-500/20 mb-2">Công nghệ hiện đại</Badge>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-neutral-50">Học thông minh hơn cùng AI</h2>
            <p className="text-slate-600 dark:text-neutral-400 text-sm mt-2">
              Các tính năng tối ưu giúp nâng cao hiệu quả ôn luyện cho học sinh THCS.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feat, index) => (
              <div key={index} className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-orange-500/40 shadow-sm hover:shadow-md transition-all space-y-3">
                <div className="h-12 w-12 rounded-xl bg-slate-50 dark:bg-neutral-800 flex items-center justify-center border border-slate-100 dark:border-neutral-700/60">
                  {feat.icon}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-neutral-50">{feat.title}</h3>
                <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Exams Section */}
      <section id="exams" className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <Badge className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-orange-500/10 dark:text-orange-500 dark:border-orange-500/20 mb-2">Ngân hàng đề</Badge>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-neutral-50">Đề thi mẫu mới nhất</h2>
            <p className="text-slate-600 dark:text-neutral-400 text-sm mt-1">Trải nghiệm làm bài trực tuyến bấm giờ miễn phí</p>
          </div>
          <Link href="/exams">
            <Button variant="outline" className="gap-2 bg-white dark:bg-neutral-900 border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 hover:text-blue-600 dark:hover:text-orange-400 hover:border-slate-400 dark:hover:border-neutral-600 transition-all">
              Xem tất cả đề thi <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {sampleExams.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-2">
            <BookOpen className="h-8 w-8 mx-auto text-slate-300 dark:text-neutral-600" />
            <p className="text-xs text-slate-400 dark:text-neutral-500">
              Hệ thống đang cập nhật các bộ đề thi mẫu mới nhất từ giáo viên.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sampleExams.map((exam) => (
              <Card key={exam.id} className="border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-blue-400 dark:hover:border-orange-500/40 hover:shadow-md transition-all rounded-xl">
                <CardContent className="p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700">Toán {exam.grade || 9}</Badge>
                      <Badge variant="outline" className="text-[11px] text-slate-500 dark:text-neutral-400 border-slate-200 dark:border-neutral-700">
                        {exam.difficulty === 'easy' ? 'Dễ' : (exam.difficulty === 'hard' ? 'Khó' : 'Trung bình')}
                      </Badge>
                    </div>
                    <h4 className="font-semibold text-slate-900 dark:text-neutral-100 text-sm leading-snug">{exam.title}</h4>
                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-neutral-400">
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-blue-500 dark:text-orange-400" /> {exam.duration_minutes || 45} phút</span>
                      <span className="flex items-center gap-1"><FileCheck className="h-3.5 w-3.5 text-blue-500 dark:text-orange-400" /> {exam.questions_count || 20} câu hỏi</span>
                    </div>
                  </div>
                  <Link href={`/practice/${exam.id}`}>
                    <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-400 text-white dark:text-neutral-50 text-xs px-4 shadow-sm shadow-blue-500/20 dark:shadow-orange-500/20 font-semibold transition-all">
                      Làm bài
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* CTA Box */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800 border border-transparent dark:border-neutral-700 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-xl shadow-blue-500/20 dark:shadow-2xl">
          <div className="pointer-events-none absolute -top-12 -left-12 w-64 h-64 bg-white/10 dark:bg-orange-500/15 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -right-12 w-64 h-64 bg-cyan-400/20 dark:bg-amber-500/10 rounded-full blur-3xl" />
          <div className="max-w-2xl mx-auto space-y-4 relative">
            <h2 className="text-3xl font-extrabold sm:text-4xl text-white dark:text-neutral-50">Sẵn sàng bứt phá điểm Toán cùng MathMaster?</h2>
            <p className="text-blue-100 dark:text-neutral-400 text-sm sm:text-base">
              Đăng ký tài khoản miễn phí chỉ trong 30 giây bằng Google để bắt đầu làm bài và đồng hành cùng AI trợ lý Toán học ngay hôm nay.
            </p>
            <div className="pt-2">
              <Link href="/register">
                <Button size="lg" className="bg-white text-blue-600 hover:bg-slate-100 dark:bg-orange-500 dark:text-neutral-50 dark:hover:bg-orange-400 font-bold px-8 shadow-md dark:shadow-lg dark:shadow-orange-500/25 transition-all">
                  Đăng ký tài khoản ngay
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
