import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  BrainCircuit,
  Search,
  School,
  Filter,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'

interface StudentEvaluationTableProps {
  students: any[]
  classes: any[]
  isLoading: boolean
  selectedClass: string
  setSelectedClass: (val: string) => void
  selectedStatus: string
  setSelectedStatus: (val: string) => void
  searchQuery: string
  setSearchQuery: (val: string) => void
}

export function StudentEvaluationTable({
  students,
  classes,
  isLoading,
  selectedClass,
  setSelectedClass,
  selectedStatus,
  setSelectedStatus,
  searchQuery,
  setSearchQuery,
}: StudentEvaluationTableProps) {
  // Status Badge Helper
  const getStatusBadge = (status: string, label: string) => {
    switch (status) {
      case 'excellent':
        return (
          <Badge className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[11px] gap-1">
            <CheckCircle2 className="h-3 w-3" /> {label}
          </Badge>
        )
      case 'good':
        return (
          <Badge className="bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 text-[11px] gap-1">
            <TrendingUp className="h-3 w-3" /> {label}
          </Badge>
        )
      case 'average':
        return (
          <Badge className="bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 text-[11px]">
            {label}
          </Badge>
        )
      case 'warning':
        return (
          <Badge className="bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/40 text-[11px] font-bold gap-1 animate-pulse">
            <AlertTriangle className="h-3 w-3" /> {label}
          </Badge>
        )
      case 'no_submission':
        return (
          <Badge className="bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-500/30 text-[11px]">
            {label}
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-slate-500 dark:text-neutral-400 text-[11px]">
            {label}
          </Badge>
        )
    }
  }

  return (
    <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl overflow-hidden">
      <CardHeader className="border-b border-slate-100 dark:border-neutral-800 pb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-indigo-600 dark:text-orange-500" />
                Đánh giá Tình trạng Từng Học sinh trong Lớp học
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {students.length} học sinh
              </Badge>
            </div>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Phân tích kết quả bài tập đã giao để phát hiện sớm các học sinh có nguy cơ hổng kiến thức hoặc chưa nộp bài
            </CardDescription>
          </div>

          {/* Quick Actions / Link to classes */}
          <Link href="/admin/classes">
            <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-orange-400 gap-1">
              Quản lý lớp học & thêm học sinh <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {/* Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm tên, email học sinh..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs h-9 bg-slate-50/50 dark:bg-neutral-800/60 dark:border-neutral-700"
            />
          </div>

          {/* Class Filter */}
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger className="text-xs h-9 bg-slate-50/50 dark:bg-neutral-800/60 dark:border-neutral-700">
              <div className="flex items-center gap-1.5 truncate">
                <School className="h-3.5 w-3.5 text-slate-400" />
                <SelectValue placeholder="Chọn lớp học" />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-white dark:bg-neutral-900 dark:border-neutral-800">
              <SelectItem value="all">Tất cả các lớp học</SelectItem>
              {(classes || []).map((c: any) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name} (Khối {c.grade})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="text-xs h-9 bg-slate-50/50 dark:bg-neutral-800/60 dark:border-neutral-700">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <SelectValue placeholder="Lọc theo tình trạng" />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-white dark:bg-neutral-900 dark:border-neutral-800">
              <SelectItem value="all">Tất cả tình trạng</SelectItem>
              <SelectItem value="warning">🚨 Cần chú ý (Điểm &lt; 5 hoặc nộp ít)</SelectItem>
              <SelectItem value="no_submission">⚠️ Chưa nộp bài nào</SelectItem>
              <SelectItem value="average">📊 Trung bình (5.0 - 6.4đ)</SelectItem>
              <SelectItem value="good">👍 Khá - Tốt (6.5 - 8.4đ)</SelectItem>
              <SelectItem value="excellent">🌟 Xuất sắc (8.5 - 10đ)</SelectItem>
              <SelectItem value="no_assignment">Chưa có bài tập</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      {/* Students Table */}
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-neutral-800/50">
              <TableRow className="border-slate-100 dark:border-neutral-800 text-xs">
                <TableHead className="w-[220px]">Học sinh</TableHead>
                <TableHead className="w-[120px]">Lớp học</TableHead>
                <TableHead className="w-[180px]">Tiến độ nộp bài</TableHead>
                <TableHead className="w-[100px] text-center">Điểm TB</TableHead>
                <TableHead className="w-[110px] text-center">Bài gần nhất</TableHead>
                <TableHead className="w-[140px]">Tình trạng</TableHead>
                <TableHead className="min-w-[280px]">Nhận xét & Lời khuyên của Hệ thống</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs text-slate-400">
                    Đang tải và tính toán đánh giá học sinh...
                  </TableCell>
                </TableRow>
              ) : students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs text-slate-400">
                    Không tìm thấy học sinh nào phù hợp với bộ lọc đã chọn.
                  </TableCell>
                </TableRow>
              ) : (
                students.map((item: any, idx: number) => {
                  const isWarn = item.status === 'warning'
                  return (
                    <TableRow
                      key={idx}
                      className={`border-slate-100 dark:border-neutral-800 text-xs transition-colors ${
                        isWarn
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50/70 dark:hover:bg-rose-950/30'
                          : 'hover:bg-slate-50/60 dark:hover:bg-neutral-800/40'
                      }`}
                    >
                      {/* Student Info */}
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 rounded-lg border border-slate-200 dark:border-neutral-700">
                            <AvatarImage src={item.avatar || ''} alt={item.name} />
                            <AvatarFallback className="bg-indigo-100 dark:bg-neutral-800 text-indigo-700 dark:text-orange-400 text-xs font-bold rounded-lg">
                              {item.name ? item.name.charAt(0).toUpperCase() : 'H'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-neutral-100 truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-slate-400 dark:text-neutral-500 truncate">
                              {item.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      {/* Class */}
                      <TableCell>
                        <Badge variant="secondary" className="text-[11px] font-medium dark:bg-neutral-800 dark:text-neutral-300">
                          {item.class_name}
                        </Badge>
                      </TableCell>

                      {/* Progress */}
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
                            <span>
                              {item.submitted_count}/{item.total_assigned} bài
                            </span>
                            <span>{item.completion_rate}%</span>
                          </div>
                          <Progress
                            value={item.completion_rate}
                            className={`h-1.5 ${
                              item.completion_rate >= 80
                                ? '[&>div]:bg-emerald-500'
                                : item.completion_rate < 50
                                ? '[&>div]:bg-rose-500'
                                : '[&>div]:bg-blue-500'
                            }`}
                          />
                        </div>
                      </TableCell>

                      {/* Average Score */}
                      <TableCell className="text-center">
                        {item.submitted_count > 0 ? (
                          <span
                            className={`text-sm font-extrabold ${
                              item.avg_score >= 8.5
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.avg_score >= 6.5
                                ? 'text-blue-600 dark:text-blue-400'
                                : item.avg_score >= 5.0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {item.avg_score}đ
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-neutral-500 text-[11px]">-</span>
                        )}
                      </TableCell>

                      {/* Latest Score */}
                      <TableCell className="text-center">
                        {item.latest_score !== null && item.latest_score !== undefined ? (
                          <Badge variant="outline" className="text-[11px] font-semibold dark:border-neutral-700">
                            {item.latest_score}đ
                          </Badge>
                        ) : (
                          <span className="text-slate-400 dark:text-neutral-500 text-[11px]">-</span>
                        )}
                      </TableCell>

                      {/* Status Badge */}
                      <TableCell>
                        {getStatusBadge(item.status, item.status_label)}
                      </TableCell>

                      {/* AI / System Evaluation Advice */}
                      <TableCell>
                        <div className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-neutral-300 leading-relaxed py-1">
                          <Sparkles
                            className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                              isWarn ? 'text-rose-500' : 'text-indigo-500 dark:text-orange-400'
                            }`}
                          />
                          <span>{item.ai_evaluation}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
