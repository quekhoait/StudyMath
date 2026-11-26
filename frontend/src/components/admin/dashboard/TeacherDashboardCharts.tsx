import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { BarChart3, Users, PieChart as PieChartIcon, School, Send } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from 'recharts'

interface TeacherDashboardChartsProps {
  charts: {
    performance?: any[]
    submissions?: any[]
    classes?: any[]
    assignments?: any[]
  }
  isMounted: boolean
}

export function TeacherDashboardCharts({ charts, isMounted }: TeacherDashboardChartsProps) {
  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 p-2.5 rounded-xl shadow-lg text-xs space-y-1">
          <p className="font-semibold text-slate-800 dark:text-neutral-200">{label || payload[0]?.name}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color || entry.fill }} className="font-medium">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-blue-600 dark:text-orange-500" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-neutral-50">
          Biểu đồ Thống kê Giảng dạy & Kết quả Học sinh
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Phân bố xếp loại học sinh theo kết quả bài tập */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Phân bố Xếp loại Học sinh qua Bài tập
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">
              Thống kê số lượng học sinh theo từng nhóm năng lực dựa trên điểm trung bình bài tập đã nộp
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64 w-full">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts?.performance || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#888888' }}
                      angle={-15}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#888888' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Số học sinh" radius={[6, 6, 0, 0]}>
                      {(charts?.performance || []).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Tỷ lệ Chấm bài tập */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Tiến độ Chấm bài của Giáo viên
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">
              Tỷ lệ bài nộp đã được chấm điểm so với số bài đang chờ xử lý
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2 flex flex-col items-center justify-center">
            <div className="h-64 w-full flex items-center justify-center">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts?.submissions || []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={75}
                      innerRadius={45}
                      paddingAngle={5}
                      label={({ name, value }) => (value > 0 ? `${name}: ${value}` : '')}
                    >
                      {(charts?.submissions || []).map((entry: any, index: number) => (
                        <Cell key={`pie-cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chart 3: So sánh điểm trung bình giữa các lớp học */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              <School className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              Điểm Trung bình theo Từng Lớp học
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">
              So sánh chất lượng học tập và tỷ lệ nộp bài giữa các lớp đang quản lý
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64 w-full">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts?.classes || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                    <XAxis dataKey="className" tick={{ fontSize: 11, fill: '#888888' }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#888888' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="avgScore" name="Điểm TB (/10)" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chart 4: Thống kê điểm các bài tập gần đây */}
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              <Send className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Điểm Trung bình Các Bài tập Đã giao
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-neutral-400">
              Đánh giá mức độ tiếp thu kiến thức của học sinh qua các đề bài tập gần nhất
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64 w-full">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts?.assignments || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                    <XAxis
                      dataKey="title"
                      tick={{ fontSize: 10, fill: '#888888' }}
                      angle={-15}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#888888' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="avgScore" name="Điểm TB" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="submissions" name="Lượt nộp bài" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
