'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Award, BookOpen, CheckCircle2, TrendingUp, AlertTriangle, Sparkles, BrainCircuit } from 'lucide-react'
import { apiClient } from '@/lib/api/client'

export default function StudentStatisticsPage() {
  const [stats, setStats] = useState<any>({
    summary: {
      total_exams_done: 12,
      total_questions: 240,
      correct_questions: 198,
      average_score: 8.4,
      accuracy_rate: 82.5,
    },
    topic_performance: [
      { name: 'Căn bậc hai và căn bậc ba', mastery: 88, status: 'Tốt' },
      { name: 'Hàm số bậc nhất và đồ thị', mastery: 92, status: 'Xuất sắc' },
      { name: 'Hệ phương trình bậc nhất hai ẩn', mastery: 85, status: 'Tốt' },
      { name: 'Phương trình bậc hai một ẩn', mastery: 78, status: 'Khá' },
      { name: 'Góc với đường tròn & Tứ giác nội tiếp', mastery: 64, status: 'Cần ôn thêm' },
      { name: 'Bất đẳng thức & Cực trị đại số', mastery: 55, status: 'Yếu' },
    ],
    common_errors: [
      'Quên đặt điều kiện xác định cho biểu thức dưới dấu căn',
      'Nhầm lẫn dấu khi biến đổi chuyển vế hệ phương trình',
      'Chưa xét đủ các trường hợp khi chứng minh tứ giác nội tiếp',
    ],
  })

  useEffect(() => {
    apiClient.get('/statistics/my').then((res) => {
      if (res.data?.data) {
        setStats((prev: any) => ({ ...prev, ...res.data.data }))
      }
    }).catch(() => {})
  }, [])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Báo cáo & Thống kê học tập</h1>
        <p className="text-xs text-slate-500 mt-1">
          Theo dõi tiến độ, phân tích năng lực theo từng chuyên đề và nhận gợi ý khắc phục từ AI
        </p>
      </div>

      {/* Summary Score Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-slate-200">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500">Điểm trung bình</span>
            <div className="text-2xl font-bold text-blue-600">{stats.summary?.average_score}</div>
            <span className="text-[11px] text-slate-400">Trên thang điểm 10</span>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500">Số đề hoàn thành</span>
            <div className="text-2xl font-bold text-slate-900">{stats.summary?.total_exams_done}</div>
            <span className="text-[11px] text-emerald-600 font-medium">Đạt mục tiêu tuần</span>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500">Tỷ lệ chính xác</span>
            <div className="text-2xl font-bold text-emerald-600">{stats.summary?.accuracy_rate}%</div>
            <span className="text-[11px] text-slate-400">{stats.summary?.correct_questions}/{stats.summary?.total_questions} câu đúng</span>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500">Đánh giá chung</span>
            <div className="text-xl font-bold text-purple-600">Khá Giỏi</div>
            <span className="text-[11px] text-slate-400">Top 15% khối lớp</span>
          </CardContent>
        </Card>
      </div>

      {/* Topic Mastery Progress */}
      <Card className="border-slate-200 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-900">Năng lực theo từng Chuyên đề</CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Tỷ lệ làm đúng các câu hỏi theo từng chủ đề kiến thức THCS
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {stats.topic_performance?.map((tp: any, index: number) => (
            <div key={index} className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-800">{tp.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">{tp.mastery}%</span>
                  <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                    {tp.status}
                  </Badge>
                </div>
              </div>
              <Progress value={tp.mastery} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* AI Error Analysis & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-amber-200 bg-amber-50/40 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Các dạng bài thường mắc lỗi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-amber-800">
            {stats.common_errors?.map((err: string, i: number) => (
              <div key={i} className="flex items-start gap-2 bg-white/80 p-2.5 rounded-lg border border-amber-200/60">
                <span className="font-bold text-amber-600">{i + 1}.</span>
                <span>{err}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50/40 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-blue-900 flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-blue-600" /> Lời khuyên cá nhân hóa từ AI MathBot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-blue-800">
            <p className="leading-relaxed">
              Bạn đang làm rất tốt ở phần <strong>Đại số</strong> (rút gọn căn thức, hàm số bậc nhất). Để bứt phá lên mức 9.5+, hãy dành 30 phút mỗi ngày luyện thêm dạng bài <strong>Tứ giác nội tiếp</strong> và các bài toán <strong>Bất đẳng thức Cauchy</strong>.
            </p>
            <div className="pt-1">
              <a href="/exams?grade=9" className="text-blue-700 font-bold hover:underline inline-flex items-center gap-1">
                Luyện chuyên đề hình học ngay →
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

