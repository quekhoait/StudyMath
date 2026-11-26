'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Send, FileCheck, AlertTriangle } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { TeacherMetricCards } from '@/components/admin/dashboard/TeacherMetricCards'
import { TeacherDashboardCharts } from '@/components/admin/dashboard/TeacherDashboardCharts'
import { StudentEvaluationTable } from '@/components/admin/dashboard/StudentEvaluationTable'

export default function TeacherAdminDashboardPage() {
  const [stats, setStats] = useState<any>({
    stats: {
      total_exams_created: 0,
      total_assignments_assigned: 0,
      total_students: 0,
      total_classes: 0,
      pending_grading: 0,
    },
    classes: [],
    student_evaluations: [],
    charts: {
      performance: [],
      submissions: [],
      classes: [],
      assignments: [],
    },
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isMounted, setIsMounted] = useState(false)

  // Filters for student evaluations
  const [selectedClass, setSelectedClass] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  useEffect(() => {
    setIsMounted(true)
    setIsLoading(true)
    apiClient
      .get('/statistics/overview')
      .then((res) => {
        if (res.data?.data) {
          setStats(res.data.data)
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  // Filtered students
  const filteredStudents = useMemo(() => {
    const list: any[] = stats.student_evaluations || []
    return list.filter((item) => {
      // Class filter
      if (selectedClass !== 'all') {
        if (String(item.class_id) !== selectedClass) return false
      }
      // Status filter
      if (selectedStatus !== 'all') {
        if (item.status !== selectedStatus) return false
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchName = item.name?.toLowerCase().includes(q)
        const matchEmail = item.email?.toLowerCase().includes(q)
        const matchClass = item.class_name?.toLowerCase().includes(q)
        if (!matchName && !matchEmail && !matchClass) return false
      }
      return true
    })
  }, [stats.student_evaluations, selectedClass, selectedStatus, searchQuery])

  // Count warning students
  const warningStudentsCount = useMemo(() => {
    return (stats.student_evaluations || []).filter((s: any) => s.status === 'warning').length
  }, [stats.student_evaluations])

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge className="bg-blue-50 text-blue-700 dark:bg-orange-500/10 dark:text-orange-400 border-blue-200 dark:border-orange-500/20 text-xs">
              Dành cho Giáo viên & Quản trị
            </Badge>
            {warningStudentsCount > 0 && (
              <Badge className="bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 text-xs gap-1">
                <AlertTriangle className="h-3 w-3" /> Có {warningStudentsCount} học sinh cần chú ý
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-neutral-50 mt-1">
            Tổng quan Giảng dạy & Theo dõi Học sinh
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 mt-1">
            Thống kê tiến độ đề thi, bài tập và đánh giá năng lực của từng học sinh trong lớp học
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/assignments">
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-orange-500 dark:to-orange-600 hover:from-blue-700 hover:to-indigo-700 dark:hover:from-orange-600 dark:hover:to-orange-700 text-white text-xs gap-1.5 shadow-sm rounded-xl">
              <Send className="h-3.5 w-3.5" /> Giao bài tập mới
            </Button>
          </Link>
          <Link href="/admin/exams">
            <Button
              variant="outline"
              className="border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 text-xs gap-1.5 rounded-xl"
            >
              <FileCheck className="h-3.5 w-3.5" /> Quản lý đề thi
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 Core Teacher Metric Cards */}
      <TeacherMetricCards stats={stats.stats} />

      {/* Charts Section: Vẽ biểu đồ thống kê */}
      <TeacherDashboardCharts charts={stats.charts} isMounted={isMounted} />

      {/* Main Feature: Đánh giá tình trạng của mỗi học sinh trong lớp học */}
      <StudentEvaluationTable
        students={filteredStudents}
        classes={stats.classes}
        isLoading={isLoading}
        selectedClass={selectedClass}
        setSelectedClass={setSelectedClass}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
    </div>
  )
}
