import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { FileCheck, Send, Users, School, Clock } from 'lucide-react'

interface TeacherMetricCardsProps {
  stats: {
    total_exams_created?: number
    total_assignments_assigned?: number
    total_students?: number
    total_classes?: number
    pending_grading?: number
  }
}

export function TeacherMetricCards({ stats }: TeacherMetricCardsProps) {
  const teacherCards = [
    {
      label: 'Tổng số đề đã tạo',
      value: stats?.total_exams_created || 0,
      icon: FileCheck,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-50 dark:bg-indigo-500/10',
      link: '/admin/exams',
      hint: 'Đề trong Quản lý đề thi',
    },
    {
      label: 'Đề đã giao cho học sinh',
      value: stats?.total_assignments_assigned || 0,
      icon: Send,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-500/10',
      link: '/admin/assignments',
      hint: 'Bài tập giao theo lớp',
    },
    {
      label: 'Số lượng học sinh',
      value: stats?.total_students || 0,
      icon: Users,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-500/10',
      link: '/admin/classes',
      hint: 'Học sinh tham gia lớp',
    },
    {
      label: 'Số lượng lớp học',
      value: stats?.total_classes || 0,
      icon: School,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-50 dark:bg-purple-500/10',
      link: '/admin/classes',
      hint: 'Lớp học đang quản lý',
    },
    {
      label: 'Số bài cần chấm',
      value: stats?.pending_grading || 0,
      icon: Clock,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-500/10',
      link: '/admin/assignments',
      highlight: (stats?.pending_grading || 0) > 0,
      hint: 'Bài nộp chờ giáo viên chấm',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {teacherCards.map((c, i) => {
        const Icon = c.icon
        return (
          <Link key={i} href={c.link}>
            <Card
              className={`border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-md transition-all rounded-2xl cursor-pointer ${
                c.highlight
                  ? 'border-amber-400 dark:border-amber-500/50 bg-amber-50/30 dark:bg-amber-500/5 shadow-amber-500/10'
                  : ''
              }`}
            >
              <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium leading-tight line-clamp-2">
                    {c.label}
                  </span>
                  <div className={`h-9 w-9 rounded-xl ${c.bg} ${c.color} flex items-center justify-center shrink-0`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-neutral-50">
                    {c.value}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-neutral-500 mt-1">
                    <span className="truncate">{c.hint}</span>
                    {c.highlight && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase shrink-0">
                        Cần chấm
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
