'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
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
  Plus,
  Users,
  User,
  School,
  Mail,
  UserPlus,
  Trash2,
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Check,
  BookOpen,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  ExternalLink,
  Award,
  FileText,
  HelpCircle,
  Filter,
  Image as ImageIcon,
  CheckSquare,
  Edit,
  Pencil,
  Calendar,
  CheckCheck,
  Wand2,
  ListChecks,
  FileSignature,
  FileUp,
  Layers,
  Sparkles,
  Loader2
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { MathTextarea } from '@/components/math/MathTextarea'
import { MathInput } from '@/components/math/MathInput'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<any[]>([])
  const [selectedClass, setSelectedClass] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'assignments' | 'students'>('assignments')
  const [loading, setLoading] = useState(true)

  // Danh sách đề thi để gán cho bài tập
  const [availableExams, setAvailableExams] = useState<any[]>([])

  // Assignments của lớp được chọn
  const [classAssignments, setClassAssignments] = useState<any[]>([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)

  // Dialog state: Tạo lớp học
  const [createClassOpen, setCreateClassOpen] = useState(false)
  const [className, setClassName] = useState('')
  const [classGrade, setClassGrade] = useState('9')
  const [classDesc, setClassDesc] = useState('')
  const [isSubmittingClass, setIsSubmittingClass] = useState(false)

  // Dialog state: Thêm học sinh theo email
  const [addStudentOpen, setAddStudentOpen] = useState(false)
  const [studentEmail, setStudentEmail] = useState('')
  const [studentName, setStudentName] = useState('')
  const [isSubmittingStudent, setIsSubmittingStudent] = useState(false)

  // ==========================================
  // WIZARD STEP BY STEP: GIAO / SỬA BÀI TẬP
  // ==========================================
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<any>(null)
  const [currentStep, setCurrentStep] = useState<number>(1) // 1: Thông tin, 2: Chọn/Tạo đề, 3: Đối tượng, 4: Xác nhận
  const [isSavingAssignment, setIsSavingAssignment] = useState(false)

  // Bước 1: Thông tin cơ bản
  const [assignTitle, setAssignTitle] = useState('')
  const [assignDesc, setAssignDesc] = useState('')
  const [assignDueAt, setAssignDueAt] = useState('')
  const [assignAllowLate, setAssignAllowLate] = useState(true)

  // Bước 2: Chọn hoặc Tạo đề thi
  // 'existing' (chọn từ đề có sẵn), 'create_new' (tạo đề mới ngay trong modal), 'none' (tự luận nộp ảnh)
  const [examSource, setExamSource] = useState<'existing' | 'create_new' | 'none'>('existing')
  const [assignExamId, setAssignExamId] = useState<string>('none')
  
  // State khi tạo đề mới ngay trong modal
  const [newExamFormat, setNewExamFormat] = useState<'mcq' | 'essay' | 'hybrid'>('mcq')
  const [mcqInputMode, setMcqInputMode] = useState<'manual' | 'auto'>('manual') // 'manual' là Form nhập đề, 'auto' là sinh tự động
  const [newExamTitle, setNewExamTitle] = useState('')
  const [newExamQuestionCount, setNewExamQuestionCount] = useState('10')
  const [newExamDuration, setNewExamDuration] = useState('45')
  const [newExamDifficulty, setNewExamDifficulty] = useState('mixed')
  const [newExamTotalScore, setNewExamTotalScore] = useState('10')
  const [isModalScanningAi, setIsModalScanningAi] = useState(false)
  const [isModalUploadingSolutionImg, setIsModalUploadingSolutionImg] = useState(false)

  // Danh sách câu hỏi trắc nghiệm khi tự soạn trong modal (Form nhập đề)
  const [newMcqQuestions, setNewMcqQuestions] = useState<any[]>([
    {
      content: 'Câu 1: Cho biểu thức P = √x - 2. Điều kiện xác định của biểu thức P là:',
      score: 2.5,
      options: [
        { label: 'A', content: 'x >= 0', is_correct: true },
        { label: 'B', content: 'x > 0', is_correct: false },
        { label: 'C', content: 'x >= 2', is_correct: false },
        { label: 'D', content: 'x != 4', is_correct: false },
      ],
      solution: 'Biểu thức chứa căn thức bậc hai √x xác định khi và chỉ khi x >= 0. Đáp án đúng là A.'
    },
    {
      content: 'Câu 2: Phương trình bậc hai x^2 - 5x + 6 = 0 có tập nghiệm là:',
      score: 2.5,
      options: [
        { label: 'A', content: 'S = {1; 6}', is_correct: false },
        { label: 'B', content: 'S = {2; 3}', is_correct: true },
        { label: 'C', content: 'S = {-2; -3}', is_correct: false },
        { label: 'D', content: 'S = {-1; -6}', is_correct: false },
      ],
      solution: 'Phân tích thành nhân tử (x - 2)(x - 3) = 0 <=> x = 2 hoặc x = 3. Đáp án đúng là B.'
    }
  ])

  // Danh sách câu hỏi tự luận khi tự soạn trong modal
  const [newEssayQuestions, setNewEssayQuestions] = useState<any[]>([
    {
      content: 'Bài 1 (2.5 điểm): Cho biểu thức P = ... Hãy rút gọn biểu thức P.',
      score: 2.5,
      solution: 'Điều kiện xác định và các bước biến đổi...',
    },
    {
      content: 'Bài 2 (3.5 điểm): Giải bài toán bằng cách lập phương trình hoặc hệ phương trình...',
      score: 3.5,
      solution: 'Gọi ẩn và thiết lập hệ phương trình...',
    },
    {
      content: 'Bài 3 (4.0 điểm): Cho tam giác ABC vuông tại A, đường cao AH...',
      score: 4.0,
      solution: 'Vẽ hình và chứng minh tam giác đồng dạng...',
    }
  ])

  // State File PDF đính kèm khi giao bài / tạo đề cho lớp
  const [newExamPdfFile, setNewExamPdfFile] = useState<{ name: string; size: string; dataUrl: string } | null>(null)
  const [isNewExamPdfUploading, setIsNewExamPdfUploading] = useState(false)

  const handleNewExamPdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Vui lòng chọn đúng tệp định dạng PDF (.pdf)!')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('Kích thước file PDF không được vượt quá 25MB!')
      return
    }

    setIsNewExamPdfUploading(true)
    const reader = new FileReader()
    reader.onload = () => {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
      setNewExamPdfFile({
        name: file.name,
        size: `${sizeMb} MB`,
        dataUrl: reader.result as string,
      })
      setIsNewExamPdfUploading(false)
      toast.success(`Đã tải lên tệp PDF "${file.name}"!`)
    }
    reader.onerror = () => {
      toast.error('Lỗi khi đọc file PDF.')
      setIsNewExamPdfUploading(false)
    }
    reader.readAsDataURL(file)
  }

  // Quét file PDF bằng Gemini AI trong modal giao bài
  const handleScanPdfInClassModal = async (targetPdfParam?: { dataUrl: string; name: string }) => {
    const target = targetPdfParam || newExamPdfFile
    if (!target?.dataUrl) {
      toast.error('Vui lòng chọn hoặc tải file PDF lên trước khi quét bằng AI!')
      return
    }

    try {
      setIsModalScanningAi(true)
      toast.info('Trí tuệ nhân tạo Gemini đang quét file PDF, trích xuất trắc nghiệm & tự luận... Vui lòng đợi trong giây lát!')

      const res = await apiClient.post('/ai/scan-pdf', {
        pdf_base64: target.dataUrl,
        pdf_url: target.dataUrl.startsWith('http') ? target.dataUrl : undefined,
      }, {
        timeout: 120000,
      })

      const data = res.data?.data
      if (data) {
        if (data.title) {
          setNewExamTitle(data.title)
          if (!assignTitle) setAssignTitle(data.title)
        }
        if (data.duration_minutes) setNewExamDuration(String(data.duration_minutes))
        if (data.total_score) setNewExamTotalScore(String(data.total_score))
        if (data.difficulty) setNewExamDifficulty(data.difficulty)
        if (data.pdf_url) {
          setNewExamPdfFile({
            name: target.name || 'De_thi_AI.pdf',
            size: 'Đã lưu Cloudinary',
            dataUrl: data.pdf_url,
          })
        }

        const hasMcq = Array.isArray(data.mcq_questions) && data.mcq_questions.length > 0
        const hasEssay = Array.isArray(data.essay_questions) && data.essay_questions.length > 0

        if (hasMcq) {
          setNewMcqQuestions(data.mcq_questions)
          setMcqInputMode('manual')
        }
        if (hasEssay) {
          setNewEssayQuestions(data.essay_questions)
        }

        // Tự động chuyển sang chế độ Tạo đề mới ngay
        setExamSource('create_new')

        if (hasMcq && hasEssay) {
          setNewExamFormat('hybrid')
        } else if (hasEssay) {
          setNewExamFormat('essay')
        } else if (hasMcq) {
          setNewExamFormat('mcq')
        }

        toast.success(res.data?.message || 'Đã quét và soạn xong đề thi!')
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Quét đề PDF bằng AI thất bại. Vui lòng kiểm tra lại file.'
      toast.error(msg, { duration: 6000 })
      toast.info('Mẹo: Bạn có thể copy câu hỏi dán vào và nhấn nút "✨ Sửa & Chuẩn hóa công thức (LaTeX)" để AI khôi phục công thức tự động!', { duration: 8000 })
    } finally {
      setIsModalScanningAi(false)
    }
  }

  // Chọn file PDF và tự động quét AI luôn trong modal giao bài
  const handleSelectPdfAndScanInModal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Vui lòng chọn đúng tệp định dạng PDF (.pdf)!')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('Kích thước file PDF không được vượt quá 25MB!')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
      const newPdf = {
        name: file.name,
        size: `${sizeMb} MB`,
        dataUrl: reader.result as string,
      }
      setNewExamPdfFile(newPdf)
      handleScanPdfInClassModal(newPdf)
    }
    reader.onerror = () => {
      toast.error('Lỗi khi đọc file PDF.')
    }
    reader.readAsDataURL(file)
  }

  // Tải lên ảnh đáp án tự luận trong modal giao bài lên Cloudinary
  const handleUploadSolutionImageInModal = async (qIndex: number, file: File) => {
    try {
      setIsModalUploadingSolutionImg(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/solutions')
      toast.info('Đang tải ảnh đáp án lên Cloudinary...')

      const res = await apiClient.post('/upload', formData)
      const uploadedUrl = res.data?.data?.url
      if (uploadedUrl) {
        setNewEssayQuestions((prev) =>
          prev.map((q, i) => (i === qIndex ? { ...q, solution_image_url: uploadedUrl } : q))
        )
        toast.success('Đã tải lên ảnh đáp án thành công!')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tải ảnh đáp án lên Cloudinary thất bại.')
    } finally {
      setIsModalUploadingSolutionImg(false)
    }
  }

  // Bước 3: Đối tượng giao bài
  const [assignTargetType, setAssignTargetType] = useState<'class' | 'students'>('class')
  const [assignSelectedStudentIds, setAssignSelectedStudentIds] = useState<number[]>([])

  // Modal: Chi tiết kết quả làm bài của học sinh
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [loadingSubmission, setLoadingSubmission] = useState(false)
  const [submissionDetail, setSubmissionDetail] = useState<any>(null)
  const [questionFilter, setQuestionFilter] = useState<'all' | 'wrong' | 'correct'>('all')

  const filteredQuestions = (submissionDetail?.questions_review || []).filter((q: any) => {
    if (questionFilter === 'wrong') return q.is_correct === false && q.student_answer
    if (questionFilter === 'correct') return q.is_correct === true
    return true
  })

  // Form chấm điểm cho bài tự luận
  const [gradeScore, setGradeScore] = useState<string>('')
  const [gradeFeedback, setGradeFeedback] = useState<string>('')
  const [isGrading, setIsGrading] = useState(false)

  const fetchClasses = async () => {
    try {
      setLoading(true)
      const res = await apiClient.get('/classes')
      if (Array.isArray(res.data?.data)) {
        setClasses(res.data.data)
        if (res.data.data.length > 0 && !selectedClass) {
          setSelectedClass(res.data.data[0])
        } else if (selectedClass) {
          const updated = res.data.data.find((c: any) => c.id === selectedClass.id)
          if (updated) setSelectedClass(updated)
        }
      }
    } catch {
      toast.error('Không thể tải danh sách lớp học.')
    } finally {
      setLoading(false)
    }
  }

  const fetchClassAssignments = async (classId: any) => {
    try {
      setLoadingAssignments(true)
      if (classId === 'individual') {
        const res = await apiClient.get('/assignments')
        if (Array.isArray(res.data?.data)) {
          const privateAssignments = res.data.data.filter((a: any) => !a.is_class)
          const mapped = privateAssignments.map((a: any) => ({
            ...a,
            is_whole_class: false,
            students_progress: (a.students_progress || a.target_students || []).map((s: any) => ({
              student_id: s.id || s.student_id,
              student_name: s.name || s.student_name,
              student_email: s.email || s.student_email,
              student_avatar: s.avatar || s.student_avatar,
              has_submitted: s.has_submitted,
              status: s.status,
              score: s.score,
              submission_id: s.submission_id,
              submitted_at: s.submitted_at,
              is_late: s.is_late,
              file_url: s.file_url,
            })),
          }))
          setClassAssignments(mapped)
        } else {
          setClassAssignments([])
        }
      } else {
        const res = await apiClient.get(`/classes/${classId}/assignments`)
        if (Array.isArray(res.data?.data)) {
          setClassAssignments(res.data.data)
        } else {
          setClassAssignments([])
        }
      }
    } catch {
      setClassAssignments([])
    } finally {
      setLoadingAssignments(false)
    }
  }

  const fetchAvailableExams = async () => {
    try {
      // Lấy danh sách đề thi của giáo viên và đề công khai
      const res = await apiClient.get('/exams', { params: { per_page: 100, scope: 'all' } })
      const list = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : [])
      setAvailableExams(list)
    } catch {
      // Ignored
    }
  }

  useEffect(() => {
    fetchClasses()
    fetchAvailableExams()
  }, [])

  useEffect(() => {
    if (selectedClass?.id) {
      fetchClassAssignments(selectedClass.id)
    }
  }, [selectedClass?.id])

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!className.trim()) {
      toast.error('Vui lòng nhập tên lớp học.')
      return
    }

    try {
      setIsSubmittingClass(true)
      const res = await apiClient.post('/classes', {
        name: className,
        grade: Number(classGrade),
        description: classDesc,
      })
      toast.success(res.data?.message || 'Đã tạo lớp học thành công!')
      setCreateClassOpen(false)
      setClassName('')
      setClassDesc('')
      fetchClasses()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo lớp học thất bại.')
    } finally {
      setIsSubmittingClass(false)
    }
  }

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!studentEmail.trim()) {
      toast.error('Vui lòng nhập địa chỉ email của học sinh.')
      return
    }

    try {
      setIsSubmittingStudent(true)
      const res = await apiClient.post(`/classes/${selectedClass.id}/students`, {
        email: studentEmail.trim(),
        name: studentName.trim() || undefined,
      })
      toast.success(res.data?.message || 'Đã thêm học sinh vào lớp!')
      setAddStudentOpen(false)
      setStudentEmail('')
      setStudentName('')
      fetchClasses()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thêm học sinh thất bại.')
    } finally {
      setIsSubmittingStudent(false)
    }
  }

  const handleRemoveStudent = async (student: any) => {
    if (!confirm(`Bạn có chắc muốn xóa học sinh "${student.name}" khỏi lớp ${selectedClass.name}?`)) return

    try {
      await apiClient.delete(`/classes/${selectedClass.id}/students/${student.id}`)
      toast.success(`Đã xóa học sinh khỏi lớp ${selectedClass.name}.`)
      fetchClasses()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa học sinh thất bại.')
    }
  }

  const handleDeleteClass = async (c: any) => {
    if (!confirm(`Bạn có chắc muốn xóa vĩnh viễn lớp "${c.name}"?`)) return

    try {
      await apiClient.delete(`/classes/${c.id}`)
      toast.success(`Đã xóa lớp "${c.name}" thành công.`)
      setSelectedClass(null)
      fetchClasses()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa lớp học thất bại.')
    }
  }

  // ==========================================
  // KHỞI TẠO MODAL STEP BY STEP
  // ==========================================
  const handleOpenCreateAssignment = () => {
    if (!selectedClass) return
    setEditingAssignment(null)
    setCurrentStep(1)
    setAssignTitle('')
    setAssignDesc('')
    setExamSource('existing')
    setAssignExamId('none')
    setNewExamFormat('mcq')
    setNewExamTitle('')
    setNewExamQuestionCount('10')
    setNewExamDuration('45')
    setNewExamDifficulty('mixed')
    setNewExamTotalScore('10')

    setAssignTargetType('class')
    setAssignSelectedStudentIds([])

    const d = new Date()
    d.setDate(d.getDate() + 7)
    d.setHours(23, 59, 0, 0)
    setAssignDueAt(d.toISOString().slice(0, 16))
    setAssignAllowLate(true)
    setNewExamPdfFile(null)
    setAssignmentDialogOpen(true)
  }

  const handleOpenEditAssignment = (assignment: any) => {
    setEditingAssignment(assignment)
    setCurrentStep(1)
    setAssignTitle(assignment.title || '')
    setAssignDesc(assignment.description || '')
    if (assignment.pdf_url) {
      setNewExamPdfFile({ name: 'File_De_Thi.pdf', size: '', dataUrl: assignment.pdf_url })
    } else {
      setNewExamPdfFile(null)
    }

    if (assignment.exam_id) {
      setExamSource('existing')
      setAssignExamId(String(assignment.exam_id))
    } else {
      setExamSource('none')
      setAssignExamId('none')
    }

    setAssignTargetType(assignment.is_whole_class ? 'class' : 'students')
    const studentIds = assignment.students_progress?.map((sp: any) => sp.student_id) || []
    setAssignSelectedStudentIds(studentIds)

    if (assignment.due_at) {
      try {
        const parsed = new Date(assignment.due_at)
        setAssignDueAt(parsed.toISOString().slice(0, 16))
      } catch {
        setAssignDueAt('')
      }
    } else {
      setAssignDueAt('')
    }
    setAssignAllowLate(assignment.allow_late ?? true)
    setAssignmentDialogOpen(true)
  }

  // Chuyển bước Wizard
  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!assignTitle.trim()) {
        toast.error('Vui lòng nhập tiêu đề bài tập!')
        return
      }
      if (!assignDueAt) {
        toast.error('Vui lòng chọn hạn chót nộp bài!')
        return
      }
      // Gợi ý tên đề thi nếu đang trống
      if (!newExamTitle) {
        setNewExamTitle(`Đề thi: ${assignTitle.trim()}`)
      }
      setCurrentStep(2)
    } else if (currentStep === 2) {
      if (examSource === 'existing' && assignExamId === 'none') {
        toast.error('Vui lòng chọn một đề thi trong danh sách hoặc chuyển sang hình thức khác!')
        return
      }
      if (examSource === 'create_new' && !newExamTitle.trim()) {
        toast.error('Vui lòng nhập tên đề thi mới!')
        return
      }
      setCurrentStep(3)
    } else if (currentStep === 3) {
      if (assignTargetType === 'students' && assignSelectedStudentIds.length === 0) {
        toast.error('Vui lòng chọn ít nhất một học sinh để giao bài!')
        return
      }
      setCurrentStep(4)
    }
  }

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  // Thêm/Xóa/Sửa câu hỏi TRẮC NGHIỆM khi tự soạn đề trong modal
  const handleAddMcqQuestionInModal = () => {
    const nextIdx = newMcqQuestions.length + 1
    setNewMcqQuestions((prev) => [
      ...prev,
      {
        content: `Câu ${nextIdx}: Nhập nội dung câu hỏi trắc nghiệm...`,
        score: 1.0,
        options: [
          { label: 'A', content: '', is_correct: true },
          { label: 'B', content: '', is_correct: false },
          { label: 'C', content: '', is_correct: false },
          { label: 'D', content: '', is_correct: false },
        ],
        solution: 'Hướng dẫn giải chi tiết...',
      }
    ])
  }

  const handleRemoveMcqQuestionInModal = (index: number) => {
    setNewMcqQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpdateMcqFieldInModal = (index: number, field: string, val: any) => {
    setNewMcqQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: val } : q))
    )
  }

  const handleUpdateMcqOptionInModal = (qIndex: number, optIndex: number, content: string) => {
    setNewMcqQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const updatedOpts = q.options.map((opt: any, oi: number) =>
          oi === optIndex ? { ...opt, content } : opt
        )
        return { ...q, options: updatedOpts }
      })
    )
  }

  const handleSetCorrectMcqOptionInModal = (qIndex: number, optIndex: number) => {
    setNewMcqQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const updatedOpts = q.options.map((opt: any, oi: number) => ({
          ...opt,
          is_correct: oi === optIndex,
        }))
        return { ...q, options: updatedOpts }
      })
    )
  }

  // Thêm/Xóa câu tự luận khi tạo đề tự luận trong modal
  const handleAddEssayQuestionInModal = () => {
    const nextIdx = newEssayQuestions.length + 1
    setNewEssayQuestions((prev) => [
      ...prev,
      {
        content: `Bài ${nextIdx} (2.0 điểm): Nhập nội dung câu hỏi tự luận tại đây...`,
        score: 2.0,
        solution: 'Hướng dẫn giải chi tiết...',
      }
    ])
  }

  const handleRemoveEssayQuestionInModal = (index: number) => {
    setNewEssayQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpdateEssayQuestionInModal = (index: number, field: string, val: any) => {
    setNewEssayQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: val } : q))
    )
  }

  // XÁC NHẬN HOÀN TẤT & GIAO BÀI (BƯỚC 4)
  const handleFinalSubmitAssignment = async () => {
    try {
      setIsSavingAssignment(true)
      let finalExamId: number | null = null

      // 1. Nếu người dùng chọn Tạo đề mới ngay trong modal
      if (examSource === 'create_new') {
        toast.info('Đang tạo đề thi mới cho bài tập...')
        if (newExamFormat === 'hybrid') {
          // Đề hỗn hợp cả Trắc nghiệm lẫn Tự luận
          const sumScore = newMcqQuestions.reduce((acc, q) => acc + (Number(q.score) || 1), 0) +
            newEssayQuestions.reduce((acc, q) => acc + (Number(q.score) || 1), 0)
          const examRes = await apiClient.post('/exams', {
            title: newExamTitle.trim() || assignTitle.trim(),
            grade: Number(selectedClass.grade || 9),
            duration_minutes: Number(newExamDuration),
            total_score: sumScore || Number(newExamTotalScore) || 10.0,
            difficulty: 'medium',
            type: 'test',
            visibility: 'private',
            questions: newMcqQuestions,
            essay_questions: newEssayQuestions,
            pdf_url: newExamPdfFile?.dataUrl || undefined,
          })
          finalExamId = examRes.data?.data?.id
        } else if (newExamFormat === 'mcq') {
          if (mcqInputMode === 'manual') {
            // Soạn đề trắc nghiệm thủ công (Form nhập đề)
            const sumScore = newMcqQuestions.reduce((acc, q) => acc + (Number(q.score) || 1), 0)
            const examRes = await apiClient.post('/exams', {
              title: newExamTitle.trim() || assignTitle.trim(),
              grade: Number(selectedClass.grade || 9),
              duration_minutes: Number(newExamDuration),
              total_score: sumScore || 10.0,
              difficulty: 'medium',
              type: 'test',
              visibility: 'private',
              questions: newMcqQuestions,
              pdf_url: newExamPdfFile?.dataUrl || undefined,
            })
            finalExamId = examRes.data?.data?.id
          } else {
            // Tạo đề trắc nghiệm tự động từ ngân hàng
            const examRes = await apiClient.post('/exams/generate', {
              title: newExamTitle.trim() || assignTitle.trim(),
              grade: Number(selectedClass.grade || 9),
              question_count: Number(newExamQuestionCount),
              duration_minutes: Number(newExamDuration),
              difficulty: newExamDifficulty,
              total_score: Number(newExamTotalScore),
              visibility: 'private',
              pdf_url: newExamPdfFile?.dataUrl || undefined,
            })
            finalExamId = examRes.data?.data?.id
          }
        } else {
          // Tạo đề tự luận
          const examRes = await apiClient.post('/exams', {
            title: newExamTitle.trim() || assignTitle.trim(),
            grade: Number(selectedClass.grade || 9),
            duration_minutes: Number(newExamDuration),
            total_score: Number(newExamTotalScore),
            difficulty: 'medium',
            type: 'test',
            visibility: 'private',
            essay_questions: newEssayQuestions,
            pdf_url: newExamPdfFile?.dataUrl || undefined,
          })
          finalExamId = examRes.data?.data?.id
        }
      } else if (examSource === 'existing' && assignExamId !== 'none') {
        finalExamId = Number(assignExamId)
      }

      // 2. Tạo đối tượng targets
      const targets = assignTargetType === 'class'
        ? [{ target_type: 'class', target_id: selectedClass.id }]
        : assignSelectedStudentIds.map((sid) => ({ target_type: 'student', target_id: sid }))

      const payload = {
        title: assignTitle.trim(),
        description: assignDesc.trim(),
        exam_id: finalExamId,
        due_at: assignDueAt ? new Date(assignDueAt).toISOString() : new Date().toISOString(),
        allow_late: assignAllowLate,
        targets,
        pdf_url: newExamPdfFile?.dataUrl || undefined,
      }

      if (editingAssignment) {
        const res = await apiClient.put(`/assignments/${editingAssignment.id}`, payload)
        toast.success(res.data?.message || 'Đã cập nhật bài tập thành công!')
      } else {
        const res = await apiClient.post('/assignments', payload)
        toast.success(res.data?.message || 'Đã giao bài tập mới thành công cho lớp!')
      }

      setAssignmentDialogOpen(false)
      fetchClassAssignments(selectedClass.id)
      fetchAvailableExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Giao bài tập thất bại.')
    } finally {
      setIsSavingAssignment(false)
    }
  }

  // Xóa bài tập
  const handleDeleteAssignment = async (assignment: any) => {
    if (!confirm(`Bạn có chắc muốn xóa bài tập "${assignment.title}"? Dữ liệu bài nộp của học sinh cũng sẽ bị xóa.`)) return

    try {
      await apiClient.delete(`/assignments/${assignment.id}`)
      toast.success('Đã xóa bài tập thành công.')
      fetchClassAssignments(selectedClass.id)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa bài tập thất bại.')
    }
  }

  // Xem chi tiết bài làm của học sinh
  const handleOpenSubmissionDetail = async (submissionId: number) => {
    try {
      setLoadingSubmission(true)
      setReviewModalOpen(true)
      setQuestionFilter('all')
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

  // Chấm điểm cho học sinh
  const handleSaveGrade = async () => {
    if (!gradeScore || isNaN(Number(gradeScore))) {
      toast.error('Vui lòng nhập điểm số hợp lệ (ví dụ: 8.5)')
      return
    }

    try {
      setIsGrading(true)
      await apiClient.post('/grades', {
        submission_id: submissionDetail.id,
        total_score: Number(gradeScore),
        feedback: gradeFeedback,
      })
      toast.success('Đã lưu điểm và nhận xét cho học sinh thành công!')
      setSubmissionDetail((prev: any) => ({
        ...prev,
        score: Number(gradeScore),
        status: 'graded',
        feedback: gradeFeedback,
      }))
      if (selectedClass?.id) {
        fetchClassAssignments(selectedClass.id)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lưu điểm thất bại.')
    } finally {
      setIsGrading(false)
    }
  }

  // Checkbox toggle học sinh khi giao bài
  const handleToggleStudentSelection = (studentId: number) => {
    setAssignSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    )
  }

  const handleSelectAllStudents = () => {
    if (!selectedClass?.students) return
    const allIds = selectedClass.students.map((s: any) => s.id)
    setAssignSelectedStudentIds(allIds)
  }

  const handleDeselectAllStudents = () => {
    setAssignSelectedStudentIds([])
  }

  const selectedExamObj = availableExams.find((e) => String(e.id) === String(assignExamId))

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <School className="h-7 w-7 text-indigo-600" /> Quản lý Lớp học & Bài tập
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Giao bài tập từng bước (Step-by-Step), tạo đề nhanh trong modal hoặc chọn đề có sẵn, xem chi tiết kết quả làm bài
          </p>
        </div>

        <Button
          onClick={() => setCreateClassOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-10 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Tạo lớp học mới
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">Đang tải danh sách lớp học...</div>
      ) : classes.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-300 p-12 text-center">
          <School className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-sm">Chưa có lớp học nào</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Hãy tạo lớp học đầu tiên và thêm học sinh theo email để bắt đầu giao bài tập.
          </p>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
            onClick={() => setCreateClassOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1.5" /> Tạo lớp học ngay
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* CỘT TRÁI: DANH SÁCH LỚP HỌC */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
              Lớp học của bạn ({classes.length})
            </h2>

            {classes.map((c) => {
              const isSelected = selectedClass?.id === c.id
              return (
                <Card
                  key={c.id}
                  onClick={() => setSelectedClass(c)}
                  className={`border cursor-pointer transition-all rounded-2xl ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/30 shadow-md'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] bg-indigo-100 text-indigo-700 font-bold">
                          Toán {c.grade}
                        </Badge>
                        <span className="font-bold text-sm text-slate-900">{c.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {c.description || 'Không có ghi chú.'}
                      </p>
                      <div className="text-[11px] text-indigo-600 font-semibold flex items-center gap-1 pt-1">
                        <Users className="h-3 w-3" /> {c.students?.length ?? c.students_count ?? 0} học sinh
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-red-600 h-8 px-2"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteClass(c)
                      }}
                      title="Xóa lớp học"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              )
            })}

            {/* Mục đặc biệt: Chấm bài & Quản lý bài tập giao riêng cho học sinh */}
            <div className="pt-2 border-t border-slate-200/80">
              <Card
                onClick={() => {
                  setSelectedClass({
                    id: 'individual',
                    name: 'Bài tập giao riêng cho học sinh',
                    grade: 'Toán',
                    description: 'Danh sách các bài tập chỉ định giao riêng cho từng học sinh và theo dõi chấm bài',
                    students: []
                  })
                  setActiveTab('assignments')
                }}
                className={`border cursor-pointer transition-all rounded-2xl ${
                  selectedClass?.id === 'individual'
                    ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/50 shadow-md'
                    : 'border-slate-200 hover:border-purple-300 hover:bg-purple-50/20'
                }`}
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="text-[10px] bg-purple-100 text-purple-800 border-purple-200 font-bold">
                        Cá nhân
                      </Badge>
                      <span className="font-bold text-sm text-slate-900">Bài tập giao riêng cho học sinh</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      Chấm bài và theo dõi bài làm của học sinh giao riêng
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* CỘT PHẢI: CHI TIẾT LỚP HỌC (TABS: BÀI TẬP ĐÃ GIAO / DANH SÁCH HỌC SINH) */}
          <div className="lg:col-span-2 space-y-4">
            {selectedClass ? (
              <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden">
                <CardHeader className="bg-slate-50/80 border-b border-slate-200/80 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {selectedClass.id === 'individual' ? (
                          <Badge className="bg-purple-600 text-white text-xs">Giao riêng cho học sinh</Badge>
                        ) : (
                          <Badge className="bg-indigo-600 text-white text-xs">Khối {selectedClass.grade}</Badge>
                        )}
                        <CardTitle className="text-base font-bold text-slate-900">{selectedClass.name}</CardTitle>
                      </div>
                      <CardDescription className="text-xs text-slate-500 mt-1">
                        {selectedClass.description || 'Theo dõi bài tập đã giao và học sinh trong lớp này'}
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                      {selectedClass.id === 'individual' ? (
                        <Button
                          onClick={handleOpenCreateAssignment}
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 h-9 shadow-xs"
                        >
                          <Plus className="h-4 w-4" /> Giao bài tập mới
                        </Button>
                      ) : activeTab === 'assignments' ? (
                        <Button
                          onClick={handleOpenCreateAssignment}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9 shadow-xs"
                        >
                          <Plus className="h-4 w-4" /> Giao bài tập cho lớp
                        </Button>
                      ) : (
                        <Button
                          onClick={() => setAddStudentOpen(true)}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9"
                        >
                          <UserPlus className="h-4 w-4" /> Thêm học sinh bằng Email
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* TABS CHUYỂN ĐỔI: BÀI TẬP ĐÃ GIAO / HỌC SINH */}
                  {selectedClass.id !== 'individual' && (
                    <div className="flex items-center gap-2 pt-3 border-t border-slate-200/60 mt-3">
                      <button
                        onClick={() => setActiveTab('assignments')}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                          activeTab === 'assignments'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Bài tập đã giao ({classAssignments.length})
                      </button>

                      <button
                        onClick={() => setActiveTab('students')}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                          activeTab === 'students'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <Users className="h-3.5 w-3.5" />
                        Danh sách Học sinh ({selectedClass.students?.length ?? selectedClass.students_count ?? 0})
                      </button>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="p-0">
                  {/* TAB 1: BÀI TẬP ĐÃ GIAO CHO LỚP */}
                  {activeTab === 'assignments' && (
                    <div className="p-4 space-y-4">
                      {loadingAssignments ? (
                        <div className="text-center py-12 text-xs text-slate-400">
                          Đang tải danh sách bài tập đã giao...
                        </div>
                      ) : classAssignments.length === 0 ? (
                        <div className="text-center py-12 text-slate-400 space-y-3">
                          <BookOpen className="h-10 w-10 mx-auto text-slate-300" />
                          <p className="text-xs font-semibold text-slate-600">Lớp học này chưa có bài tập nào được giao.</p>
                          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                            Nhấn nút <strong>"Giao bài tập cho lớp"</strong> ở trên để tạo bài tập theo từng bước (Step by Step).
                          </p>
                          <Button
                            size="sm"
                            onClick={handleOpenCreateAssignment}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-8 mt-2"
                          >
                            <Plus className="h-3.5 w-3.5" /> Giao bài tập ngay
                          </Button>
                        </div>
                      ) : (
                        classAssignments.map((assignment: any) => (
                          <div
                            key={assignment.id}
                            className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs space-y-3"
                          >
                            {/* Header Bài tập & Action buttons: Sửa / Xóa */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-sm text-slate-900">{assignment.title}</span>
                                  
                                  {assignment.is_whole_class ? (
                                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                                      ✓ Giao cho cả lớp
                                    </Badge>
                                  ) : (
                                    <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px] font-bold">
                                      Giao riêng ({assignment.assigned_student_names?.length || 0} học sinh)
                                    </Badge>
                                  )}

                                  {assignment.exam ? (
                                    <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-200">
                                      Đề thi: {assignment.exam.title} ({assignment.exam.duration_minutes || 45}p)
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-[10px] text-slate-600 border-slate-200">
                                      Tự luận / Nộp bài làm
                                    </Badge>
                                  )}
                                </div>

                                {!assignment.is_whole_class && (
                                  <p className="text-[11px] text-purple-700 font-medium">
                                    <span className="font-semibold">Học sinh được giao: </span>
                                    {assignment.assigned_student_names?.join(', ') || 'Chưa chọn học sinh'}
                                  </p>
                                )}

                                <p className="text-xs text-slate-500 line-clamp-2">{assignment.description || 'Không có mô tả chi tiết.'}</p>
                              </div>

                              <div className="flex items-center gap-2 sm:self-start">
                                <div className="text-right">
                                  <Badge variant="secondary" className="text-xs bg-slate-100 text-slate-700 font-semibold">
                                    Đã nộp: {assignment.submitted_count} / {assignment.total_assigned}
                                  </Badge>
                                  <div className="text-[11px] text-slate-400 mt-1 flex items-center sm:justify-end gap-1">
                                    <Clock className="h-3 w-3 text-rose-500" />
                                    Hạn: {assignment.due_at || 'Không có'}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                                    onClick={() => handleOpenEditAssignment(assignment)}
                                    title="Chỉnh sửa bài tập"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                    onClick={() => handleDeleteAssignment(assignment)}
                                    title="Xóa bài tập này"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            </div>

                            {/* Bảng danh sách học sinh và trạng thái nộp bài */}
                            <div className="rounded-lg border border-slate-100 overflow-hidden">
                              <Table>
                                <TableHeader className="bg-slate-50 text-[11px]">
                                  <TableRow>
                                    <TableHead className="py-2 text-slate-600">Học sinh</TableHead>
                                    <TableHead className="py-2 text-slate-600">Trạng thái làm bài</TableHead>
                                    <TableHead className="py-2 text-slate-600">Điểm số</TableHead>
                                    <TableHead className="py-2 text-slate-600">Thời gian nộp</TableHead>
                                    <TableHead className="py-2 text-slate-600 text-right">Xem bài làm</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody className="text-xs">
                                  {assignment.students_progress && assignment.students_progress.length > 0 ? (
                                    assignment.students_progress.map((sp: any) => (
                                      <TableRow key={sp.student_id} className="hover:bg-slate-50/60">
                                        <TableCell className="py-2.5">
                                          <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6 border border-slate-200">
                                              <AvatarImage src={sp.student_avatar} />
                                              <AvatarFallback className="text-[10px] bg-indigo-50 text-indigo-700">
                                                {sp.student_name?.charAt(0) || 'H'}
                                              </AvatarFallback>
                                            </Avatar>
                                            <div>
                                              <span className="font-semibold text-slate-900">{sp.student_name}</span>
                                              <span className="text-[10px] text-slate-400 block font-mono">
                                                {sp.student_email}
                                              </span>
                                            </div>
                                          </div>
                                        </TableCell>

                                        <TableCell className="py-2.5">
                                          {sp.status === 'graded' ? (
                                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                                              ● Đã chấm điểm
                                            </Badge>
                                          ) : sp.status === 'submitted' ? (
                                            <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[10px]">
                                              ● Đã nộp bài
                                            </Badge>
                                          ) : (
                                            <Badge variant="outline" className="text-slate-400 text-[10px]">
                                              ○ Chưa nộp
                                            </Badge>
                                          )}
                                        </TableCell>

                                        <TableCell className="py-2.5 font-bold">
                                          {sp.status === 'graded' && sp.score !== null ? (
                                            <span className="text-emerald-700 font-bold">{sp.score} / 10đ</span>
                                          ) : sp.status === 'submitted' && sp.score !== null ? (
                                            <span className="text-indigo-600 text-[11px] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 font-medium" title="Điểm trắc nghiệm tự động (chờ bạn xác nhận chấm)">
                                              Máy chấm: {sp.score}đ
                                            </span>
                                          ) : (
                                            <span className="text-slate-400 font-normal">-</span>
                                          )}
                                        </TableCell>

                                        <TableCell className="py-2.5 text-slate-500 text-[11px]">
                                          {sp.submitted_at || '-'}
                                          {sp.is_late && (
                                            <span className="text-rose-500 font-semibold ml-1">(Trễ hạn)</span>
                                          )}
                                        </TableCell>

                                        <TableCell className="py-2.5 text-right">
                                          {sp.submission_id ? (
                                            sp.status === 'graded' ? (
                                              <Button
                                                size="sm"
                                                onClick={() => handleOpenSubmissionDetail(sp.submission_id)}
                                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs h-7 px-2.5 gap-1 border border-emerald-200"
                                              >
                                                <CheckSquare className="h-3.5 w-3.5" /> Xem lại / Sửa điểm
                                              </Button>
                                            ) : (
                                              <Button
                                                size="sm"
                                                onClick={() => handleOpenSubmissionDetail(sp.submission_id)}
                                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-7 px-2.5 gap-1 shadow-xs"
                                              >
                                                <CheckSquare className="h-3.5 w-3.5" /> Chấm bài ngay
                                              </Button>
                                            )
                                          ) : (
                                            <span className="text-slate-300 text-[11px] italic">Chưa có bài</span>
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    ))
                                  ) : (
                                    <TableRow>
                                      <TableCell colSpan={5} className="text-center py-6 text-slate-400 text-xs">
                                        Không có học sinh nào được giao bài tập này.
                                      </TableCell>
                                    </TableRow>
                                  )}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* TAB 2: DANH SÁCH HỌC SINH TRONG LỚP */}
                  {activeTab === 'students' && (
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="text-xs font-semibold text-slate-600">Học sinh</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-600">Email</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-600">Trạng thái</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-600 text-right">Hành động</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedClass.students && selectedClass.students.length > 0 ? (
                          selectedClass.students.map((student: any) => (
                            <TableRow key={student.id} className="hover:bg-slate-50/60">
                              <TableCell>
                                <div className="flex items-center gap-2.5">
                                  <Avatar className="h-8 w-8 border border-slate-200">
                                    <AvatarImage src={student.avatar} />
                                    <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-xs">
                                      {student.name?.charAt(0)?.toUpperCase() || 'H'}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="font-semibold text-xs text-slate-900">{student.name}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs text-slate-600 font-mono">
                                {student.email}
                              </TableCell>
                              <TableCell>
                                {student.is_active ? (
                                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                                    ● Đang học
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-slate-400 text-[10px]">
                                    Tạm khóa
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleRemoveStudent(student)}
                                  className="h-8 px-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50"
                                  title="Xóa khỏi lớp này"
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Bỏ khỏi lớp
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-12 text-xs text-slate-400">
                              Lớp học chưa có học sinh nào. Hãy nhấn nút <strong>"Thêm học sinh bằng Email"</strong> ở trên để thêm học sinh vào lớp.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-16 text-xs text-slate-400">
                Chọn một lớp học ở danh sách bên trái để xem chi tiết.
              </div>
            )}
          </div>
        </div>
      )}

      {/* DIALOG: TẠO LỚP HỌC MỚI */}
      <Dialog open={createClassOpen} onOpenChange={setCreateClassOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <School className="h-5 w-5 text-indigo-600" /> Tạo lớp học mới
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Nhập tên lớp và chọn khối học để quản lý học sinh và bài tập
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateClass} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Tên lớp học *</label>
              <Input
                placeholder="Ví dụ: Lớp 9A1 - Ôn thi Chuyên Toán"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Khối lớp *</label>
              <Select value={classGrade} onValueChange={setClassGrade}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Chọn khối" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">Toán Lớp 6</SelectItem>
                  <SelectItem value="7">Toán Lớp 7</SelectItem>
                  <SelectItem value="8">Toán Lớp 8</SelectItem>
                  <SelectItem value="9">Toán Lớp 9</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Ghi chú / Mô tả</label>
              <Input
                placeholder="Ví dụ: Nhóm học sinh bồi dưỡng học kỳ 2"
                value={classDesc}
                onChange={(e) => setClassDesc(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setCreateClassOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmittingClass}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
              >
                {isSubmittingClass ? 'Đang tạo...' : 'Tạo lớp học'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: THÊM HỌC SINH THEO EMAIL */}
      <Dialog open={addStudentOpen} onOpenChange={setAddStudentOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-indigo-600" /> Thêm học sinh vào lớp {selectedClass?.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Nhập email học sinh. Nếu học sinh chưa có tài khoản, hệ thống sẽ tự động tạo tài khoản với mật khẩu mặc định (123456).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddStudent} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Email học sinh *</label>
              <Input
                type="email"
                placeholder="hocsinh@example.com"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="text-xs h-9 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Họ và tên học sinh (tùy chọn)</label>
              <Input
                placeholder="Ví dụ: Nguyễn Văn An"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setAddStudentOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmittingStudent}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
              >
                {isSubmittingStudent ? 'Đang thêm...' : 'Thêm học sinh'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* WIZARD STEP BY STEP: GIAO BÀI TẬP MỚI / CHỈNH SỬA BÀI TẬP */}
      {/* ========================================================================= */}
      <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
        <DialogContent
          className="sm:max-w-2xl max-h-[92vh] overflow-y-auto"
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          {/* HEADER & STEP INDICATOR */}
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-indigo-600" />
                  {editingAssignment ? `Chỉnh sửa bài tập: ${editingAssignment.title}` : `Giao bài tập cho ${selectedClass?.name}`}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Thực hiện theo từng bước để cấu hình bài tập, đề thi và đối tượng giao bài
                </DialogDescription>
              </div>

              <Badge className="bg-indigo-100 text-indigo-800 text-xs font-bold px-2 py-0.5">
                Bước {currentStep} / 4
              </Badge>
            </div>

            {/* THANH STEP BY STEP INDICATOR */}
            <div className="grid grid-cols-4 gap-2 pt-3">
              {[
                { step: 1, label: 'Thông tin' },
                { step: 2, label: 'Chọn/Tạo đề' },
                { step: 3, label: 'Đối tượng' },
                { step: 4, label: 'Xác nhận' }
              ].map((s) => (
                <div
                  key={s.step}
                  onClick={() => {
                    // Cho phép nhảy về các bước trước
                    if (s.step < currentStep) setCurrentStep(s.step)
                  }}
                  className={`text-center py-1.5 px-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                    currentStep === s.step
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : currentStep > s.step
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {currentStep > s.step ? `✓ ${s.label}` : `${s.step}. ${s.label}`}
                </div>
              ))}
            </div>
          </DialogHeader>

          {/* NỘI DUNG TỪNG BƯỚC */}
          <div className="py-3">
            {/* ------------------------------------------------------------- */}
            {/* BƯỚC 1: THÔNG TIN CƠ BẢN BÀI TẬP */}
            {/* ------------------------------------------------------------- */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tiêu đề bài tập *</label>
                  <Input
                    placeholder="Ví dụ: Bài tập tuần 12: Đa thức & Căn thức bậc hai"
                    value={assignTitle}
                    onChange={(e) => setAssignTitle(e.target.value)}
                    className="text-xs h-9"
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Hướng dẫn / Yêu cầu làm bài</label>
                  <Textarea
                    rows={4}
                    placeholder="Ví dụ: Các em hoàn thành bài làm cẩn thận, chú ý trình bày các bước biến đổi và nộp bài trước hạn chót..."
                    value={assignDesc}
                    onChange={(e) => setAssignDesc(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Hạn chót nộp bài *</label>
                    <Input
                      type="datetime-local"
                      value={assignDueAt}
                      onChange={(e) => setAssignDueAt(e.target.value)}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="allowLate"
                      checked={assignAllowLate}
                      onChange={(e) => setAssignAllowLate(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="allowLate" className="text-xs font-medium text-slate-700 cursor-pointer">
                      Cho phép nộp muộn sau hạn chót (hệ thống sẽ đánh dấu nộp trễ)
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* BƯỚC 2: CHỌN ĐỀ CÓ SẴN HOẶC TẠO ĐỀ THI MỚI NGAY TRONG MODAL */}
            {/* ------------------------------------------------------------- */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-800 block">
                  Chọn hình thức làm bài & Đề thi cho học sinh:
                </label>

                {/* 3 LỰA CHỌN LỚN: CHỌN ĐỀ CÓ SẴN / TẠO ĐỀ MỚI / TỰ LUẬN NỘP ẢNH */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExamSource('existing')}
                    className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                      examSource === 'existing'
                        ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-indigo-900 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="h-4 w-4 text-indigo-600" /> Chọn đề có sẵn
                      </span>
                      {examSource === 'existing' && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Chọn từ ngân hàng đề thi đã tạo của bạn
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExamSource('create_new')}
                    className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                      examSource === 'create_new'
                        ? 'border-purple-600 bg-purple-50/60 ring-2 ring-purple-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-purple-900 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Wand2 className="h-4 w-4 text-purple-600" /> Tạo đề mới ngay
                      </span>
                      {examSource === 'create_new' && <Check className="h-3.5 w-3.5 text-purple-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Tạo đề Trắc nghiệm hoặc Tự luận trực tiếp tại đây
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExamSource('none')
                      setAssignExamId('none')
                    }}
                    className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                      examSource === 'none'
                        ? 'border-rose-600 bg-rose-50/60 ring-2 ring-rose-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-rose-900 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <FileUp className="h-4 w-4 text-rose-600" /> Upload đề từ PDF
                      </span>
                      {examSource === 'none' && <Check className="h-3.5 w-3.5 text-rose-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Tải file PDF đề bài, học sinh làm và chụp ảnh nộp lên
                    </p>
                  </button>
                </div>

                {/* 1. NẾU CHỌN ĐỀ CÓ SẴN TỪ QUẢN LÝ ĐỀ THI */}
                {examSource === 'existing' && (
                  <div className="border border-slate-200 bg-slate-50/60 p-3.5 rounded-xl space-y-2.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Chọn đề thi từ danh sách:
                    </label>
                    <Select value={assignExamId} onValueChange={setAssignExamId}>
                      <SelectTrigger className="text-xs h-9 bg-white">
                        <SelectValue placeholder="-- Chọn một đề thi trong danh sách --" />
                      </SelectTrigger>
                      <SelectContent className="max-h-56">
                        <SelectItem value="none">-- Chưa chọn đề thi --</SelectItem>
                        {availableExams.map((exam) => (
                          <SelectItem key={exam.id} value={String(exam.id)}>
                            [Toán {exam.grade}] {exam.title} ({exam.duration_minutes || 45}p - {exam.questions_count ?? 10} câu)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {selectedExamObj && (
                      <div className="p-3 bg-white border border-indigo-100 rounded-lg text-xs space-y-1">
                        <div className="font-bold text-indigo-900 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
                          Đã chọn: {selectedExamObj.title}
                        </div>
                        <p className="text-slate-500 text-[11px]">
                          Khối {selectedExamObj.grade} • Thời gian: {selectedExamObj.duration_minutes} phút • Thang điểm: {selectedExamObj.total_score}đ
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. NẾU TẠO ĐỀ MỚI NGAY TRONG MODAL */}
                {examSource === 'create_new' && (
                  <div className="border border-purple-200 bg-purple-50/30 p-3.5 rounded-xl space-y-3">
                    {/* BANNER AI QUÉT PDF THÀNH ĐỀ THI */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-purple-100/90 via-indigo-50 to-blue-50 border border-purple-200 rounded-xl shadow-2xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <Sparkles className="h-4 w-4 text-amber-300" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-purple-950">✨ Soạn đề tự động bằng Gemini AI (PDF):</p>
                          <p className="text-[10px] text-purple-700">Tải PDF lên, AI tự trích xuất cả Trắc nghiệm & Tự luận</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="file"
                          id="modal-ai-scan-pdf-input"
                          accept="application/pdf,.pdf"
                          onChange={handleSelectPdfAndScanInModal}
                          className="hidden"
                          disabled={isModalScanningAi}
                        />
                        <label
                          htmlFor="modal-ai-scan-pdf-input"
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 cursor-pointer shadow-2xs transition-all ${
                            isModalScanningAi ? 'opacity-70 pointer-events-none' : ''
                          }`}
                        >
                          {isModalScanningAi ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Đang quét PDF...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                              Chọn PDF quét AI
                            </>
                          )}
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-purple-600" /> Cấu hình đề thi mới:
                      </span>

                      {/* Chọn Trắc nghiệm, Tự luận hoặc Hỗn hợp */}
                      <div className="flex gap-1.5 p-1 bg-white border rounded-lg">
                        <button
                          type="button"
                          onClick={() => setNewExamFormat('mcq')}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            newExamFormat === 'mcq' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                          }`}
                        >
                          Trắc nghiệm
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewExamFormat('essay')}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            newExamFormat === 'essay' ? 'bg-purple-600 text-white' : 'text-slate-600'
                          }`}
                        >
                          Tự luận
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewExamFormat('hybrid')}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            newExamFormat === 'hybrid' ? 'bg-indigo-700 text-white shadow-2xs ring-1 ring-indigo-400' : 'text-slate-600'
                          }`}
                        >
                          Hỗn hợp (TN & TL)
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">Tên đề thi mới *</label>
                      <Input
                        placeholder="Ví dụ: Đề kiểm tra 45p Toán 9 - Chương 1"
                        value={newExamTitle}
                        onChange={(e) => setNewExamTitle(e.target.value)}
                        className="text-xs h-8 bg-white"
                      />
                    </div>

                    {/* CẤU HÌNH & FORM NHẬP ĐỀ THI TRẮC NGHIỆM */}
                    {(newExamFormat === 'mcq' || newExamFormat === 'hybrid') && (
                      <div className="space-y-3">
                        {/* Lựa chọn chế độ: Soạn câu hỏi trực tiếp (Form nhập đề) hoặc Sinh tự động */}
                        <div className="flex items-center justify-between border-b pb-2 pt-1">
                          <span className="text-[11px] font-bold text-slate-700">Chế độ tạo câu hỏi:</span>
                          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg">
                            <button
                              type="button"
                              onClick={() => setMcqInputMode('manual')}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                                mcqInputMode === 'manual'
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              ✍️ Form nhập đề (Soạn câu hỏi)
                            </button>
                            <button
                              type="button"
                              onClick={() => setMcqInputMode('auto')}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                                mcqInputMode === 'auto'
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              ⚡ Sinh tự động từ ngân hàng
                            </button>
                          </div>
                        </div>

                        {/* THỜI GIAN LÀM BÀI */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-slate-600">Thời gian làm bài (phút):</label>
                            <Input
                              type="number"
                              value={newExamDuration}
                              onChange={(e) => setNewExamDuration(e.target.value)}
                              className="text-xs h-8 bg-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-slate-600">Thang điểm tổng kết:</label>
                            <Input
                              type="number"
                              value={newExamTotalScore}
                              onChange={(e) => setNewExamTotalScore(e.target.value)}
                              className="text-xs h-8 bg-white"
                            />
                          </div>
                        </div>

                        {/* 1. FORM NHẬP ĐỀ TRẮC NGHIỆM TRỰC TIẾP TỪNG CÂU */}
                        {mcqInputMode === 'manual' && (
                          <div className="space-y-3 pt-1">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                                <ListChecks className="h-4 w-4 text-indigo-600" />
                                Danh sách câu hỏi trắc nghiệm ({newMcqQuestions.length} câu):
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                onClick={handleAddMcqQuestionInModal}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-7 px-2.5 gap-1"
                              >
                                <Plus className="h-3 w-3" /> Thêm câu hỏi
                              </Button>
                            </div>

                            <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                              {newMcqQuestions.map((q, qIdx) => (
                                <div key={qIdx} className="p-3 border rounded-xl bg-white shadow-xs space-y-2.5 text-xs">
                                  {/* Header câu hỏi */}
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-indigo-950 text-xs">Câu {qIdx + 1}</span>
                                      <Badge variant="outline" className="text-[10px] text-indigo-600 border-indigo-200">
                                        Trắc nghiệm 4 lựa chọn
                                      </Badge>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <div className="flex items-center gap-1">
                                        <span className="text-[10px] text-slate-500">Điểm:</span>
                                        <Input
                                          type="number"
                                          step="0.5"
                                          value={q.score}
                                          onChange={(e) => handleUpdateMcqFieldInModal(qIdx, 'score', Number(e.target.value))}
                                          className="w-14 h-6 text-[11px] font-bold"
                                        />
                                      </div>
                                      {newMcqQuestions.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveMcqQuestionInModal(qIdx)}
                                          className="text-red-500 hover:text-red-700 p-1"
                                          title="Xóa câu hỏi này"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* Nội dung câu hỏi với Bàn phím ảo iMathEQ */}
                                  <div className="space-y-1">
                                    <MathTextarea
                                      label="Nội dung đề bài *"
                                      rows={2}
                                      value={q.content}
                                      onChange={(e) => handleUpdateMcqFieldInModal(qIdx, 'content', e.target.value)}
                                      className="text-xs"
                                      placeholder="Ví dụ: Cho tam giác ABC vuông tại A có AB = 3cm, AC = 4cm (nhấn vào đây để mở Bàn phím Toán)..."
                                    />
                                  </div>

                                  {/* 4 Phương án A, B, C, D */}
                                  <div className="space-y-1.5 pt-1">
                                    <label className="text-[11px] font-semibold text-slate-700 block">
                                      Các phương án trả lời (Tick vào nút tròn để chọn Đáp án đúng):
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {q.options?.map((opt: any, optIdx: number) => (
                                        <div
                                          key={optIdx}
                                          onClick={() => handleSetCorrectMcqOptionInModal(qIdx, optIdx)}
                                          className={`p-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition-all ${
                                            opt.is_correct
                                              ? 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-400'
                                              : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 transition-all ${
                                              opt.is_correct
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-slate-200 text-slate-600'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                          <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                                            <MathInput
                                              value={opt.content}
                                              onChange={(e) => handleUpdateMcqOptionInModal(qIdx, optIdx, e.target.value)}
                                              placeholder={`Phương án ${opt.label}...`}
                                              className="h-7 text-xs bg-white"
                                            />
                                          </div>
                                          {opt.is_correct && (
                                            <span className="text-[10px] text-emerald-700 font-bold shrink-0">
                                              ✓ Đúng
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Lời giải chi tiết */}
                                  <div className="space-y-1 pt-1">
                                    <label className="text-[11px] font-semibold text-slate-600">Lời giải chi tiết / Hướng dẫn giải:</label>
                                    <Textarea
                                      rows={2}
                                      value={q.solution}
                                      onChange={(e) => handleUpdateMcqFieldInModal(qIdx, 'solution', e.target.value)}
                                      className="text-xs"
                                      placeholder="Nhập lời giải hoặc công thức áp dụng để học sinh đối chiếu sau khi làm xong..."
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 2. CHẾ ĐỘ SINH ĐỀ TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI */}
                        {mcqInputMode === 'auto' && (
                          <div className="p-3 border border-indigo-200 bg-white rounded-xl space-y-3">
                            <span className="text-xs font-bold text-indigo-950 block">⚡ Cấu hình sinh đề tự động từ ngân hàng:</span>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Số lượng câu hỏi</label>
                                <Select value={newExamQuestionCount} onValueChange={setNewExamQuestionCount}>
                                  <SelectTrigger className="text-xs h-8 bg-white"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="5">5 câu (Kiểm tra 15p)</SelectItem>
                                    <SelectItem value="10">10 câu (Chuẩn 45p)</SelectItem>
                                    <SelectItem value="15">15 câu</SelectItem>
                                    <SelectItem value="20">20 câu (Học kỳ)</SelectItem>
                                    <SelectItem value="40">40 câu (Thi thử vào 10)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Độ khó câu hỏi</label>
                                <Select value={newExamDifficulty} onValueChange={setNewExamDifficulty}>
                                  <SelectTrigger className="text-xs h-8 bg-white"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="mixed">Hỗn hợp (40% dễ, 40% vừa, 20% khó)</SelectItem>
                                    <SelectItem value="easy">Cơ bản (Dễ)</SelectItem>
                                    <SelectItem value="medium">Trung bình</SelectItem>
                                    <SelectItem value="hard">Nâng cao (Khó)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-500 italic">
                              Hệ thống sẽ tự động bốc ngẫu nhiên các câu hỏi đạt chuẩn từ ngân hàng Toán THCS theo khối lớp của lớp học này.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* CẤU HÌNH & FORM NHẬP ĐỀ THI TỰ LUẬN HOẶC HỖN HỢP */}
                    {(newExamFormat === 'essay' || newExamFormat === 'hybrid') && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                            <FileSignature className="h-4 w-4 text-purple-600" />
                            Form soạn đề tự luận ({newEssayQuestions.length} câu):
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleAddEssayQuestionInModal}
                            className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5 gap-1"
                          >
                            <Plus className="h-3 w-3" /> Thêm câu tự luận
                          </Button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-slate-600">Thời gian làm bài (phút):</label>
                            <Input
                              type="number"
                              value={newExamDuration}
                              onChange={(e) => setNewExamDuration(e.target.value)}
                              className="text-xs h-8 bg-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-slate-600">Thang điểm tổng kết:</label>
                            <Input
                              type="number"
                              value={newExamTotalScore}
                              onChange={(e) => setNewExamTotalScore(e.target.value)}
                              className="text-xs h-8 bg-white"
                            />
                          </div>
                        </div>

                        <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                          {newEssayQuestions.map((eq, idx) => (
                            <div key={idx} className="p-3 border rounded-xl bg-white space-y-2.5 text-xs shadow-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800 text-xs">Câu tự luận {idx + 1}</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-slate-400">Điểm:</span>
                                  <Input
                                    type="number"
                                    step="0.5"
                                    value={eq.score}
                                    onChange={(e) => handleUpdateEssayQuestionInModal(idx, 'score', Number(e.target.value))}
                                    className="w-14 h-6 text-[11px] font-bold text-purple-700 text-center"
                                  />
                                  {newEssayQuestions.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveEssayQuestionInModal(idx)}
                                      className="text-red-500 hover:text-red-700 p-1"
                                      title="Xóa câu này"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1">
                                <MathTextarea
                                  label="Đề bài câu hỏi tự luận *"
                                  rows={2}
                                  value={eq.content}
                                  onChange={(e) => handleUpdateEssayQuestionInModal(idx, 'content', e.target.value)}
                                  className="text-xs"
                                  placeholder="Nhập nội dung đề bài (nhấn vào đây để mở Bàn phím Toán)..."
                                />
                              </div>

                              <div className="space-y-1">
                                <MathTextarea
                                  label="Hướng dẫn giải & Barem biểu điểm:"
                                  rows={2}
                                  value={eq.solution}
                                  onChange={(e) => handleUpdateEssayQuestionInModal(idx, 'solution', e.target.value)}
                                  className="text-xs"
                                  placeholder="Nhập các bước giải và thang điểm chi tiết (hỗ trợ công thức LaTeX)..."
                                />
                              </div>

                              {/* TẢI LÊN ẢNH ĐÁP ÁN CHO CÂU TỰ LUẬN TRONG MODAL */}
                              <div className="space-y-1.5 pt-1 border-t border-slate-100">
                                <label className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                                  <span className="flex items-center gap-1">
                                    <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                                    Ảnh đáp án / Sơ đồ / Barem chấm:
                                  </span>
                                  {eq.solution_image_url && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateEssayQuestionInModal(idx, 'solution_image_url', null)}
                                      className="text-[10px] text-red-500 hover:underline flex items-center gap-0.5"
                                    >
                                      <Trash2 className="h-3 w-3" /> Xóa ảnh
                                    </button>
                                  )}
                                </label>

                                {eq.solution_image_url ? (
                                  <div className="flex items-center gap-3 p-2 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                                    <img
                                      src={eq.solution_image_url}
                                      alt={`Đáp án câu ${idx + 1}`}
                                      className="w-14 h-14 object-contain rounded border bg-white cursor-pointer"
                                      onClick={() => window.open(eq.solution_image_url, '_blank')}
                                      title="Nhấn để xem ảnh kích thước đầy đủ"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[11px] font-bold text-emerald-800">Đã đính kèm ảnh đáp án</p>
                                      <a
                                        href={eq.solution_image_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[10px] text-emerald-700 hover:underline inline-flex items-center gap-1 mt-0.5 font-semibold"
                                      >
                                        <ExternalLink className="h-3 w-3" /> Xem ảnh gốc
                                      </a>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="file"
                                      id={`class-essay-sol-img-${idx}`}
                                      accept="image/*"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0]
                                        if (f) handleUploadSolutionImageInModal(idx, f)
                                      }}
                                      className="hidden"
                                      disabled={isModalUploadingSolutionImg}
                                    />
                                    <label
                                      htmlFor={`class-essay-sol-img-${idx}`}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors shadow-2xs ${
                                        isModalUploadingSolutionImg ? 'opacity-60 pointer-events-none' : ''
                                      }`}
                                    >
                                      <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
                                      Tải lên ảnh đáp án
                                    </label>
                                    <span className="text-[10px] text-slate-400">Hỗ trợ PNG, JPG, JPEG</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. NẾU CHỌN UPLOAD ĐỀ TỪ PDF (TỰ LUẬN NỘP ẢNH) */}
                {examSource === 'none' && (
                  <div className="p-4 border border-rose-200 bg-rose-50/40 rounded-xl text-xs space-y-3">
                    <div className="font-bold text-rose-950 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <FileUp className="h-4 w-4 text-rose-600" />
                        Tải lên file PDF đề bài cho học sinh
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">Hỗ trợ file .pdf tối đa 25MB</span>
                    </div>

                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      Tải đề bài dạng file PDF lên để học sinh tải về xem đề thi, sau đó làm bài ra giấy/vở rồi chụp ảnh nộp lại để bạn chấm điểm trực tiếp. Hoặc bạn có thể nhấn <strong>"Quét đề bằng AI"</strong> để AI tự động chuyển đổi file PDF thành đề thi tương tác online!
                    </p>

                    {!newExamPdfFile ? (
                      <div className="border-2 border-dashed border-rose-300 hover:border-rose-500 rounded-xl p-5 bg-white text-center transition-colors">
                        <input
                          type="file"
                          id="class-pdf-assign-upload"
                          accept="application/pdf,.pdf"
                          onChange={handleNewExamPdfUpload}
                          className="hidden"
                        />
                        <label
                          htmlFor="class-pdf-assign-upload"
                          className="cursor-pointer flex flex-col items-center justify-center gap-2"
                        >
                          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shadow-xs">
                            <FileUp className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-rose-600 hover:underline">
                            {isNewExamPdfUploading ? 'Đang đọc file PDF...' : 'Bấm vào đây để chọn file PDF đề thi từ máy tính'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Chấp nhận tài liệu định dạng .pdf
                          </span>
                        </label>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-rose-300 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                            PDF
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{newExamPdfFile.name}</p>
                            <p className="text-[11px] text-slate-400 font-medium">{newExamPdfFile.size} • Đã đính kèm đề bài</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleScanPdfInClassModal()}
                            disabled={isModalScanningAi}
                            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold gap-1.5 h-8 shadow-xs"
                          >
                            {isModalScanningAi ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang quét AI...
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Quét PDF thành đề Online
                              </>
                            )}
                          </Button>
                          <a
                            href={newExamPdfFile.dataUrl}
                            target="_blank"
                            rel="noreferrer"
                            download={newExamPdfFile.name}
                            className="inline-flex items-center gap-1 text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" /> Xem trước PDF
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setNewExamPdfFile(null)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* BƯỚC 3: ĐỐI TƯỢNG GIAO BÀI (CẢ LỚP HOẶC HỌC SINH CỤ THỂ) */}
            {/* ------------------------------------------------------------- */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-800 block">
                  🎯 Chọn đối tượng nhận bài tập:
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAssignTargetType('class')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      assignTargetType === 'class'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-xs text-indigo-950 block">Toàn bộ lớp</span>
                      <span className="text-[11px] text-slate-500">
                        Giao cho tất cả {selectedClass?.students?.length ?? 0} học sinh trong lớp
                      </span>
                    </div>
                    {assignTargetType === 'class' && <Check className="h-4 w-4 text-indigo-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAssignTargetType('students')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      assignTargetType === 'students'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-xs text-indigo-950 block">Học sinh cụ thể</span>
                      <span className="text-[11px] text-slate-500">
                        Chỉ định từng học sinh cần làm bài tập này
                      </span>
                    </div>
                    {assignTargetType === 'students' && <Check className="h-4 w-4 text-indigo-600" />}
                  </button>
                </div>

                {/* Danh sách học sinh khi chọn giao riêng */}
                {assignTargetType === 'students' && (
                  <div className="border border-slate-200 bg-slate-50/50 p-3.5 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">
                        Danh sách học sinh ({assignSelectedStudentIds.length} / {selectedClass?.students?.length ?? 0} đã chọn):
                      </span>
                      <div className="space-x-2 text-[11px]">
                        <button
                          type="button"
                          onClick={handleSelectAllStudents}
                          className="text-indigo-600 hover:underline font-semibold"
                        >
                          Chọn tất cả
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={handleDeselectAllStudents}
                          className="text-slate-500 hover:underline"
                        >
                          Bỏ chọn
                        </button>
                      </div>
                    </div>

                    <div className="max-h-52 overflow-y-auto border rounded-lg bg-white divide-y text-xs">
                      {selectedClass?.students && selectedClass.students.length > 0 ? (
                        selectedClass.students.map((student: any) => {
                          const isChecked = assignSelectedStudentIds.includes(student.id)
                          return (
                            <label
                              key={student.id}
                              className="flex items-center justify-between p-2.5 hover:bg-indigo-50/40 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleStudentSelection(student.id)}
                                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                                />
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={student.avatar} />
                                  <AvatarFallback className="text-[9px] bg-indigo-50 text-indigo-700">
                                    {student.name?.charAt(0) || 'H'}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-semibold text-slate-800">{student.name}</span>
                              </div>
                              <span className="text-[11px] text-slate-400 font-mono">{student.email}</span>
                            </label>
                          )
                        })
                      ) : (
                        <div className="p-4 text-center text-slate-400 text-xs">
                          Lớp học hiện chưa có học sinh nào.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* BƯỚC 4: XEM LẠI & XÁC NHẬN GIAO BÀI */}
            {/* ------------------------------------------------------------- */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    Tóm tắt thông tin bài tập trước khi giao:
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Tiêu đề bài tập</span>
                      <span className="font-bold text-slate-900">{assignTitle}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 text-[10px] block">Lớp học nhận bài</span>
                      <span className="font-bold text-indigo-700">{selectedClass?.name} (Toán {selectedClass?.grade})</span>
                    </div>

                    <div>
                      <span className="text-slate-400 text-[10px] block">Hình thức & Đề thi</span>
                      <span className="font-semibold text-slate-800">
                        {examSource === 'create_new' ? (
                          newExamFormat === 'mcq'
                            ? `⚡ Tạo mới đề trắc nghiệm (${newExamQuestionCount} câu - ${newExamDuration}p)`
                            : `✍️ Tạo mới đề tự luận (${newEssayQuestions.length} câu)`
                        ) : examSource === 'existing' && selectedExamObj ? (
                          `📋 Đề có sẵn: ${selectedExamObj.title}`
                        ) : (
                          newExamPdfFile ? `📄 Đề bài PDF: ${newExamPdfFile.name} (Học sinh làm và nộp ảnh)` : '✍️ Tự luận nộp ảnh'
                        )}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 text-[10px] block">Hạn chót nộp bài</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <Clock className="h-3 w-3 text-rose-500" />
                        {assignDueAt ? new Date(assignDueAt).toLocaleString('vi-VN') : 'Không có'}
                        {assignAllowLate && <span className="text-[10px] text-emerald-600 font-normal">(Cho phép nộp trễ)</span>}
                      </span>
                    </div>

                    <div className="sm:col-span-2 pt-1 border-t border-indigo-100">
                      <span className="text-slate-400 text-[10px] block">Đối tượng học sinh</span>
                      <span className="font-bold text-indigo-950">
                        {assignTargetType === 'class'
                          ? `Toàn bộ lớp (${selectedClass?.students?.length ?? 0} học sinh)`
                          : `Chỉ định ${assignSelectedStudentIds.length} học sinh cụ thể`}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 text-center italic">
                  Nhấn "Xác nhận Giao bài" bên dưới để hoàn tất và gửi thông báo bài tập tới học sinh.
                </p>
              </div>
            )}
          </div>

          {/* FOOTER ĐIỀU HƯỚNG BƯỚC */}
          <DialogFooter className="pt-3 border-t flex flex-row items-center justify-between sm:justify-between">
            <div>
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handlePrevStep}
                  className="text-xs gap-1 h-9"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAssignmentDialogOpen(false)}
                className="text-xs h-9"
              >
                Hủy
              </Button>

              {currentStep < 4 ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleNextStep}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9"
                >
                  Tiếp tục <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingAssignment}
                  onClick={handleFinalSubmitAssignment}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9 font-bold shadow-sm"
                >
                  <Check className="h-4 w-4" />
                  {isSavingAssignment ? 'Đang xử lý...' : editingAssignment ? 'Lưu cập nhật' : 'Xác nhận Giao bài tập'}
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG: CHI TIẾT KẾT QUẢ BÀI LÀM CỦA HỌC SINH (TRẮC NGHIỆM + TỰ LUẬN) */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Award className="h-5 w-5 text-indigo-600" />
                  Kết quả bài làm: {submissionDetail?.student?.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Bài tập: <strong>{submissionDetail?.assignment?.title || submissionDetail?.exam?.title || 'Bài tập'}</strong> • Nộp lúc: {submissionDetail?.submitted_at || 'Vừa xong'}
                </DialogDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Điểm số</div>
                  <div className="text-2xl font-black text-indigo-600">
                    {submissionDetail?.score !== null ? `${submissionDetail?.score}đ` : 'Chưa chấm'}
                  </div>
                </div>
              </div>
            </div>
          </DialogHeader>

          {loadingSubmission ? (
            <div className="text-center py-16 text-xs text-slate-400">Đang tải kết quả bài làm...</div>
          ) : !submissionDetail ? (
            <div className="text-center py-12 text-xs text-slate-400">Không tìm thấy thông tin bài nộp.</div>
          ) : (
            <div className="space-y-6 pt-2">
              {/* THỐNG KÊ NHANH NẾU LÀ BÀI TRẮC NGHIỆM */}
              {submissionDetail.stats && submissionDetail.stats.total_questions > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                    <div>
                      <div className="text-xs text-emerald-700 font-medium">Số câu đúng</div>
                      <div className="text-xl font-bold text-emerald-900">
                        {submissionDetail.stats.correct_count} / {submissionDetail.stats.total_questions}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3">
                    <XCircle className="h-8 w-8 text-rose-600" />
                    <div>
                      <div className="text-xs text-rose-700 font-medium">Số câu sai</div>
                      <div className="text-xl font-bold text-rose-900">
                        {submissionDetail.stats.wrong_count} câu
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
                    <AlertCircle className="h-8 w-8 text-slate-500" />
                    <div>
                      <div className="text-xs text-slate-600 font-medium">Chưa làm</div>
                      <div className="text-xl font-bold text-slate-800">
                        {submissionDetail.stats.unanswered_count} câu
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* BÀI LÀM TỰ LUẬN (ẢNH HOẶC FILE DO HỌC SINH UPLOAD) */}
              {submissionDetail.file_url && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-indigo-600" /> Ảnh bài làm tự luận do học sinh tải lên:
                    </h3>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7 gap-1"
                      onClick={() => window.open(submissionDetail.file_url, '_blank')}
                    >
                      <ExternalLink className="h-3 w-3" /> Mở ảnh đầy đủ
                    </Button>
                  </div>

                  <div className="border rounded-lg overflow-hidden bg-white max-h-96 flex items-center justify-center p-2">
                    <img
                      src={submissionDetail.file_url}
                      alt="Bài làm của học sinh"
                      className="max-h-80 object-contain rounded cursor-pointer hover:opacity-95"
                      onClick={() => window.open(submissionDetail.file_url, '_blank')}
                    />
                  </div>
                </div>
              )}

              {/* CHI TIẾT CÂU HỎI TRẮC NGHIỆM (ĐÚNG / SAI / LỜI GIẢI) */}
              {submissionDetail.questions_review && submissionDetail.questions_review.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pt-2">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                      Chi tiết từng câu hỏi & đáp án ({filteredQuestions.length}):
                    </h3>

                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                      <button
                        onClick={() => setQuestionFilter('all')}
                        className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                          questionFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Tất cả ({submissionDetail.questions_review.length})
                      </button>
                      <button
                        onClick={() => setQuestionFilter('wrong')}
                        className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                          questionFilter === 'wrong' ? 'bg-rose-600 text-white shadow-xs' : 'text-rose-600'
                        }`}
                      >
                        ❌ Câu sai ({submissionDetail.stats?.wrong_count || 0})
                      </button>
                      <button
                        onClick={() => setQuestionFilter('correct')}
                        className={`text-xs px-2.5 py-1 rounded font-semibold transition-all ${
                          questionFilter === 'correct' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-600'
                        }`}
                      >
                        ✓ Câu đúng ({submissionDetail.stats?.correct_count || 0})
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {filteredQuestions.map((q: any) => {
                      const isCorrect = q.is_correct === true
                      const isWrong = q.is_correct === false && q.student_answer

                      return (
                        <div
                          key={q.question_id}
                          className={`border rounded-xl p-4 transition-all ${
                            isCorrect
                              ? 'border-emerald-200 bg-emerald-50/20'
                              : isWrong
                              ? 'border-rose-300 bg-rose-50/20 ring-1 ring-rose-200'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="font-bold text-xs text-slate-800">
                              Câu {q.order_index}:
                            </span>

                            {isCorrect ? (
                              <Badge className="bg-emerald-600 text-white text-[10px] gap-1">
                                <Check className="h-3 w-3" /> Đúng (+{q.score}đ)
                              </Badge>
                            ) : isWrong ? (
                              <Badge className="bg-rose-600 text-white text-[10px] gap-1 font-bold">
                                ❌ SAI (0đ)
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-slate-400 text-[10px]">
                                Chưa trả lời
                              </Badge>
                            )}
                          </div>

                          <div className="text-xs text-slate-900 font-medium leading-relaxed mb-3">
                            <KaTeXRenderer content={q.content} />
                          </div>

                          {q.image_url && (
                            <img
                              src={q.image_url}
                              alt="Hình minh họa"
                              className="max-h-48 object-contain rounded border mb-3"
                            />
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                            {q.options?.map((opt: any) => {
                              const isStudentPick = String(q.student_answer || '').toUpperCase() === String(opt.label).toUpperCase()
                              const isTargetCorrect = opt.is_correct

                              let optClass = 'border-slate-200 bg-white text-slate-700'
                              if (isTargetCorrect) {
                                optClass = 'border-emerald-500 bg-emerald-50/80 text-emerald-900 font-semibold'
                              }
                              if (isStudentPick && !isTargetCorrect) {
                                optClass = 'border-rose-500 bg-rose-100 text-rose-900 font-semibold line-through'
                              }

                              return (
                                <div
                                  key={opt.id}
                                  className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${optClass}`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[10px] shrink-0">
                                      {opt.label}
                                    </span>
                                    <div className="text-xs">
                                      <KaTeXRenderer content={opt.content} />
                                    </div>
                                  </div>

                                  <div className="text-[10px] shrink-0 pl-2">
                                    {isTargetCorrect && (
                                      <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                        ✓ Đáp án đúng
                                      </span>
                                    )}
                                    {isStudentPick && !isTargetCorrect && (
                                      <span className="text-rose-700 font-bold flex items-center gap-0.5">
                                        ❌ Đã chọn (Sai)
                                      </span>
                                    )}
                                    {isStudentPick && isTargetCorrect && (
                                      <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                        (Bạn chọn đúng)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>

                          {q.solution && (
                            <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-lg text-xs space-y-1">
                              <span className="font-bold text-amber-900 flex items-center gap-1">
                                <HelpCircle className="h-3.5 w-3.5 text-amber-600" /> Lời giải chi tiết:
                              </span>
                              <div className="text-amber-800 leading-relaxed">
                                <KaTeXRenderer content={q.solution} />
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* FORM CHẤM ĐIỂM & NHẬN XÉT CỦA GIÁO VIÊN */}
              <div className="border border-indigo-200 bg-indigo-50/40 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-indigo-600" /> Chấm điểm & Gửi nhận xét cho học sinh
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Điểm số (thang 10):</label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      placeholder="Ví dụ: 8.5"
                      value={gradeScore}
                      onChange={(e) => setGradeScore(e.target.value)}
                      className="text-xs h-9 font-bold bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Lời phê / Nhận xét của giáo viên:</label>
                    <Input
                      placeholder="Ví dụ: Bài làm tốt, chú ý cách trình bày ở bước rút gọn..."
                      value={gradeFeedback}
                      onChange={(e) => setGradeFeedback(e.target.value)}
                      className="text-xs h-9 bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    size="sm"
                    disabled={isGrading}
                    onClick={handleSaveGrade}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-8"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isGrading ? 'Đang lưu...' : 'Lưu điểm & Nhận xét'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReviewModalOpen(false)}
              className="text-xs"
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
