'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  CheckSquare,
  Users,
  Clock,
  Trash2,
  FileCheck,
  School,
  User,
  Search,
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  Save,
  AlertCircle,
  ChevronRight,
  ZoomIn,
  Image as ImageIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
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
      const res = await apiClient.get('/assignments')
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
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm kiếm bài tập..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white rounded-xl"
            />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'all' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({assignments.length})
            </button>
            <button
              onClick={() => setFilterType('class')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'class' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theo lớp ({assignments.filter((a) => a.is_class).length})
            </button>
            <button
              onClick={() => setFilterType('private')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterType === 'private' ? 'bg-purple-600 text-white shadow-sm font-semibold' : 'text-purple-700 hover:text-purple-900'
              }`}
            >
              Giao riêng cho học sinh ({assignments.filter((a) => !a.is_class).length})
            </button>
          </div>
        </div>
      </div>

      {/* Assignment List */}
      {loading ? (
        <div className="text-center py-20 text-xs text-slate-400">
          Đang tải danh sách bài tập cần chấm...
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-300 p-12 text-center rounded-2xl bg-slate-50/50">
          <CheckSquare className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-sm">Chưa có bài tập nào</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Các bài tập giao từ trang Quản lý lớp học sẽ xuất hiện tại đây để bạn theo dõi và chấm bài.
          </p>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {filteredAssignments.map((item) => {
            const hasSubmissions = (item.submitted_count || 0) > 0
            const singlePrivateStudent = !item.is_class && item.target_students?.length === 1 ? item.target_students[0] : null

            return (
              <Card
                key={item.id}
                className="border-slate-200/90 shadow-sm rounded-2xl hover:shadow-md transition-all hover:border-indigo-200 bg-white"
              >
                <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Badge Đối tượng: Lớp hoặc Giao riêng */}
                      {item.is_class ? (
                        <Badge variant="secondary" className="text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                          <School className="h-3.5 w-3.5 mr-1 text-indigo-600" />
                          {item.class_name || `Lớp ID #${item.targets?.[0]?.target_id}`}
                        </Badge>
                      ) : singlePrivateStudent ? (
                        <Badge className="bg-amber-50 text-amber-800 border border-amber-300 text-xs font-medium flex items-center gap-1">
                          <User className="h-3 w-3 text-amber-600" />
                          Giao riêng cho: {singlePrivateStudent.name}
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-800 border border-amber-300 text-xs font-medium flex items-center gap-1">
                          <Users className="h-3 w-3 text-amber-600" />
                          Giao riêng ({item.target_students?.length || 0} học sinh)
                        </Badge>
                      )}

                      {/* Badge Đề thi */}
                      {item.exam ? (
                        <Badge className="bg-purple-50 text-purple-700 border border-purple-200 text-xs flex items-center gap-1">
                          <FileCheck className="h-3 w-3" /> Đề: {item.exam.title}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-slate-500 border-slate-200">
                          <FileText className="h-3 w-3 mr-1 text-slate-400" /> Tự luận nộp ảnh
                        </Badge>
                      )}

                      {/* Badge nếu có đính kèm file PDF */}
                      {(item.pdf_url || item.exam?.pdf_url) && (
                        <a
                          href={item.pdf_url || item.exam?.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          download={`${item.title}.pdf`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Badge variant="outline" className="text-xs text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer flex items-center gap-1">
                            <FileText className="h-3 w-3 text-red-500" /> Đề PDF
                          </Badge>
                        </a>
                      )}

                      {/* Hạn nộp */}
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-rose-500" /> Hạn: {item.due_at || 'Không giới hạn'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">{item.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {item.description || 'Không có hướng dẫn / yêu cầu bổ sung.'}
                    </p>

                    {/* Danh sách học sinh giao riêng và nút chấm bài trực tiếp */}
                    {!item.is_class && item.target_students && item.target_students.length > 0 && (
                      <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100">
                        <span className="text-xs font-semibold text-slate-600">Học sinh được giao:</span>
                        {item.target_students.map((st: any) => (
                          <div
                            key={st.id}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs bg-slate-50 border-slate-200"
                          >
                            <span className="font-medium text-slate-800">{st.name}</span>
                            {st.has_submitted && st.submission_id ? (
                              st.status === 'graded' ? (
                                <Badge
                                  className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-[10px] px-2 py-0.5 cursor-pointer font-bold"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    openGradingDetail(st.submission_id)
                                  }}
                                  title="Nhấn để xem lại hoặc sửa điểm"
                                >
                                  Đã chấm: {st.score}đ
                                </Badge>
                              ) : (
                                <Badge
                                  className="bg-purple-600 text-white hover:bg-purple-700 text-[10px] px-2 py-0.5 cursor-pointer shadow-2xs font-semibold"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    openGradingDetail(st.submission_id)
                                  }}
                                  title="Nhấn để chấm bài cho học sinh này"
                                >
                                  {st.score !== null ? `Chấm bài (Máy chấm: ${st.score}đ)` : 'Chấm bài ngay'}
                                </Badge>
                              )
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Chưa nộp bài</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Thống kê bài nộp */}
                    <div className="text-right min-w-[90px]">
                      <div className="text-sm font-bold text-slate-900">
                        {item.submitted_count || 0} / {item.total_assigned || 0}
                      </div>
                      <div className="text-[11px] text-slate-400">Đã nộp bài</div>
                    </div>

                    {/* Nút Chấm bài: Nếu là lớp -> mở list học sinh; nếu giao riêng -> vào xem bài và chấm luôn */}
                    <Button
                      size="sm"
                      onClick={() => handleGradingClick(item)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-9 px-4 gap-1.5 shadow-sm shadow-indigo-600/20"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      {item.is_class ? 'Chấm bài (Chọn học sinh)' : 'Chấm bài giao riêng'}
                    </Button>

                    {/* Nút xóa bài tập */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteAssignment(item)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-9 w-9 p-0"
                      title="Xóa bài tập này"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: DANH SÁCH HỌC SINH CỦA LỚP / BÀI TẬP                             */}
      {/* ========================================================================= */}
      <Dialog open={classModalOpen} onOpenChange={setClassModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0">
          <div className="p-6 pb-4 border-b border-slate-100">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                {selectedAssignment?.is_class ? (
                  <>
                    <School className="h-5 w-5 text-indigo-600" />
                    Danh sách Học sinh nộp bài - {selectedAssignment?.class_name || selectedAssignment?.title}
                  </>
                ) : (
                  <>
                    <Users className="h-5 w-5 text-purple-600" />
                    Danh sách Học sinh được giao riêng - {selectedAssignment?.title}
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-1">
                {selectedAssignment?.is_class ? 'Lớp học' : 'Hình thức'}: <strong>{selectedAssignment?.class_name || 'Giao riêng cho từng học sinh'}</strong> • Tiến độ nộp bài: {selectedAssignment?.submitted_count}/{selectedAssignment?.total_assigned}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto p-6 pt-2">
            {!selectedAssignment?.target_students || selectedAssignment.target_students.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Không tìm thấy danh sách học sinh nào được giao bài tập này.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead className="text-xs font-semibold text-slate-700">Học sinh</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-700">Trạng thái nộp</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-700">Thời gian nộp</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-700">Điểm số</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-700 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedAssignment.target_students.map((student: any) => {
                    const hasSub = student.has_submitted && student.submission_id
                    const isGraded = student.status === 'graded'

                    return (
                      <TableRow key={student.id} className="hover:bg-slate-50/80">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={student.avatar} />
                              <AvatarFallback className="bg-indigo-100 text-indigo-700 text-xs font-bold">
                                {student.name?.slice(0, 2).toUpperCase() || 'HS'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-semibold text-xs text-slate-900">{student.name}</div>
                              <div className="text-[11px] text-slate-400">{student.email}</div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          {!hasSub ? (
                            <Badge variant="outline" className="text-[11px] text-slate-400 border-slate-200">
                              Chưa nộp bài
                            </Badge>
                          ) : isGraded ? (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[11px] gap-1 font-bold">
                              <CheckCircle2 className="h-3 w-3" /> Đã chấm điểm
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-300 text-[11px] gap-1 font-semibold animate-pulse">
                              <Clock className="h-3 w-3" /> Chờ chấm
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-slate-500">
                          {student.submitted_at || '—'}
                          {student.is_late && (
                            <span className="ml-1 text-[10px] text-rose-500 font-medium">(Nộp trễ)</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {isGraded && student.score !== null ? (
                            <span className="font-bold text-sm text-emerald-600">{student.score} / 10đ</span>
                          ) : hasSub && student.score !== null ? (
                            <span className="font-semibold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100" title="Điểm trắc nghiệm tự động (chờ bạn duyệt chấm)">
                              Máy chấm: {student.score}đ
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          {hasSub ? (
                            <Button
                              size="sm"
                              onClick={() => openGradingDetail(student.submission_id)}
                              className="text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white gap-1"
                            >
                              <CheckSquare className="h-3 w-3" />
                              {isGraded ? 'Xem lại / Sửa điểm' : 'Chấm bài'}
                            </Button>
                          ) : (
                            <Button size="sm" variant="ghost" disabled className="text-xs h-8 text-slate-300">
                              Chưa có bài
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 2: XEM BÀI LÀM VÀ CHẤM LUÔN (CHO CẢ LỚP HOẶC GIAO RIÊNG)            */}
      {/* ========================================================================= */}
      <Dialog open={gradingModalOpen} onOpenChange={setGradingModalOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-hidden flex flex-col p-0">
          <div className="p-6 pb-4 border-b border-slate-100 bg-slate-50/50">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckSquare className="h-5 w-5 text-indigo-600" />
                  Chấm bài & Nhận xét bài làm
                </span>

                {submissionDetail?.score !== null && submissionDetail?.score !== undefined && (
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs px-2.5 py-0.5 font-bold">
                    Điểm hiện tại: {submissionDetail.score} / 10
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-1">
                Xem bài làm chi tiết của học sinh, kiểm tra câu trả lời hoặc ảnh bài làm và nhập điểm số & nhận xét.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {submissionLoading ? (
              <div className="py-20 text-center text-xs text-slate-400">
                Đang tải chi tiết bài làm của học sinh...
              </div>
            ) : !submissionDetail ? (
              <div className="py-20 text-center text-xs text-rose-500">
                Không tìm thấy dữ liệu bài nộp.
              </div>
            ) : (
              <>
                {/* Thông tin học sinh & bài nộp */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-11 w-11 border border-slate-200">
                      <AvatarImage src={submissionDetail.student?.avatar} />
                      <AvatarFallback className="bg-indigo-600 text-white font-bold text-sm">
                        {submissionDetail.student?.name?.slice(0, 2).toUpperCase() || 'HS'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{submissionDetail.student?.name}</h4>
                      <p className="text-xs text-slate-500">{submissionDetail.student?.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 mr-1">Bài tập:</span>
                      <strong className="text-slate-800">{submissionDetail.assignment?.title || 'Bài tập'}</strong>
                    </div>
                    <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Nộp lúc: {submissionDetail.submitted_at || '—'}</span>
                      {submissionDetail.is_late && (
                        <Badge variant="destructive" className="ml-1 text-[10px] py-0 px-1">Nộp trễ</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* THỐNG KÊ NẾU CÓ ĐỀ THI TRẮC NGHIỆM */}
                {submissionDetail.stats && submissionDetail.stats.total_questions > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <div className="text-xs text-slate-500">Tổng số câu</div>
                      <div className="text-lg font-bold text-slate-800 mt-0.5">{submissionDetail.stats.total_questions}</div>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                      <div className="text-xs text-emerald-600 font-medium">Số câu đúng</div>
                      <div className="text-lg font-bold text-emerald-700 mt-0.5">{submissionDetail.stats.correct_count}</div>
                    </div>
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-center">
                      <div className="text-xs text-rose-600 font-medium">Số câu sai</div>
                      <div className="text-lg font-bold text-rose-700 mt-0.5">{submissionDetail.stats.wrong_count}</div>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                      <div className="text-xs text-amber-600 font-medium">Chưa trả lời</div>
                      <div className="text-lg font-bold text-amber-700 mt-0.5">{submissionDetail.stats.unanswered_count}</div>
                    </div>
                  </div>
                )}

                {/* PHẦN 1: BÀI TẬP TỰ LUẬN NỘP ẢNH */}
                {submissionDetail.file_url && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-indigo-600" />
                        Ảnh bài làm tự luận do học sinh tải lên:
                      </h4>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewImage(submissionDetail.file_url)}
                        className="text-xs h-7 gap-1"
                      >
                        <ZoomIn className="h-3 w-3" /> Xem ảnh kích thước gốc
                      </Button>
                    </div>

                    <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 text-center flex justify-center">
                      <img
                        src={submissionDetail.file_url}
                        alt="Bài làm học sinh"
                        className="max-h-96 rounded-xl shadow-sm object-contain cursor-pointer hover:opacity-95 transition-opacity"
                        onClick={() => setPreviewImage(submissionDetail.file_url)}
                      />
                    </div>
                  </div>
                )}

                {/* PHẦN 2: CHI TIẾT CÂU HỎI TRẮC NGHIỆM (NẾU CÓ) */}
                {submissionDetail.questions_review && submissionDetail.questions_review.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                      Chi tiết câu hỏi & Lựa chọn của học sinh ({submissionDetail.questions_review.length} câu):
                    </h4>

                    <div className="space-y-3">
                      {submissionDetail.questions_review.map((q: any) => {
                        const isCorrect = q.is_correct
                        const answered = !!q.student_answer

                        return (
                          <div
                            key={q.question_id || q.order_index}
                            className={`p-4 rounded-xl border text-xs transition-colors ${
                              !answered
                                ? 'bg-amber-50/40 border-amber-200'
                                : isCorrect
                                ? 'bg-emerald-50/40 border-emerald-200'
                                : 'bg-rose-50/40 border-rose-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1.5 flex-1">
                                <div className="font-semibold text-slate-900 text-xs">
                                  <span className="font-bold text-indigo-600 mr-1.5">Câu {q.order_index}:</span>
                                  {q.content}
                                </div>

                                {q.image_url && (
                                  <img src={q.image_url} alt="Hình câu hỏi" className="max-h-36 rounded-lg my-1.5 object-contain" />
                                )}

                                {/* Lựa chọn của câu hỏi */}
                                {q.options && q.options.length > 0 && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                    {q.options.map((opt: any) => {
                                      const isChosen = q.student_answer === opt.label
                                      const isOptCorrect = opt.is_correct

                                      let optStyle = 'bg-white border-slate-200 text-slate-700'
                                      if (isOptCorrect) {
                                        optStyle = 'bg-emerald-100/70 border-emerald-400 text-emerald-900 font-semibold'
                                      } else if (isChosen && !isOptCorrect) {
                                        optStyle = 'bg-rose-100/70 border-rose-400 text-rose-900 font-semibold'
                                      }

                                      return (
                                        <div
                                          key={opt.id || opt.label}
                                          className={`p-2 rounded-lg border text-[11px] flex items-center justify-between ${optStyle}`}
                                        >
                                          <span>
                                            <strong className="mr-1.5">{opt.label}.</strong> {opt.content}
                                          </span>
                                          {isChosen && (
                                            <Badge variant="outline" className="text-[9px] py-0 px-1 border-current">
                                              Học sinh chọn
                                            </Badge>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}

                                {q.solution && (
                                  <div className="mt-2 text-[11px] bg-white/80 p-2.5 rounded-lg border border-slate-200 text-slate-600">
                                    <strong className="text-indigo-600">Lời giải: </strong>
                                    {q.solution}
                                  </div>
                                )}

                                {q.solution_image_url && (
                                  <div className="mt-2 text-[11px] bg-white/90 p-2.5 rounded-lg border border-emerald-300 text-slate-700 space-y-1.5">
                                    <div className="font-bold text-emerald-800 flex items-center justify-between">
                                      <span className="flex items-center gap-1">
                                        <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                                        Ảnh đáp án & Barem chấm mẫu:
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setPreviewImage(q.solution_image_url)}
                                        className="text-[10px] text-emerald-700 hover:underline font-semibold cursor-pointer"
                                      >
                                        Phóng to ảnh
                                      </button>
                                    </div>
                                    <img
                                      src={q.solution_image_url}
                                      alt="Ảnh đáp án"
                                      className="max-h-48 rounded border border-slate-200 object-contain cursor-pointer bg-white"
                                      onClick={() => setPreviewImage(q.solution_image_url)}
                                    />
                                  </div>
                                )}
                              </div>

                              {/* Badge kết quả câu hỏi */}
                              <div className="shrink-0">
                                {!answered ? (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px]">
                                    Chưa chọn
                                  </Badge>
                                ) : isCorrect ? (
                                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] gap-1">
                                    <CheckCircle2 className="h-3 w-3" /> Đúng (+{q.score ?? 1}đ)
                                  </Badge>
                                ) : (
                                  <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[10px] gap-1">
                                    <XCircle className="h-3 w-3" /> Sai (0đ)
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* PHẦN 3: FORM NHẬP ĐIỂM SỐ & NHẬN XÉT CỦA GIÁO VIÊN */}
                <form onSubmit={handleSaveGrade} className="bg-indigo-50/50 rounded-2xl p-5 border border-indigo-100 space-y-4">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Save className="h-4 w-4 text-indigo-600" />
                    Chấm điểm & Gửi nhận xét cho học sinh
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-1 space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Điểm số (Thang điểm 10) *
                      </label>
                      <Input
                        type="number"
                        step="0.25"
                        min="0"
                        max="10"
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        placeholder="Ví dụ: 8.5"
                        className="h-10 text-base font-bold text-indigo-700 bg-white"
                        required
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Lời nhận xét / Lời phê của giáo viên:
                      </label>
                      <Textarea
                        rows={3}
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                        placeholder="Nhập lời nhận xét chi tiết, khen ngợi hoặc lưu ý các lỗi sai cần khắc phục..."
                        className="text-xs bg-white"
                      />
                    </div>
                  </div>

                  {/* Gợi ý nhận xét nhanh */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-500 mr-1">Gợi ý nhanh:</span>
                    {[
                      'Bài làm rất tốt, trình bày khoa học và chính xác!',
                      'Các bước giải đúng nhưng cần lưu ý điều kiện xác định.',
                      'Bài làm còn nhầm lẫn ở bước biến đổi rút gọn, cần ôn lại công thức.',
                      'Chữ viết rõ ràng, cách làm sáng tạo và đầy đủ.',
                    ].map((text) => (
                      <button
                        key={text}
                        type="button"
                        onClick={() => setGradeFeedback(text)}
                        className="text-[10px] bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-full transition-colors"
                      >
                        + {text.slice(0, 32)}...
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      disabled={isSavingGrade}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-10 px-6 gap-2 shadow-sm"
                    >
                      <Save className="h-4 w-4" />
                      {isSavingGrade ? 'Đang lưu điểm...' : 'Lưu điểm & Gửi nhận xét'}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL XEM ẢNH PHÓNG TO */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[95vh] p-2 flex flex-col items-center justify-center">
          {previewImage && (
            <img
              src={previewImage}
              alt="Ảnh phóng to"
              className="max-h-[85vh] w-auto rounded-lg object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
