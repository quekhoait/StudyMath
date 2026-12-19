'use client'

import { createObjectiveQuestion, type AutoGradedQuestionType } from '@/components/admin/exams/ObjectiveAnswerEditor'
import { useState, useEffect, useMemo, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Plus,
  Users,
  User,
  School,
  UserPlus,
  Trash2,
  BookOpen,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient, PDF_SCAN_TIMEOUT_MS } from '@/lib/api/client'
import { CreateClassDialog } from '@/components/admin/classes/CreateClassDialog'
import { AddStudentDialog } from '@/components/admin/classes/AddStudentDialog'
import { ClassStudentsTab } from '@/components/admin/classes/ClassStudentsTab'
import { ClassAssignmentsTab } from '@/components/admin/classes/ClassAssignmentsTab'
import { AssignHomeworkDialog } from '@/components/admin/classes/AssignHomeworkDialog'
import { StudentSubmissionDetailDialog } from '@/components/admin/classes/StudentSubmissionDetailDialog'

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<any[]>([])
  const [selectedClass, setSelectedClass] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'whole_class' | 'individual' | 'students'>('whole_class')
  const [loading, setLoading] = useState(true)

  // Danh sách đề thi để gán cho bài tập
  const [availableExams, setAvailableExams] = useState<any[]>([])

  // Assignments của lớp được chọn
  const [classAssignments, setClassAssignments] = useState<any[]>([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)

  // Danh sách bài tập phân loại theo Toàn bộ lớp vs Giao riêng
  const wholeClassAssignments = useMemo(
    () => classAssignments.filter((a) => a.is_whole_class),
    [classAssignments]
  )
  const individualAssignments = useMemo(
    () => classAssignments.filter((a) => !a.is_whole_class),
    [classAssignments]
  )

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
  const savingAssignmentRef = useRef(false)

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

  // Danh sách câu hỏi trắc nghiệm khi tự soạn trong modal (Form nhập đề, bắt đầu trống)
  const [newMcqQuestions, setNewMcqQuestions] = useState<any[]>([])

  // Danh sách câu hỏi tự luận khi tự soạn trong modal (bắt đầu trống)
  const [newEssayQuestions, setNewEssayQuestions] = useState<any[]>([])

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

  // Quét file PDF bằng AI trong modal giao bài
  const handleScanPdfInClassModal = async (targetPdfParam?: { dataUrl: string; name: string }) => {
    const target = targetPdfParam || newExamPdfFile
    if (!target?.dataUrl) {
      toast.error('Vui lòng chọn hoặc tải file PDF lên trước khi quét bằng AI!')
      return
    }

    try {
      setIsModalScanningAi(true)
      toast.info('AI đang quét file PDF, trích xuất trắc nghiệm & tự luận... Vui lòng đợi trong giây lát!')

      const res = await apiClient.post('/ai/scan-pdf', {
        pdf_base64: target.dataUrl,
        pdf_url: target.dataUrl.startsWith('http') ? target.dataUrl : undefined,
      }, {
        timeout: PDF_SCAN_TIMEOUT_MS,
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

        toast.success(hasMcq
          ? 'Đã quét PDF. Bạn có thể kiểm tra và sửa đáp án AI gợi ý trước khi giao bài.'
          : res.data?.message || 'Đã quét và soạn xong đề thi!')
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
      const res = await apiClient.get(`/classes/${classId}/assignments`)
      if (Array.isArray(res.data?.data)) {
        setClassAssignments(res.data.data)
      } else {
        setClassAssignments([])
      }
    } catch {
      setClassAssignments([])
    } finally {
      setLoadingAssignments(false)
    }
  }

  const fetchAvailableExams = async () => {
    try {
      // Lấy danh sách đề thi do giáo viên tự biên soạn
      const res = await apiClient.get('/exams', { params: { per_page: 100, view: 'cards' } })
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
    setNewMcqQuestions([])
    setNewEssayQuestions([])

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
      if (examSource === 'none' && !newExamPdfFile?.dataUrl) {
        toast.error('Vui lòng tải lên file PDF đề bài trước khi chuyển sang bước tiếp theo!')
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
  const handleAddMcqQuestionInModal = (type: AutoGradedQuestionType) => {
    setNewMcqQuestions((prev) => [...prev, createObjectiveQuestion(type)])
  }

  const handleSetStatementAnswerInModal = (questionIndex: number, optionIndex: number, value: boolean) => {
    setNewMcqQuestions((prev) => prev.map((question, index) => index === questionIndex ? {
      ...question,
      options: question.options.map((option: any, index: number) =>
        index === optionIndex ? { ...option, is_correct: value } : option
      ),
    } : question))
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
    if (savingAssignmentRef.current) return
    savingAssignmentRef.current = true
    try {
      setIsSavingAssignment(true)
      let finalExamId: number | null = null

      const studentEmails = (selectedClass.students || [])
        .map((s: any) => s.email)
        .filter(Boolean)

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
            type: 'assignment',
            visibility: 'private',
            questions: newMcqQuestions,
            essay_questions: newEssayQuestions,
            pdf_url: newExamPdfFile?.dataUrl || undefined,
            shared_emails: studentEmails,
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
              type: 'assignment',
              visibility: 'private',
              questions: newMcqQuestions,
              pdf_url: newExamPdfFile?.dataUrl || undefined,
              shared_emails: studentEmails,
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
              type: 'assignment',
              visibility: 'private',
              pdf_url: newExamPdfFile?.dataUrl || undefined,
              shared_emails: studentEmails,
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
            type: 'assignment',
            visibility: 'private',
            essay_questions: newEssayQuestions,
            pdf_url: newExamPdfFile?.dataUrl || undefined,
            shared_emails: studentEmails,
          })
          finalExamId = examRes.data?.data?.id
        }
      } else if (examSource === 'existing' && assignExamId !== 'none') {
        finalExamId = Number(assignExamId)
        // Nếu chọn đề có sẵn, tự động chia sẻ quyền làm bài cho học sinh của lớp
        if (studentEmails.length > 0) {
          apiClient.post(`/exams/${finalExamId}/share`, { shared_emails: studentEmails }).catch(() => {})
        }
      } else if (examSource === 'none') {
        // Upload đề bài từ PDF cho lớp học (Tự luận nộp ảnh)
        // Không tạo bản ghi vào Quản lý đề thi, lưu trực tiếp qua pdf_url của assignment
        finalExamId = null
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
      toast.error(err.response?.data?.message || (editingAssignment ? 'Không thể lưu thay đổi bài tập.' : 'Giao bài tập thất bại.'))
    } finally {
      savingAssignmentRef.current = false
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
            <h2 className="text-xs font-bold uppercase text-slate-500 dark:text-neutral-400 tracking-wider">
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
                      ? 'border-indigo-600 dark:border-orange-500 ring-2 ring-indigo-500/20 dark:ring-orange-500/20 bg-indigo-50/30 dark:bg-orange-500/10 shadow-md'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-700 hover:shadow-sm'
                  }`}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] bg-indigo-100 dark:bg-orange-500/15 text-indigo-700 dark:text-orange-400 border border-indigo-200 dark:border-orange-500/30 font-bold">
                          Toán {c.grade}
                        </Badge>
                        <span className="font-bold text-sm text-slate-900 dark:text-neutral-100">{c.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 line-clamp-1">
                        {c.description || 'Không có ghi chú.'}
                      </p>
                      <div className="text-[11px] text-indigo-600 dark:text-orange-400 font-semibold flex items-center gap-1 pt-1">
                        <Users className="h-3 w-3" /> {c.students?.length ?? c.students_count ?? 0} học sinh
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-red-600 dark:hover:text-rose-400 h-8 px-2 rounded-lg"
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
          </div>

          {/* CỘT PHẢI: CHI TIẾT LỚP HỌC (TABS: BÀI TẬP ĐÃ GIAO / DANH SÁCH HỌC SINH) */}
          <div className="lg:col-span-2 space-y-4">
            {selectedClass ? (
              <Card className="border-slate-200 dark:border-neutral-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 transition-colors">
                <CardHeader className="bg-slate-50/80 dark:bg-neutral-950/60 border-b border-slate-200/80 dark:border-neutral-800 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-indigo-600 dark:bg-orange-600 text-white text-xs">Khối {selectedClass.grade}</Badge>
                        <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-100">{selectedClass.name}</CardTitle>
                      </div>
                      <CardDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                        {selectedClass.description || 'Theo dõi bài tập đã giao và học sinh trong lớp này'}
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                      {activeTab === 'whole_class' ? (
                        <Button
                          onClick={handleOpenCreateAssignment}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs gap-1.5 h-9 rounded-xl shadow-xs"
                        >
                          <Plus className="h-4 w-4" /> Giao bài tập cho cả lớp
                        </Button>
                      ) : activeTab === 'individual' ? (
                        <Button
                          onClick={handleOpenCreateAssignment}
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 h-9 rounded-xl shadow-xs"
                        >
                          <Plus className="h-4 w-4" /> Giao bài tập riêng học sinh
                        </Button>
                      ) : (
                        <Button
                          onClick={() => setAddStudentOpen(true)}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs gap-1.5 h-9 rounded-xl"
                        >
                          <UserPlus className="h-4 w-4" /> Thêm học sinh bằng Email
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* 3 TABS LỌC: BÀI TẬP CẢ LỚP / BÀI TẬP GIAO RIÊNG / DANH SÁCH HỌC SINH */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200/60 dark:border-neutral-800 mt-3">
                    <button
                      onClick={() => setActiveTab('whole_class')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                        activeTab === 'whole_class'
                          ? 'bg-indigo-600 dark:bg-orange-600 text-white shadow-sm'
                          : 'bg-white dark:bg-neutral-900 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Bài tập cả lớp ({wholeClassAssignments.length})
                    </button>

                    <button
                      onClick={() => setActiveTab('individual')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                        activeTab === 'individual'
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-white dark:bg-neutral-900 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Bài tập giao riêng ({individualAssignments.length})
                    </button>

                    <button
                      onClick={() => setActiveTab('students')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                        activeTab === 'students'
                          ? 'bg-indigo-600 dark:bg-orange-600 text-white shadow-sm'
                          : 'bg-white dark:bg-neutral-900 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Danh sách Học sinh ({selectedClass.students?.length ?? selectedClass.students_count ?? 0})
                    </button>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {activeTab === 'whole_class' ? (
                    <ClassAssignmentsTab
                      loadingAssignments={loadingAssignments}
                      classAssignments={wholeClassAssignments}
                      onOpenCreateAssignment={handleOpenCreateAssignment}
                      onOpenEditAssignment={handleOpenEditAssignment}
                      onDeleteAssignment={handleDeleteAssignment}
                      onOpenSubmissionDetail={handleOpenSubmissionDetail}
                      emptyMessage="Lớp học này chưa có bài tập nào được giao cho toàn bộ lớp."
                    />
                  ) : activeTab === 'individual' ? (
                    <ClassAssignmentsTab
                      loadingAssignments={loadingAssignments}
                      classAssignments={individualAssignments}
                      onOpenCreateAssignment={handleOpenCreateAssignment}
                      onOpenEditAssignment={handleOpenEditAssignment}
                      onDeleteAssignment={handleDeleteAssignment}
                      onOpenSubmissionDetail={handleOpenSubmissionDetail}
                      emptyMessage="Lớp học này chưa có bài tập nào được giao riêng cho từng học sinh."
                    />
                  ) : (
                    <ClassStudentsTab
                      students={selectedClass.students}
                      onRemoveStudent={handleRemoveStudent}
                    />
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-16 text-xs text-slate-400 dark:text-neutral-500">
                Chọn một lớp học ở danh sách bên trái để xem chi tiết.
              </div>
            )}
          </div>
        </div>
      )}

      {/* DIALOG: TẠO LỚP HỌC MỚI */}
      <CreateClassDialog
        open={createClassOpen}
        onOpenChange={setCreateClassOpen}
        className={className}
        setClassName={setClassName}
        classGrade={classGrade}
        setClassGrade={setClassGrade}
        classDesc={classDesc}
        setClassDesc={setClassDesc}
        isSubmitting={isSubmittingClass}
        onSubmit={handleCreateClass}
      />

      {/* DIALOG: THÊM HỌC SINH THEO EMAIL */}
      <AddStudentDialog
        open={addStudentOpen}
        onOpenChange={setAddStudentOpen}
        selectedClassName={selectedClass?.name}
        studentEmail={studentEmail}
        setStudentEmail={setStudentEmail}
        studentName={studentName}
        setStudentName={setStudentName}
        isSubmitting={isSubmittingStudent}
        onSubmit={handleAddStudent}
      />

      {/* WIZARD STEP BY STEP: GIAO BÀI TẬP MỚI / CHỈNH SỬA BÀI TẬP */}
      <AssignHomeworkDialog
        open={assignmentDialogOpen}
        onOpenChange={setAssignmentDialogOpen}
        editingAssignment={editingAssignment}
        selectedClass={selectedClass}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        handlePrevStep={handlePrevStep}
        handleNextStep={handleNextStep}
        handleFinalSubmitAssignment={handleFinalSubmitAssignment}
        isSavingAssignment={isSavingAssignment}
        assignTitle={assignTitle}
        setAssignTitle={setAssignTitle}
        assignDesc={assignDesc}
        setAssignDesc={setAssignDesc}
        assignDueAt={assignDueAt}
        setAssignDueAt={setAssignDueAt}
        assignAllowLate={assignAllowLate}
        setAssignAllowLate={setAssignAllowLate}
        examSource={examSource}
        setExamSource={setExamSource}
        assignExamId={assignExamId}
        setAssignExamId={setAssignExamId}
        availableExams={availableExams}
        selectedExamObj={selectedExamObj}
        newExamFormat={newExamFormat}
        setNewExamFormat={setNewExamFormat}
        mcqInputMode={mcqInputMode}
        setMcqInputMode={setMcqInputMode}
        newExamTitle={newExamTitle}
        setNewExamTitle={setNewExamTitle}
        newExamQuestionCount={newExamQuestionCount}
        setNewExamQuestionCount={setNewExamQuestionCount}
        newExamDuration={newExamDuration}
        setNewExamDuration={setNewExamDuration}
        newExamDifficulty={newExamDifficulty}
        setNewExamDifficulty={setNewExamDifficulty}
        newExamTotalScore={newExamTotalScore}
        setNewExamTotalScore={setNewExamTotalScore}
        isModalScanningAi={isModalScanningAi}
        handleSelectPdfAndScanInModal={handleSelectPdfAndScanInModal}
        newMcqQuestions={newMcqQuestions}
        handleAddMcqQuestionInModal={handleAddMcqQuestionInModal}
        handleRemoveMcqQuestionInModal={handleRemoveMcqQuestionInModal}
        handleUpdateMcqFieldInModal={handleUpdateMcqFieldInModal}
        handleUpdateMcqOptionInModal={handleUpdateMcqOptionInModal}
        handleSetCorrectMcqOptionInModal={handleSetCorrectMcqOptionInModal}
        handleSetStatementAnswerInModal={handleSetStatementAnswerInModal}
        newEssayQuestions={newEssayQuestions}
        handleAddEssayQuestionInModal={handleAddEssayQuestionInModal}
        handleRemoveEssayQuestionInModal={handleRemoveEssayQuestionInModal}
        handleUpdateEssayQuestionInModal={handleUpdateEssayQuestionInModal}
        isModalUploadingSolutionImg={isModalUploadingSolutionImg}
        handleUploadSolutionImageInModal={handleUploadSolutionImageInModal}
        newExamPdfFile={newExamPdfFile}
        setNewExamPdfFile={setNewExamPdfFile}
        isNewExamPdfUploading={isNewExamPdfUploading}
        handleNewExamPdfUpload={handleNewExamPdfUpload}
        handleScanPdfInClassModal={handleScanPdfInClassModal}
        assignTargetType={assignTargetType}
        setAssignTargetType={setAssignTargetType}
        assignSelectedStudentIds={assignSelectedStudentIds}
        handleToggleStudentSelection={handleToggleStudentSelection}
        handleSelectAllStudents={handleSelectAllStudents}
        handleDeselectAllStudents={handleDeselectAllStudents}
      />

      {/* DIALOG: CHI TIẾT KẾT QUẢ BÀI LÀM CỦA HỌC SINH */}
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
