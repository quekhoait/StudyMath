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

export default function HomePage() {
  const grades = [
    {
      grade: 6,
      title: 'Toán Lớp 6',
      desc: 'Tập hợp, số tự nhiên, phân số, hình học trực quan cơ bản.',
      topicsCount: 18,
      examsCount: 45,
      color: 'from-orange-500 to-amber-500',
    },
    {
      grade: 7,
      title: 'Toán Lớp 7',
      desc: 'Số hữu tỉ, số thực, góc và đường thẳng song song, tam giác bằng nhau.',
      topicsCount: 22,
      examsCount: 52,
      color: 'from-amber-500 to-yellow-500',
    },
    {
      grade: 8,
      title: 'Toán Lớp 8',
      desc: 'Hằng đẳng thức, đa thức, tứ giác, định lí Thalès, tam giác đồng dạng.',
      topicsCount: 26,
      examsCount: 60,
      color: 'from-orange-600 to-red-500',
    },
    {
      grade: 9,
      title: 'Toán Lớp 9',
      desc: 'Căn bậc hai, phương trình & hệ phương trình, đường tròn, ôn thi vào 10.',
      topicsCount: 30,
      examsCount: 85,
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
      desc: 'Hàng ngàn câu hỏi phân loại theo khối lớp, chương, chuyên đề và 4 mức độ: Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao.',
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

  const sampleExams = [
    {
      id: 1,
      title: 'Đề thi giữa học kỳ I môn Toán 6 - Đề số 01',
      grade: 6,
      duration: 60,
      questions: 25,
      difficulty: 'Trung bình',
    },
    {
      id: 2,
      title: 'Chuyên đề: Tam giác bằng nhau - Toán 7 nâng cao',
      grade: 7,
      duration: 45,
      questions: 20,
      difficulty: 'Khó',
    },
    {
      id: 3,
      title: 'Kiểm tra 1 tiết: Hằng đẳng thức đáng nhớ - Toán 8',
      grade: 8,
      duration: 45,
      questions: 15,
      difficulty: 'Trung bình',
    },
    {
      id: 4,
      title: 'Đề khảo sát chất lượng tuyển sinh vào lớp 10 - Đề chuẩn cấu trúc',
      grade: 9,
      duration: 90,
      questions: 30,
      difficulty: 'Vận dụng cao',
    },
  ]

  return (
    <div className="flex flex-col gap-20 pb-20 bg-white dark:bg-neutral-950 text-slate-900 dark:text-neutral-50 relative overflow-hidden transition-colors">
      {/* Background Subtle Glow Effects */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[450px] h-[450px] rounded-full bg-blue-500/10 dark:bg-orange-500/10 blur-3xl opacity-70" />
      <div className="pointer-events-none absolute top-20 -right-24 w-[500px] h-[500px] rounded-full bg-indigo-500/10 dark:bg-orange-600/10 blur-3xl opacity-60" />
      <div className="pointer-events-none absolute top-1/2 left-1/3 w-80 h-80 rounded-full bg-purple-500/5 dark:bg-amber-500/5 blur-3xl opacity-50" />
      <div className="pointer-events-none absolute bottom-1/4 -right-20 w-96 h-96 rounded-full bg-blue-500/10 dark:bg-orange-500/10 blur-3xl opacity-50" />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 lg:pt-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 text-center lg:text-left">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-neutral-50 leading-tight">
                Làm chủ môn Toán cùng{' '}
                <span className="text-blue-600 dark:text-orange-500">
                  MathMaster AI
                </span>
              </h1>

              <p className="text-lg text-slate-600 dark:text-neutral-400 max-w-xl mx-auto lg:mx-0">
                Luyện tập hàng nghìn câu hỏi chuẩn chương trình mới lớp 6, 7, 8, 9. Nhận hướng dẫn từng bước từ gia sư AI thông minh và tự tin bứt phá điểm số trong các kỳ thi.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-700 dark:bg-orange-500 dark:hover:bg-orange-400 text-white dark:text-neutral-50 shadow-lg shadow-blue-500/20 dark:shadow-orange-500/20 font-semibold gap-2 h-12 px-6 transition-all">
                    Bắt đầu miễn phí <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="#exams" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full h-12 px-6 bg-white dark:bg-neutral-900 border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 hover:text-blue-600 dark:hover:text-orange-400 hover:border-slate-400 dark:hover:border-neutral-600 transition-all">
                    Làm thử đề thi mẫu
                  </Button>
                </Link>
              </div>

              {/* Stats pill */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-200 dark:border-neutral-800 max-w-md mx-auto lg:mx-0">
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">5.000+</div>
                  <div className="text-xs text-slate-500 dark:text-neutral-400">Câu hỏi phân loại</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">300+</div>
                  <div className="text-xs text-slate-500 dark:text-neutral-400">Đề thi chọn lọc</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">24/7</div>
                  <div className="text-xs text-slate-500 dark:text-neutral-400">Gia sư AI đồng hành</div>
                </div>
              </div>
            </div>

            {/* Hero Visual Card - Interactive Card MathBot */}
            <div className="relative mx-auto lg:mr-0 max-w-lg w-full">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 via-indigo-500/10 to-blue-600/20 dark:from-orange-500/20 dark:via-amber-500/10 dark:to-orange-600/20 rounded-3xl blur-2xl opacity-75"></div>
              <Card className="relative bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xl rounded-2xl overflow-hidden transition-colors">
                <div className="bg-slate-900 dark:bg-neutral-900 px-5 py-3.5 flex items-center justify-between border-b border-slate-800 dark:border-neutral-800 text-white dark:text-neutral-50">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-blue-400 dark:text-orange-500" />
                    <span className="text-sm font-semibold tracking-wide text-white dark:text-neutral-50">Trợ lý MathBot AI</span>
                  </div>
                  <Badge variant="outline" className="text-blue-400 dark:text-orange-500 border-blue-400/30 dark:border-orange-500/30 bg-blue-500/10 dark:bg-orange-500/10 text-[10px] uppercase font-medium">
                    Đang trực tuyến
                  </Badge>
                </div>
                <CardContent className="p-6 space-y-4 bg-white dark:bg-neutral-900">
                  <div className="bg-slate-50 dark:bg-neutral-800/80 p-4 rounded-xl border border-slate-200/80 dark:border-neutral-700/60 text-sm">
                    <p className="font-semibold text-slate-900 dark:text-neutral-100 mb-1">Học sinh hỏi:</p>
                    <p className="text-slate-700 dark:text-neutral-300">
                      Cho tam giác ABC vuông tại A có AB = 6cm, AC = 8cm. Tính độ dài cạnh huyền BC và diện tích tam giác?
                    </p>
                  </div>
                  <div className="bg-blue-50/70 dark:bg-neutral-900 p-4 rounded-xl border border-blue-100 dark:border-orange-500/30 text-sm space-y-2">
                    <div className="flex items-center gap-1.5 text-blue-700 dark:text-orange-500 font-semibold">
                      <Sparkles className="h-4 w-4 text-blue-600 dark:text-orange-400" />
                      MathBot hướng dẫn:
                    </div>
                    <p className="text-slate-700 dark:text-neutral-300 text-xs leading-relaxed">
                      Áp dụng định lý Pythagore trong tam giác vuông ABC:
                    </p>
                    <div className="bg-white dark:bg-neutral-950 p-2.5 rounded-lg border border-blue-100 dark:border-neutral-800 font-mono text-center text-xs text-blue-900 dark:text-orange-400 font-semibold">
                      BC² = AB² + AC² = 6² + 8² = 100 ⟹ BC = 10 (cm)
                    </div>
                    <p className="text-slate-700 dark:text-neutral-300 text-xs">
                      Diện tích tam giác: S = 1/2 · AB · AC = 1/2 · 6 · 8 = 24 (cm²)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Grades Section */}
      <section id="grades" className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-orange-500/10 dark:text-orange-500 dark:border-orange-500/20 mb-2">Chương trình học</Badge>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-neutral-50">Đầy đủ 4 khối lớp cấp THCS</h2>
          <p className="text-slate-600 dark:text-neutral-400 text-sm mt-2">
            Được thiết kế bám sát chương trình sách giáo khoa mới (Cánh Diều, Kết Nối Tri Thức, Chân Trời Sáng Tạo).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {grades.map((item) => (
            <Card key={item.grade} className="border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-blue-300 dark:hover:border-orange-500/50 hover:shadow-lg transition-all duration-300 rounded-2xl flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-center mb-2">
                  <div className={`h-10 w-10 rounded-xl bg-gradient-to-tr ${item.color} flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
                    {item.grade}
                  </div>
                  {item.badge && (
                    <Badge className="bg-rose-50 text-rose-600 border-rose-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20 text-[10px]">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sampleExams.map((exam) => (
            <Card key={exam.id} className="border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-blue-400 dark:hover:border-orange-500/40 hover:shadow-md transition-all rounded-xl">
              <CardContent className="p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700">Toán {exam.grade}</Badge>
                    <Badge variant="outline" className="text-[11px] text-slate-500 dark:text-neutral-400 border-slate-200 dark:border-neutral-700">{exam.difficulty}</Badge>
                  </div>
                  <h4 className="font-semibold text-slate-900 dark:text-neutral-100 text-sm leading-snug">{exam.title}</h4>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-neutral-400">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-blue-500 dark:text-orange-400" /> {exam.duration} phút</span>
                    <span className="flex items-center gap-1"><FileCheck className="h-3.5 w-3.5 text-blue-500 dark:text-orange-400" /> {exam.questions} câu hỏi</span>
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

