'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { CheckSquare, Search } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { AssignmentCard } from '@/components/admin/assignments/AssignmentCard'
import { AssignmentStudentsProgressDialog } from '@/components/admin/assignments/AssignmentStudentsProgressDialog'
import { AssignmentGradingDialog } from '@/components/admin/assignments/AssignmentGradingDialog'
import { ImagePreviewDialog } from '@/components/admin/assignments/ImagePreviewDialog'
import { useHighlightParam } from '@/hooks/useHighlightParam'

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const highlightId = useHighlightParam(!loading)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'class' | 'private'>('all')

  // Modal 1: Danh sách học sinh của bài tập (khi là lớp hoặc nhiều học sinh)
  const [classModalOpen, setClassModalOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null)

  // Modal 2: Chấm bài chi tiết cho 1 học sinh
  const [gradingModalOpen, setGradingModalOpen] = useState(false)
  const [submissionLoading, setSubmissionLoading] = useState(false)
  const [submissionDetail, setSubmissionDetail] = useState<any>(null)
  const [gradeScore, setGradeScore] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')
  const [isSavingGrade, setIsSavingGrade] = useState(false)

  // Modal xem ảnh to
  const [previewImage, setPreviewImage] = useState<string | null>(null)

  const fetchAssignments = async () => {
    try {
      setLoading(true)
      const res = await apiClient.get('/assignments', { params: { view: 'cards' } })
      if (Array.isArray(res.data?.data)) {
        setAssignments(res.data.data)
      }
    } catch {
      toast.error('Không thể tải danh sách bài tập.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssignments()
  }, [])

  // Xóa bài tập
  const handleDeleteAssignment = async (item: any) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa bài tập "${item.title}"?`)) return

    try {
      await apiClient.delete(`/assignments/${item.id}`)
      setAssignments((prev) => prev.filter((a) => a.id !== item.id))
      toast.success('Đã xóa bài tập thành công.')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa bài tập thất bại.')
    }
  }

  // Mở modal chấm bài chi tiết
  const openGradingDetail = async (submissionId: number) => {
    try {
      setSubmissionLoading(true)
      setGradingModalOpen(true)
      const res = await apiClient.get(`/submissions/${submissionId}`)
      const data = res.data?.data
      setSubmissionDetail(data)
      setGradeScore(data?.score !== null && data?.score !== undefined ? String(data.score) : '8.5')
      setGradeFeedback(data?.feedback || 'Bài làm tốt, các bước giải rõ ràng, lập luận chặt chẽ.')
    } catch {
      toast.error('Không thể tải chi tiết bài nộp của học sinh.')
      setGradingModalOpen(false)
    } finally {
      setSubmissionLoading(false)
    }
  }

  // Xử lý khi nhấn nút "Chấm bài" ở card bài tập
  const handleGradingClick = (assignment: any) => {
    if (assignment.is_class) {
      // 1. Nếu là bài giao cho cả lớp: Hiển thị list học sinh
      setSelectedAssignment(assignment)
      setClassModalOpen(true)
    } else {
      // 2. Nếu là giao riêng cho học sinh
      const students = assignment.target_students || []
      if (students.length === 1) {
        const student = students[0]
        if (student.has_submitted && student.submission_id) {
          // Vào xem bài và chấm luôn!
          openGradingDetail(student.submission_id)
        } else {
          toast.info(`Học sinh "${student.name}" chưa nộp bài tập này.`)
        }
      } else if (students.length > 1) {
        // Giao riêng cho nhiều bạn cụ thể: Hiển thị list học sinh để chọn
        setSelectedAssignment(assignment)
        setClassModalOpen(true)
      } else {
        toast.info('Chưa có học sinh nào nộp bài tập này.')
      }
    }
  }

  // Lưu điểm & nhận xét
  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!gradeScore || isNaN(Number(gradeScore))) {
      toast.error('Vui lòng nhập điểm số hợp lệ từ 0 đến 10!')
      return
    }

    const numScore = Number(gradeScore)
    if (numScore < 0 || numScore > 10) {
      toast.error('Điểm số phải nằm trong khoảng từ 0 đến 10!')
      return
    }

    try {
      setIsSavingGrade(true)
      const res = await apiClient.post('/grades', {
        submission_id: submissionDetail.id,
        total_score: numScore,
        feedback: gradeFeedback,
      })

      toast.success(res.data?.message || 'Đã lưu điểm và gửi nhận xét thành công!')
      setGradingModalOpen(false)

      // Cập nhật lại danh sách bài tập và modal học sinh
      await fetchAssignments()
      if (selectedAssignment) {
        // Cập nhật state selectedAssignment
        setSelectedAssignment((prev: any) => {
          if (!prev) return prev
          return {
            ...prev,
            target_students: prev.target_students?.map((s: any) =>
              s.submission_id === submissionDetail.id
                ? { ...s, status: 'graded', score: numScore }
                : s
            ),
          }
        })
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lưu điểm thất bại.')
    } finally {
      setIsSavingGrade(false)
    }
  }

  // Lọc bài tập
  const filteredAssignments = assignments.filter((item) => {
    const matchSearch =
      item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.class_name?.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchSearch) return false

    if (filterType === 'class') return item.is_class
    if (filterType === 'private') return !item.is_class
    return true
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header - CHỈ CHẤM BÀI */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <CheckSquare className="h-7 w-7 text-indigo-600" />
            Chấm bài & Đánh giá
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Theo dõi tiến độ nộp bài, xem bài làm trắc nghiệm & tự luận của học sinh và chấm điểm nhận xét
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-neutral-500" />
            <Input
              placeholder="Tìm kiếm bài tập..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl"
            />
          </div>
          <div className="flex bg-slate-100 dark:bg-neutral-900 border border-slate-200/60 dark:border-neutral-800 p-1 rounded-xl text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'all'
                  ? 'bg-white dark:bg-neutral-800 shadow-sm text-indigo-700 dark:text-orange-400 font-semibold'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              Tất cả ({assignments.length})
            </button>
            <button
              onClick={() => setFilterType('class')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'class'
                  ? 'bg-white dark:bg-neutral-800 shadow-sm text-indigo-700 dark:text-orange-400 font-semibold'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200'
              }`}
            >
              Theo lớp ({assignments.filter((a) => a.is_class).length})
            </button>
            <button
              onClick={() => setFilterType('private')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'private'
                  ? 'bg-purple-600 text-white shadow-sm font-semibold'
                  : 'text-purple-700 dark:text-purple-400 hover:text-purple-900 dark:hover:text-purple-300'
              }`}
            >
              Giao riêng cho học sinh ({assignments.filter((a) => !a.is_class).length})
            </button>
          </div>
        </div>
      </div>

      {/* Assignment List */}
      {loading ? (
        <div className="text-center py-20 text-xs text-slate-400 dark:text-neutral-500">
          Đang tải danh sách bài tập cần chấm...
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-300 dark:border-neutral-800 p-12 text-center rounded-2xl bg-slate-50/50 dark:bg-neutral-900/40">
          <CheckSquare className="h-12 w-12 text-slate-400 dark:text-neutral-600 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-neutral-200 text-sm">Chưa có bài tập nào</h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
            Các bài tập giao từ trang Quản lý lớp học sẽ xuất hiện tại đây để bạn theo dõi và chấm bài.
          </p>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {filteredAssignments.map((item) => (
            <AssignmentCard
              key={item.id}
              item={item}
              isHighlighted={highlightId === item.id}
              onGradingClick={handleGradingClick}
              onDelete={handleDeleteAssignment}
              onOpenGradingDetail={openGradingDetail}
            />
          ))}
        </div>
      )}

      {/* MODAL 1: DANH SÁCH HỌC SINH CỦA LỚP / BÀI TẬP */}
      <AssignmentStudentsProgressDialog
        open={classModalOpen}
        onOpenChange={setClassModalOpen}
        assignment={selectedAssignment}
        onOpenGradingDetail={openGradingDetail}
      />

      {/* MODAL 2: XEM BÀI LÀM VÀ CHẤM LUÔN (CHO CẢ LỚP HOẶC GIAO RIÊNG) */}
      <AssignmentGradingDialog
        open={gradingModalOpen}
        onOpenChange={setGradingModalOpen}
        submissionLoading={submissionLoading}
        submissionDetail={submissionDetail}
        gradeScore={gradeScore}
        setGradeScore={setGradeScore}
        gradeFeedback={gradeFeedback}
        setGradeFeedback={setGradeFeedback}
        isSavingGrade={isSavingGrade}
        onSaveGrade={handleSaveGrade}
        onPreviewImage={(url) => setPreviewImage(url)}
      />

      {/* MODAL XEM ẢNH PHÓNG TO */}
      <ImagePreviewDialog
        imageUrl={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  )
}
