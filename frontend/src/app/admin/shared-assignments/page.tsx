'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Share2,
  BookOpen,
  Users,
  Search,
  Plus,
  Clock,
  Award,
  CheckCircle2,
  Trash2,
  UserPlus,
  UserCheck,
  Lock,
  Globe,
  FileCheck,
  CheckSquare,
  Sparkles,
  HelpCircle,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { ExamShareDialog } from '@/components/admin/exams/ExamShareDialog'
import { StudentSubmissionDetailDialog } from '@/components/admin/classes/StudentSubmissionDetailDialog'

export default function SharedAssignmentsPage() {
  const [sharedExams, setSharedExams] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // Share Dialog state: Thêm học sinh vào đề thi hiện tại
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [selectedExamForShare, setSelectedExamForShare] = useState<any>(null)
  const [newShareEmails, setNewShareEmails] = useState('')
  const [isSubmittingShare, setIsSubmittingShare] = useState(false)

  // New Share Dialog: Chọn đề thi từ danh sách và chia sẻ
  const [newShareModalOpen, setNewShareModalOpen] = useState(false)
  const [myExams, setMyExams] = useState<any[]>([])
  const [loadingMyExams, setLoadingMyExams] = useState(false)
  const [selectedExamIdToShare, setSelectedExamIdToShare] = useState<number | null>(null)
  const [initialEmailsToShare, setInitialEmailsToShare] = useState('')
  const [isSubmittingNewShare, setIsSubmittingNewShare] = useState(false)

  // Submission review dialog state
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [loadingSubmission, setLoadingSubmission] = useState(false)
  const [submissionDetail, setSubmissionDetail] = useState<any>(null)
  const [gradeScore, setGradeScore] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')
  const [isGrading, setIsGrading] = useState(false)

  const fetchSharedExams = async () => {
    try {
      setLoading(true)
      const res = await apiClient.get('/exams/shared-direct')
      const items = res.data?.data || []
      setSharedExams(Array.isArray(items) ? items : [])
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách đề thi đã chia sẻ.')
      setSharedExams([])
    } finally {
      setLoading(false)
    }
  }

  const fetchMyExams = async () => {
    try {
      setLoadingMyExams(true)
      const res = await apiClient.get('/exams', { params: { per_page: 100 } })
      const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
      setMyExams(items)
      if (items.length > 0 && !selectedExamIdToShare) {
        setSelectedExamIdToShare(items[0].id)
      }
    } catch {
      setMyExams([])
    } finally {
      setLoadingMyExams(false)
    }
  }

  useEffect(() => {
    fetchSharedExams()
  }, [])

  // Thống kê tổng quan
  const stats = useMemo(() => {
    let totalStudents = 0
    let totalSubmitted = 0
    let totalGraded = 0
    let scoreSum = 0

    sharedExams.forEach((exam) => {
      totalStudents += exam.total_shared || 0
      totalSubmitted += exam.submitted_count || 0
      totalGraded += exam.graded_count || 0
      if (exam.average_score) {
        scoreSum += exam.average_score
      }
    })

    const avgScore = sharedExams.length > 0 && totalGraded > 0
      ? (scoreSum / sharedExams.filter(e => e.average_score !== null).length || 0).toFixed(1)
      : '-'

    return {
      totalExams: sharedExams.length,
      totalStudents,
      totalSubmitted,
      avgScore,
    }
  }, [sharedExams])

  // Lọc danh sách đề thi
  const filteredExams = useMemo(() => {
    return sharedExams.filter((exam) => {
      // 1. Tìm kiếm theo tên đề, mô tả hoặc tên/email học sinh
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchExam =
          exam.title?.toLowerCase().includes(q) ||
          exam.description?.toLowerCase().includes(q)
        const matchStudent = exam.shared_students?.some(
          (s: any) =>
            s.email?.toLowerCase().includes(q) ||
            s.student_name?.toLowerCase().includes(q)
        )
        if (!matchExam && !matchStudent) return false
      }

      // 2. Lọc theo khối lớp
      if (gradeFilter !== 'all' && String(exam.grade) !== gradeFilter) {
        return false
      }

      // 3. Lọc theo trạng thái làm bài
      if (statusFilter === 'has_submitted' && (exam.submitted_count || 0) === 0) {
        return false
      }
      if (statusFilter === 'not_submitted' && (exam.submitted_count || 0) > 0) {
        return false
      }

      return true
    })
  }, [sharedExams, search, gradeFilter, statusFilter])

  // Mở modal thêm học sinh cho đề thi cụ thể
  const handleOpenAddStudents = (exam: any) => {
    setSelectedExamForShare({
      ...exam,
      shared_emails: (exam.shared_students || []).map((s: any) => s.email),
    })
    setNewShareEmails('')
    setShareDialogOpen(true)
  }

  // Thêm học sinh mới vào đề thi
  const handleShareWithEmails = async () => {
    if (!newShareEmails.trim() || !selectedExamForShare) {
      toast.error('Vui lòng nhập ít nhất một email học sinh.')
      return
    }

    try {
      setIsSubmittingShare(true)
      const res = await apiClient.post(`/exams/${selectedExamForShare.id}/share`, {
        shared_emails: newShareEmails,
      })
      toast.success(res.data?.message || 'Đã chia sẻ đề thi thành công!')
      setShareDialogOpen(false)
      setNewShareEmails('')
      fetchSharedExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Chia sẻ đề thi thất bại.')
    } finally {
      setIsSubmittingShare(false)
    }
  }

  // Thu hồi quyền chia sẻ của một học sinh
  const handleRemoveSharedStudent = async (examId: number, email: string) => {
    if (!confirm(`Bạn có chắc muốn thu hồi quyền truy cập đề thi của email "${email}"?`)) {
      return
    }

    try {
      const res = await apiClient.delete(`/exams/${examId}/share`, {
        data: { email },
      })
      toast.success(res.data?.message || `Đã xóa quyền của học sinh ${email}.`)
      fetchSharedExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể thu hồi quyền.')
    }
  }

  // Chia sẻ đề thi mới từ Quản lý đề thi
  const handleOpenNewShareModal = () => {
    fetchMyExams()
    setInitialEmailsToShare('')
    setNewShareModalOpen(true)
  }

  const handleSubmitNewShare = async () => {
    if (!selectedExamIdToShare) {
      toast.error('Vui lòng chọn một đề thi.')
      return
    }
    if (!initialEmailsToShare.trim()) {
      toast.error('Vui lòng nhập danh sách email học sinh.')
      return
    }

    try {
      setIsSubmittingNewShare(true)
      const res = await apiClient.post(`/exams/${selectedExamIdToShare}/share`, {
        shared_emails: initialEmailsToShare,
      })
      toast.success(res.data?.message || 'Đã chia sẻ đề thi thành công!')
      setNewShareModalOpen(false)
      setInitialEmailsToShare('')
      fetchSharedExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Chia sẻ đề thi thất bại.')
    } finally {
      setIsSubmittingNewShare(false)
    }
  }

  // Xem chi tiết bài làm của học sinh
  const handleOpenSubmissionDetail = async (submissionId: number) => {
    try {
      setLoadingSubmission(true)
      setReviewModalOpen(true)
      const res = await apiClient.get(`/submissions/${submissionId}`)
      if (res.data?.data) {
        setSubmissionDetail(res.data.data)
        setGradeScore(res.data.data.score !== null ? String(res.data.data.score) : '')
        setGradeFeedback(res.data.data.feedback || '')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải chi tiết bài làm.')
      setReviewModalOpen(false)
    } finally {
      setLoadingSubmission(false)
    }
  }

  // Lưu điểm số và nhận xét
  const handleSaveGrade = async () => {
    if (!submissionDetail) return
    const numScore = parseFloat(gradeScore)
    if (isNaN(numScore) || numScore < 0 || numScore > 10) {
      toast.error('Điểm số phải là số từ 0 đến 10.')
      return
    }

    try {
      setIsGrading(true)
      const res = await apiClient.post('/submissions/grade', {
        submission_id: submissionDetail.id,
        score: numScore,
        feedback: gradeFeedback,
      })
      toast.success(res.data?.message || 'Đã lưu điểm và nhận xét thành công!')
      setReviewModalOpen(false)
      fetchSharedExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lưu điểm thất bại.')
    } finally {
      setIsGrading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200 dark:border-purple-500/30">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50 flex items-center gap-2">
                Bài tập & Đề thi đã chia sẻ
                <Badge className="bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border-none text-xs">
                  {sharedExams.length} đề
                </Badge>
              </h1>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Theo dõi các đề thi do bạn chia sẻ trực tiếp cho từng học sinh qua email từ Quản lý đề thi
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={handleOpenNewShareModal}
          className="bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-700 text-white text-xs gap-1.5 h-9 rounded-xl shadow-xs"
        >
          <Plus className="h-4 w-4" /> Chia sẻ thêm đề thi
        </Button>
      </div>

      {/* Thẻ thống kê tổng quan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs rounded-2xl">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
              <FileCheck className="h-4 w-4 text-purple-600 dark:text-purple-400" /> Đề đã chia sẻ
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">{stats.totalExams}</div>
            <p className="text-[11px] text-slate-400 dark:text-neutral-500">Đề thi trong hệ thống</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs rounded-2xl">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-indigo-600 dark:text-orange-400" /> Lượt học sinh nhận
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-neutral-50">{stats.totalStudents}</div>
            <p className="text-[11px] text-slate-400 dark:text-neutral-500">Email được cấp quyền</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs rounded-2xl">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Đã nộp bài
            </span>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.totalSubmitted}</div>
            <p className="text-[11px] text-slate-400 dark:text-neutral-500">Bài làm đã gửi về</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs rounded-2xl">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" /> Điểm trung bình
            </span>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.avgScore}</div>
            <p className="text-[11px] text-slate-400 dark:text-neutral-500">Thang điểm 10</p>
          </CardContent>
        </Card>
      </div>

      {/* Thanh tìm kiếm & Bộ lọc */}
      <Card className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs rounded-2xl">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-neutral-500" />
              <Input
                placeholder="Tìm kiếm theo tên đề thi, email học sinh..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs h-9 rounded-xl bg-slate-50 dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Lọc khối */}
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="text-xs h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 text-slate-700 dark:text-neutral-200 outline-none"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value="6">Khối 6</option>
                <option value="7">Khối 7</option>
                <option value="8">Khối 8</option>
                <option value="9">Khối 9</option>
                <option value="10">Khối 10</option>
                <option value="11">Khối 11</option>
                <option value="12">Khối 12</option>
              </select>

              {/* Lọc trạng thái làm bài */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 text-slate-700 dark:text-neutral-200 outline-none"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="has_submitted">Đã có học sinh nộp</option>
                <option value="not_submitted">Chưa ai nộp bài</option>
              </select>

              {(search || gradeFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch('')
                    setGradeFilter('all')
                    setStatusFilter('all')
                  }}
                  className="text-xs h-9 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100"
                >
                  Xóa lọc
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danh sách các đề thi được chia sẻ */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400 dark:text-neutral-500">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-purple-600 dark:border-purple-400 border-t-transparent mb-3" />
          <p>Đang tải danh sách bài tập đã chia sẻ...</p>
        </div>
      ) : filteredExams.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200 dark:border-neutral-800 p-12 text-center bg-white dark:bg-neutral-900 rounded-2xl">
          <Share2 className="h-12 w-12 text-slate-300 dark:text-neutral-600 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-neutral-200 text-sm">
            {sharedExams.length === 0
              ? 'Chưa có đề thi nào được chia sẻ'
              : 'Không tìm thấy đề thi phù hợp với bộ lọc'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 mb-4 max-w-md mx-auto">
            {sharedExams.length === 0
              ? 'Khi bạn chia sẻ đề thi trong mục "Quản lý đề thi" tới email của học sinh, thông tin đề thi và học sinh sẽ hiển thị đầy đủ tại đây.'
              : 'Thử xóa bộ lọc tìm kiếm để xem toàn bộ danh sách.'}
          </p>
          {sharedExams.length === 0 && (
            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs rounded-xl"
              onClick={handleOpenNewShareModal}
            >
              <Plus className="h-4 w-4 mr-1.5" /> Chia sẻ đề thi đầu tiên
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          {filteredExams.map((exam) => (
            <Card
              key={exam.id}
              className="border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-2xl overflow-hidden transition-all"
            >
              {/* Exam Header */}
              <CardHeader className="bg-slate-50/80 dark:bg-neutral-950/60 border-b border-slate-200/80 dark:border-neutral-800 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-indigo-600 dark:bg-orange-600 text-white text-xs font-semibold">
                        Khối {exam.grade}
                      </Badge>

                      <Badge
                        variant="outline"
                        className="text-xs font-medium text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700"
                      >
                        {exam.type === 'test' ? 'Kiểm tra' : exam.type === 'exercise' ? 'Bài tập' : 'Ôn tập'}
                      </Badge>

                      <Badge
                        variant="secondary"
                        className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300"
                      >
                        <Clock className="h-3 w-3 mr-1 inline" />
                        {exam.duration_minutes || 45} phút
                      </Badge>

                      <Badge
                        variant="secondary"
                        className="text-xs bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300"
                      >
                        <BookOpen className="h-3 w-3 mr-1 inline" />
                        {exam.questions_count ?? (exam.exam_questions?.length || 0)} câu hỏi
                      </Badge>

                      {exam.is_public ? (
                        <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px]">
                          <Globe className="h-3 w-3 mr-1 inline" /> Công khai
                        </Badge>
                      ) : (
                        <Badge className="bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 text-[10px]">
                          <Lock className="h-3 w-3 mr-1 inline" /> Riêng tư (Chỉ học sinh được giao)
                        </Badge>
                      )}
                    </div>

                    <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-neutral-100">
                      {exam.title}
                    </CardTitle>

                    {exam.description && (
                      <CardDescription className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2">
                        {exam.description}
                      </CardDescription>
                    )}
                  </div>

                  {/* Actions for this exam */}
                  <div className="flex items-center gap-2 sm:self-start">
                    <Button
                      size="sm"
                      onClick={() => handleOpenAddStudents(exam)}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs rounded-xl h-8 gap-1.5 shadow-xs"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Thêm học sinh
                    </Button>
                  </div>
                </div>

                {/* Progress Mini Bar */}
                <div className="flex flex-wrap items-center gap-3 pt-3 mt-3 border-t border-slate-200/60 dark:border-neutral-800 text-xs">
                  <span className="text-slate-500 dark:text-neutral-400">
                    Đã chia sẻ: <b className="text-slate-900 dark:text-neutral-100">{exam.total_shared}</b> học sinh
                  </span>
                  <span className="text-slate-300 dark:text-neutral-700">•</span>
                  <span className="text-slate-500 dark:text-neutral-400">
                    Đã nộp bài:{' '}
                    <b className="text-emerald-600 dark:text-emerald-400">
                      {exam.submitted_count} / {exam.total_shared}
                    </b>
                  </span>
                  {exam.average_score !== null && (
                    <>
                      <span className="text-slate-300 dark:text-neutral-700">•</span>
                      <span className="text-slate-500 dark:text-neutral-400">
                        Điểm trung bình:{' '}
                        <b className="text-amber-600 dark:text-amber-400">{exam.average_score} / 10đ</b>
                      </span>
                    </>
                  )}
                </div>
              </CardHeader>

              {/* Shared Students Table */}
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-neutral-950/80 text-[11px]">
                    <TableRow className="border-b border-slate-200/80 dark:border-neutral-800">
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300">Học sinh được chia sẻ</TableHead>
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300">Lớp học</TableHead>
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300">Ngày chia sẻ</TableHead>
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300">Trạng thái làm bài</TableHead>
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300">Điểm số</TableHead>
                      <TableHead className="py-2.5 text-slate-600 dark:text-neutral-300 text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {exam.shared_students && exam.shared_students.length > 0 ? (
                      exam.shared_students.map((studentItem: any) => {
                        const sub = studentItem.submission
                        const hasSubmitted = sub && (sub.status === 'submitted' || sub.status === 'graded')
                        const isGraded = sub && sub.status === 'graded'

                        return (
                          <TableRow
                            key={studentItem.share_id || studentItem.email}
                            className="hover:bg-slate-50/60 dark:hover:bg-neutral-800/40 border-b border-slate-100 dark:border-neutral-800/60"
                          >
                            {/* Cột 1: Thông tin học sinh */}
                            <TableCell className="py-3">
                              <div className="flex items-center gap-2.5">
                                <Avatar className="h-8 w-8 border border-slate-200 dark:border-neutral-700">
                                  <AvatarImage src={studentItem.student_avatar} />
                                  <AvatarFallback className="text-xs bg-purple-50 dark:bg-neutral-800 text-purple-700 dark:text-neutral-300 font-bold">
                                    {studentItem.student_name?.charAt(0) || 'H'}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                                    {studentItem.student_name}
                                    {!studentItem.student_id && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] px-1 py-0 text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700"
                                      >
                                        Chưa đăng ký
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-mono block">
                                    {studentItem.email}
                                  </span>
                                </div>
                              </div>
                            </TableCell>

                            {/* Cột 2: Lớp học */}
                            <TableCell className="py-3">
                              {studentItem.classes && studentItem.classes.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {studentItem.classes.map((clsName: string) => (
                                    <Badge
                                      key={clsName}
                                      variant="secondary"
                                      className="text-[10px] bg-indigo-50 dark:bg-orange-500/10 text-indigo-700 dark:text-orange-400 border border-indigo-200 dark:border-orange-500/30"
                                    >
                                      {clsName}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-slate-400 dark:text-neutral-600 text-[11px] italic">
                                  Chưa vào lớp
                                </span>
                              )}
                            </TableCell>

                            {/* Cột 3: Ngày chia sẻ */}
                            <TableCell className="py-3 text-[11px] text-slate-500 dark:text-neutral-400">
                              {studentItem.shared_at || '-'}
                            </TableCell>

                            {/* Cột 4: Trạng thái làm bài */}
                            <TableCell className="py-3">
                              {isGraded ? (
                                <Badge className="bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-[10px]">
                                  ● Đã chấm điểm
                                </Badge>
                              ) : hasSubmitted ? (
                                <Badge className="bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 text-[10px]">
                                  ● Đã nộp bài
                                </Badge>
                              ) : sub && sub.status === 'in_progress' ? (
                                <Badge className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 text-[10px]">
                                  ◌ Đang làm dở
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700 text-[10px]"
                                >
                                  ○ Chưa làm
                                </Badge>
                              )}
                            </TableCell>

                            {/* Cột 5: Điểm số */}
                            <TableCell className="py-3 font-bold">
                              {isGraded && sub.score !== null ? (
                                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                                  {sub.score} / 10đ
                                </span>
                              ) : hasSubmitted && sub.score !== null ? (
                                <span className="text-indigo-600 dark:text-orange-400 text-[11px] bg-indigo-50 dark:bg-orange-500/10 px-2 py-0.5 rounded border border-indigo-100 dark:border-orange-500/30 font-medium">
                                  Máy chấm: {sub.score}đ
                                </span>
                              ) : (
                                <span className="text-slate-400 dark:text-neutral-600 font-normal">-</span>
                              )}
                            </TableCell>

                            {/* Cột 6: Hành động */}
                            <TableCell className="py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {sub?.id && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenSubmissionDetail(sub.id)}
                                    className="bg-indigo-50 hover:bg-indigo-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-indigo-700 dark:text-neutral-200 text-xs h-7 px-2.5 rounded-lg border border-indigo-200 dark:border-neutral-700"
                                  >
                                    <CheckSquare className="h-3.5 w-3.5 mr-1" />
                                    {isGraded ? 'Xem bài' : 'Chấm điểm'}
                                  </Button>
                                )}

                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleRemoveSharedStudent(exam.id, studentItem.email)}
                                  className="h-7 px-2 text-xs text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg"
                                  title="Gỡ quyền chia sẻ của học sinh này"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-6 text-slate-400 dark:text-neutral-500 text-xs">
                          Chưa có học sinh nào được chia sẻ đề thi này.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal 1: Chia sẻ thêm học sinh vào đề thi hiện tại */}
      <ExamShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        exam={selectedExamForShare}
        newShareEmails={newShareEmails}
        setNewShareEmails={setNewShareEmails}
        isSubmitting={isSubmittingShare}
        onShare={handleShareWithEmails}
        onRemoveSharedEmail={(email) => {
          if (selectedExamForShare) {
            handleRemoveSharedStudent(selectedExamForShare.id, email)
          }
        }}
      />

      {/* Modal 2: Chọn đề thi từ danh sách và chia sẻ mới */}
      <Dialog open={newShareModalOpen} onOpenChange={setNewShareModalOpen}>
        <DialogContent className="max-w-md bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
              <Share2 className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Chia sẻ đề thi cho học sinh
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400">
              Chọn một đề thi từ danh sách đề thi của bạn và nhập email các học sinh được quyền làm bài
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
                Chọn đề thi muốn chia sẻ (*):
              </label>
              {loadingMyExams ? (
                <div className="text-xs text-slate-400 py-2">Đang tải danh sách đề thi...</div>
              ) : myExams.length === 0 ? (
                <p className="text-xs text-rose-500">
                  Bạn chưa có đề thi nào trong Quản lý đề thi. Hãy tạo đề trước khi chia sẻ.
                </p>
              ) : (
                <select
                  value={selectedExamIdToShare || ''}
                  onChange={(e) => setSelectedExamIdToShare(Number(e.target.value))}
                  className="w-full text-xs h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-slate-800 dark:text-neutral-100 outline-none"
                >
                  {myExams.map((e) => (
                    <option key={e.id} value={e.id}>
                      [Khối {e.grade}] {e.title} ({e.duration_minutes || 45}p)
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
                Nhập danh sách email học sinh (*):
              </label>
              <Input
                placeholder="an.nguyen@gmail.com, student2@mathmaster.vn..."
                value={initialEmailsToShare}
                onChange={(e) => setInitialEmailsToShare(e.target.value)}
                className="text-xs h-9 font-mono rounded-xl bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
              />
              <p className="text-[10px] text-slate-400 dark:text-neutral-500">
                Có thể nhập nhiều email, phân tách bằng dấu phẩy (,) hoặc chấm phẩy (;)
              </p>
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100 dark:border-neutral-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNewShareModalOpen(false)}
              className="text-xs rounded-xl dark:border-neutral-700 dark:text-neutral-200"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              disabled={isSubmittingNewShare || !selectedExamIdToShare}
              onClick={handleSubmitNewShare}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 rounded-xl shadow-xs"
            >
              <Share2 className="h-3.5 w-3.5" />
              {isSubmittingNewShare ? 'Đang chia sẻ...' : 'Xác nhận chia sẻ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal 3: Xem và chấm bài làm của học sinh */}
      <StudentSubmissionDetailDialog
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        loadingSubmission={loadingSubmission}
        submissionDetail={submissionDetail}
        gradeScore={gradeScore}
        setGradeScore={setGradeScore}
        gradeFeedback={gradeFeedback}
        setGradeFeedback={setGradeFeedback}
        isGrading={isGrading}
        onSaveGrade={handleSaveGrade}
      />
    </div>
  )
}
